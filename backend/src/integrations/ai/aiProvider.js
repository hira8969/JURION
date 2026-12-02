const environment = require("../../config/environment");
const aiConfig = require("../../config/aiConfig");
const { AppError } = require("../../utils/apiResponse");

function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || "").length / 4));
}

async function consumeEventStream(response, onToken, provider, model) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  let content = "";
  let inputTokens = 0;
  let outputTokens = 0;
  async function handleLine(line) {
    if (!line.startsWith("data:")) return;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") return;
    let event;
    try { event = JSON.parse(payload); } catch { return; }
    const delta = provider === "openai"
      ? (event.type === "response.output_text.delta" ? event.delta : "")
      : (event.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("");
    if (delta) {
      content += delta;
      await onToken(delta);
    }
    inputTokens = event.usage?.input_tokens || event.usageMetadata?.promptTokenCount || inputTokens;
    outputTokens = event.usage?.output_tokens || event.usageMetadata?.candidatesTokenCount || outputTokens;
  }
  while (true) {
    const { value, done } = await reader.read();
    pending += decoder.decode(value || new Uint8Array(), { stream: !done });
    const lines = pending.split(/\r?\n/);
    pending = lines.pop() || "";
    for (const line of lines) await handleLine(line);
    if (done) break;
  }
  if (pending) await handleLine(pending);
  if (!content.trim()) throw new AppError("AI provider returned an empty response.", 502, "ai_empty_response");
  return {
    content,
    inputTokens: inputTokens || estimateTokens(content),
    outputTokens: outputTokens || estimateTokens(content),
    provider,
    model,
  };
}

async function generateWithOpenAI({ systemPrompt, userPrompt, model, signal, onToken }) {
  const apiKey = environment.ai.openaiApiKey || environment.ai.apiKey;
  const openaiModel = model && !model.startsWith("gemini-") ? model : environment.ai.openaiModel;
  let response;
  let requestSignal;
  try {
    requestSignal = signal ? AbortSignal.any([AbortSignal.timeout(aiConfig.timeoutMs), signal]) : AbortSignal.timeout(aiConfig.timeoutMs);
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: openaiModel,
        instructions: systemPrompt,
        input: userPrompt,
        max_output_tokens: aiConfig.maxTokens,
        ...(onToken ? { stream: true } : {}),
      }),
      signal: requestSignal,
    });
    if (signal?.aborted) throw new AppError("Response generation was cancelled.", 499, "request_cancelled");
  } catch (error) {
    if (signal?.aborted) throw new AppError("Response generation was cancelled.", 499, "request_cancelled");
    if (error instanceof AppError) throw error;
    throw new AppError("Could not reach OpenAI. Check server internet access and retry.", 503, "ai_provider_unavailable");
  }

  if (!response.ok) throw await mapProviderError("OpenAI", response);

  if (onToken) return consumeEventStream(response, onToken, "openai", openaiModel);

  const data = await response.json();
  const content = data?.output_text || (data?.output || [])
    .flatMap((item) => item.content || [])
    .filter((part) => part.type === "output_text")
    .map((part) => part.text || "")
    .join("");
  if (!content.trim()) throw new AppError("AI provider returned an empty response.", 502, "ai_empty_response");
  const inputTokens = data?.usage?.input_tokens || estimateTokens(systemPrompt + userPrompt);
  const outputTokens = data?.usage?.output_tokens || estimateTokens(content);

  return { content, inputTokens, outputTokens, provider: "openai", model: data?.model || openaiModel };
}

async function callGeminiModel(geminiModel, { systemPrompt, userPrompt, signal, onToken }) {
  const apiKey = environment.ai.geminiApiKey || environment.ai.apiKey;
  try {
    const method = onToken ? "streamGenerateContent?alt=sse" : "generateContent";
    return await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: aiConfig.temperature,
          maxOutputTokens: aiConfig.maxTokens,
        },
      }),
      signal: signal ? AbortSignal.any([AbortSignal.timeout(aiConfig.timeoutMs), signal]) : AbortSignal.timeout(aiConfig.timeoutMs),
    });
  } catch (error) {
    if (signal?.aborted) throw new AppError("Response generation was cancelled.", 499, "request_cancelled");
    if (error instanceof AppError) throw error;
    throw new AppError("Could not reach Google Gemini. Check server internet access and retry.", 503, "ai_provider_unavailable");
  }
}

async function mapProviderError(provider, response) {
  const status = response.status;
  await response.body?.cancel().catch(() => {});
  if (status === 401 || status === 403) {
    return new AppError(`${provider} rejected the API key or model access. Check the provider key and project permissions.`, 503, "ai_provider_auth_error", { provider, providerStatus: status });
  }
  if (status === 429) {
    return new AppError(`${provider} quota or rate limit was reached. Check the provider usage and billing settings.`, 503, "ai_provider_rate_limited", { provider, providerStatus: status });
  }
  if (status === 400 || status === 404) {
    return new AppError(`${provider} rejected the model or request configuration. Check the configured model name and API access.`, 502, "ai_provider_configuration_error", { provider, providerStatus: status });
  }
  return new AppError(`${provider} could not generate a response. Please retry shortly.`, 502, "ai_provider_error", { provider, providerStatus: status });
}

async function generateWithGemini({ systemPrompt, userPrompt, model, signal, onToken }) {
  const primaryModel = model && model.startsWith("gemini-") ? model : environment.ai.geminiModel;
  const activeModel = primaryModel;
  const response = await callGeminiModel(activeModel, { systemPrompt, userPrompt, signal, onToken });

  if (!response.ok) throw await mapProviderError("Google Gemini", response);

  if (onToken) return consumeEventStream(response, onToken, "gemini", activeModel);

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const content = parts.map((part) => part.text || "").join("").trim();
  if (!content) {
    throw new AppError("AI provider returned an empty response.", 502, "ai_empty_response");
  }
  const inputTokens = data?.usageMetadata?.promptTokenCount || estimateTokens(systemPrompt + userPrompt);
  const outputTokens = data?.usageMetadata?.candidatesTokenCount || estimateTokens(content);

  return { content, inputTokens, outputTokens, provider: "gemini", model: activeModel };
}

function selectProvider(mode) {
  if (environment.ai.provider !== "auto") return environment.ai.provider;
  const hasOpenAI = Boolean(environment.ai.openaiApiKey);
  const hasGemini = Boolean(environment.ai.geminiApiKey);
  if (hasOpenAI && hasGemini) {
    return ["document_analysis", "case_comparison", "judgment_analysis"].includes(mode) ? "gemini" : "openai";
  }
  if (hasGemini) return "gemini";
  if (hasOpenAI) return "openai";
  return "sandbox";
}

async function generateCompletion({ systemPrompt, userPrompt, sources = [], signal, mode, onToken }) {
  const provider = selectProvider(mode);

  if (provider === "openai") {
    if (!environment.ai.openaiApiKey && !environment.ai.apiKey) {
      throw new AppError("OpenAI is selected but OPENAI_API_KEY is not configured. Set AI_PROVIDER=openai to use the legacy AI_API_KEY name.", 503, "ai_not_configured");
    }
    try {
      return await generateWithOpenAI({ systemPrompt, userPrompt, model: environment.ai.openaiModel, signal, onToken });
    } catch (err) {
      if (signal?.aborted || err.code === "request_cancelled") throw err;
      if (environment.ai.geminiApiKey && ["ai_provider_unavailable", "ai_provider_rate_limited", "ai_provider_error"].includes(err.code)) {
        return generateWithGemini({ systemPrompt, userPrompt, model: environment.ai.geminiModel, signal, onToken });
      }
      throw err;
    }
  }

  if (provider === "gemini") {
    if (!environment.ai.geminiApiKey && !environment.ai.apiKey) {
      throw new AppError("Gemini is selected but GEMINI_API_KEY is not configured. Set AI_PROVIDER=gemini to use the legacy AI_API_KEY name.", 503, "ai_not_configured");
    }
    try {
      return await generateWithGemini({ systemPrompt, userPrompt, model: environment.ai.geminiModel, signal, onToken });
    } catch (err) {
      if (signal?.aborted || err.code === "request_cancelled") throw err;
      if (environment.ai.openaiApiKey && ["ai_provider_unavailable", "ai_provider_rate_limited", "ai_provider_error"].includes(err.code)) {
        return generateWithOpenAI({ systemPrompt, userPrompt, model: environment.ai.openaiModel, signal, onToken });
      }
      throw err;
    }
  }

  if (provider !== "sandbox") {
    throw new AppError(`AI provider '${provider}' is not implemented. Select 'openai', 'gemini', or 'sandbox'.`, 503, "ai_provider_unavailable");
  }

  // Honest Sandbox / Unconfigured AI Provider response — never fabricates legal citations
  const inputTokens = estimateTokens(systemPrompt + userPrompt);
  const sourceSummary = sources.length
    ? `Retrieved ${sources.length} source excerpt(s) from your provided/connected context:\n` +
      sources.map((s, i) => `${i + 1}. ${s.title}${s.documentId ? ` (Doc #${s.documentId})` : ""}: "${s.excerpt.slice(0, 220)}..."`).join("\n")
    : "No external legal sources or uploaded document excerpts matched this query.";

  const content = [
    "### JURION AI (Sandbox Mode)",
    "Live LLM generation is currently in sandbox mode because an AI provider has not been configured.",
    "",
    sourceSummary,
    "",
    "**Verification Notice:** No case citations, statutory provisions, or legal conclusions have been fabricated. Configure `AI_PROVIDER` and the matching provider API key in the backend environment for live AI synthesis.",
  ].join("\n");

  if (onToken) {
    const words = content.match(/\S+\s*/g) || [content];
    for (const word of words) {
      if (signal?.aborted) throw new AppError("Response generation was cancelled.", 499, "request_cancelled");
      await onToken(word);
    }
  }

  return {
    content,
    inputTokens,
    outputTokens: estimateTokens(content),
    provider: "sandbox",
    model: "sandbox-rag-v1",
    isSandbox: true,
  };
}

module.exports = { generateCompletion };

