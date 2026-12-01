const environment = require("../../config/environment");
const aiConfig = require("../../config/aiConfig");
const { AppError } = require("../../utils/apiResponse");

function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || "").length / 4));
}

async function generateWithOpenAI({ systemPrompt, userPrompt, model }) {
  const apiKey = environment.ai.openaiApiKey || environment.ai.apiKey;
  const openaiModel = model && !model.startsWith("gemini-") ? model : "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: openaiModel,
      temperature: aiConfig.temperature,
      max_tokens: aiConfig.maxTokens,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(aiConfig.timeoutMs),
  });

  if (!response.ok) {
    const status = response.status;
    await response.body?.cancel();
    throw new AppError("AI provider failed to generate a response.", status === 429 ? 503 : 502, status === 429 ? "ai_provider_rate_limited" : "ai_provider_error");
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content || "";
  if (!content.trim()) throw new AppError("AI provider returned an empty response.", 502, "ai_empty_response");
  const inputTokens = data?.usage?.prompt_tokens || estimateTokens(systemPrompt + userPrompt);
  const outputTokens = data?.usage?.completion_tokens || estimateTokens(content);

  return { content, inputTokens, outputTokens, provider: "openai", model: openaiModel };
}

async function callGeminiModel(geminiModel, { systemPrompt, userPrompt }) {
  const apiKey = environment.ai.geminiApiKey || environment.ai.apiKey;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: aiConfig.temperature,
        maxOutputTokens: aiConfig.maxTokens,
      },
    }),
    signal: AbortSignal.timeout(aiConfig.timeoutMs),
  });
}

async function generateWithGemini({ systemPrompt, userPrompt, model }) {
  const primaryModel = model && !model.startsWith("gpt-") ? model : "gemini-3-flash-preview";
  let activeModel = primaryModel;
  let response = await callGeminiModel(activeModel, { systemPrompt, userPrompt });

  if (!response.ok && (response.status === 503 || response.status === 429 || response.status === 404)) {
    const fallbackModel = activeModel === "gemini-3-flash-preview" ? "gemini-flash-latest" : "gemini-3-flash-preview";
    activeModel = fallbackModel;
    response = await callGeminiModel(activeModel, { systemPrompt, userPrompt });
  }

  if (!response.ok) {
    throw new AppError("AI provider failed to generate a response.", 502, "ai_provider_error");
  }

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

async function generateCompletion({ systemPrompt, userPrompt, sources = [] }) {
  const provider = environment.ai.provider;

  if (provider === "openai") {
    if (!environment.ai.openaiApiKey && !environment.ai.apiKey) {
      throw new AppError("OpenAI is selected but OPENAI_API_KEY / AI_API_KEY is not configured.", 503, "ai_not_configured");
    }
    try {
      return await generateWithOpenAI({ systemPrompt, userPrompt, model: aiConfig.model });
    } catch (err) {
      if (environment.ai.geminiApiKey) {
        return generateWithGemini({ systemPrompt, userPrompt, model: aiConfig.model });
      }
      throw err;
    }
  }

  if (provider === "gemini") {
    if (!environment.ai.geminiApiKey && !environment.ai.apiKey) {
      throw new AppError("Gemini is selected but AI_API_KEY is not configured.", 503, "ai_not_configured");
    }
    try {
      return await generateWithGemini({ systemPrompt, userPrompt, model: aiConfig.model });
    } catch (err) {
      if (environment.ai.openaiApiKey) {
        return generateWithOpenAI({ systemPrompt, userPrompt, model: aiConfig.model });
      }
      throw err;
    }
  }

  if (provider !== "sandbox") {
    throw new AppError(`AI provider '${provider}' is not implemented. Select 'openai' or 'sandbox'.`, 503, "ai_provider_unavailable");
  }

  // Honest Sandbox / Unconfigured AI Provider response — never fabricates legal citations
  const inputTokens = estimateTokens(systemPrompt + userPrompt);
  const sourceSummary = sources.length
    ? `Retrieved ${sources.length} source excerpt(s) from your provided/connected context:\n` +
      sources.map((s, i) => `${i + 1}. ${s.title}${s.documentId ? ` (Doc #${s.documentId})` : ""}: "${s.excerpt.slice(0, 220)}..."`).join("\n")
    : "No external legal sources or uploaded document excerpts matched this query.";

  const content = [
    "### JURION AI (Sandbox Mode)",
    "Live LLM generation is currently in sandbox mode because `AI_PROVIDER` / `AI_API_KEY` is not configured.",
    "",
    sourceSummary,
    "",
    "**Verification Notice:** No case citations, statutory provisions, or legal conclusions have been fabricated. Configure `AI_PROVIDER=openai` and `AI_API_KEY` in `backend/.env` for live AI synthesis.",
  ].join("\n");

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

