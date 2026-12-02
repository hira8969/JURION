const { inflateRawSync, inflateSync } = require("zlib");
const fs = require("fs");
const path = require("path");
const { AppError } = require("../../utils/apiResponse");

const MAX_EXTRACTED_BYTES = 12 * 1024 * 1024;

function decodeXml(value) {
  return value
    .replace(/&#x([\da-f]+);/gi, (_match, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_match, number) => String.fromCodePoint(Number(number)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function extractDocx(buffer) {
  let eocd = -1;
  for (let i = Math.max(0, buffer.length - 65557); i <= buffer.length - 22; i += 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) eocd = i;
  }
  if (eocd < 0) throw new AppError("This Word file is invalid or unsupported.", 400, "invalid_document");

  const entries = buffer.readUInt16LE(eocd + 10);
  let cursor = buffer.readUInt32LE(eocd + 16);
  let xml = null;
  for (let i = 0; i < entries; i += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString("utf8", cursor + 46, cursor + 46 + nameLength);

    if (uncompressedSize > MAX_EXTRACTED_BYTES) throw new AppError("Extracted document text exceeds the allowed size.", 413, "document_too_large");
    if (name === "word/document.xml") {
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
      const content = method === 0 ? compressed : method === 8 ? inflateRawSync(compressed, { maxOutputLength: MAX_EXTRACTED_BYTES }) : null;
      if (!content) throw new AppError("This Word document uses an unsupported compression format.", 415, "document_format_unsupported");
      xml = content.toString("utf8");
      break;
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  if (!xml) throw new AppError("The Word document does not contain readable document text.", 400, "empty_document");
  return decodeXml(xml
    .replace(/<w:tab\b[^>]*\/?\s*>/g, "\t")
    .replace(/<w:(?:br|cr)\b[^>]*\/?\s*>/g, "\n")
    .replace(/<\/w:p\s*>/g, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .trim();
}

function unescapePdfString(value) {
  return value.replace(/\\(\\|\(|\)|n|r|t|b|f|\r?\n|[0-7]{1,3})/g, (_match, escaped) => {
    if (escaped === "n") return "\n";
    if (escaped === "r") return "\r";
    if (escaped === "t") return "\t";
    if (escaped === "b") return "\b";
    if (escaped === "f") return "\f";
    if (/^[0-7]/.test(escaped)) return String.fromCharCode(parseInt(escaped, 8));
    if (escaped === "\r" || escaped === "\n" || escaped === "\r\n") return "";
    return escaped;
  });
}

function readPdfLiteralStrings(value) {
  const strings = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];
    if (char === "\\" && i + 1 < value.length) {
      current += char + value[i + 1];
      i += 1;
    } else if (char === "(" ) {
      if (depth > 0) current += char;
      depth += 1;
    } else if (char === ")" && depth > 0) {
      depth -= 1;
      if (depth === 0) strings.push(unescapePdfString(current));
      else current += char;
    } else if (depth > 0) current += char;
  }
  return strings;
}

function decodePdfHex(hex) {
  const evenHex = hex.length % 2 ? `${hex}0` : hex;
  const bytes = Buffer.from(evenHex, "hex");
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    let text = "";
    for (let i = 2; i + 1 < bytes.length; i += 2) text += String.fromCharCode(bytes.readUInt16BE(i));
    return text;
  }
  return bytes.toString("latin1");
}

function extractPdf(buffer) {
  const raw = buffer.toString("latin1");
  if (!raw.startsWith("%PDF-")) throw new AppError("This PDF file is invalid.", 400, "invalid_document");
  const streams = [];
  const streamPattern = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = streamPattern.exec(raw))) {
    let stream = Buffer.from(match[1], "latin1");
    const dictionary = raw.slice(Math.max(0, raw.lastIndexOf("<<", match.index)), match.index);
    if (/\/FlateDecode\b/.test(dictionary)) {
      try { stream = inflateSync(stream, { maxOutputLength: MAX_EXTRACTED_BYTES }); } catch { continue; }
    }
    streams.push(stream.toString("latin1"));
  }
  if (!streams.length) streams.push(raw);

  const output = [];
  for (const content of streams) {
    const textBlocks = content.match(/\bBT\b[\s\S]*?\bET\b/g) || [];
    for (const block of textBlocks) {
      const arrays = block.match(/\[(?:\\.|[^\]])*\]\s*TJ/g) || [];
      for (const array of arrays) {
        output.push(...readPdfLiteralStrings(array));
        const hexes = array.match(/<([\da-f\s]+)>/gi) || [];
        for (const item of hexes) output.push(decodePdfHex(item.slice(1, -1).replace(/\s/g, "")));
      }
      const withoutArrays = block.replace(/\[(?:\\.|[^\]])*\]\s*TJ/g, "");
      const literals = withoutArrays.match(/\((?:\\.|[^\\)])*\)\s*(?:Tj|'|")/g) || [];
      for (const item of literals) output.push(...readPdfLiteralStrings(item));
      const hexStrings = withoutArrays.match(/<([\da-f\s]+)>\s*Tj/gi) || [];
      for (const item of hexStrings) output.push(decodePdfHex(item.slice(1, item.indexOf(">" )).replace(/\s/g, "")));
    }
  }
  const text = output.join(" ").replace(/\s+/g, " ").trim();
  if (text.length < 40) throw new AppError("No selectable text was found. Scanned PDFs need OCR before upload.", 415, "pdf_text_unavailable");
  return text;
}

async function extractDocumentText(filePath, originalName) {
  const extension = path.extname(originalName || filePath).toLowerCase();
  const buffer = await fs.promises.readFile(filePath);
  if (extension === ".txt") return buffer.toString("utf8").trim();
  if (extension === ".docx") return extractDocx(buffer);
  if (extension === ".pdf") return extractPdf(buffer);
  throw new AppError("Upload a TXT, PDF, or DOCX document.", 415, "document_format_unsupported");
}

module.exports = { extractDocumentText, extractDocx, extractPdf };
