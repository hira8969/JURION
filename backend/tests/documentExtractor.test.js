const test = require("node:test");
const assert = require("node:assert/strict");
const { extractDocx, extractPdf } = require("../src/integrations/ai/documentExtractor");

function makeStoredDocx(xml) {
  const fileName = Buffer.from("word/document.xml");
  const contents = Buffer.from(xml);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0, 8);
  local.writeUInt32LE(contents.length, 18);
  local.writeUInt32LE(contents.length, 22);
  local.writeUInt16LE(fileName.length, 26);
  const localRecord = Buffer.concat([local, fileName, contents]);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0, 10);
  central.writeUInt32LE(contents.length, 20);
  central.writeUInt32LE(contents.length, 24);
  central.writeUInt16LE(fileName.length, 28);
  central.writeUInt32LE(0, 42);
  const centralRecord = Buffer.concat([central, fileName]);

  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(centralRecord.length, 12);
  end.writeUInt32LE(localRecord.length, 16);
  return Buffer.concat([localRecord, centralRecord, end]);
}

test("DOCX extraction reads paragraphs and decodes XML entities", () => {
  const docx = makeStoredDocx("<w:document><w:body><w:p><w:r><w:t>Article 21 &amp; privacy</w:t></w:r></w:p><w:p><w:r><w:t>Due process judgment</w:t></w:r></w:p></w:body></w:document>");
  assert.match(extractDocx(docx), /Article 21 & privacy\s+Due process judgment/);
});

test("PDF extraction reads selectable text and rejects image-only documents", () => {
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Length 60 >>\nstream\nBT (Supreme Court Article 21 legal judgment text) Tj ET\nendstream\nendobj\n%%EOF", "latin1");
  assert.match(extractPdf(pdf), /Supreme Court Article 21 legal judgment text/);
  assert.throws(() => extractPdf(Buffer.from("%PDF-1.4\n%%EOF", "latin1")), /No selectable text/);
});
