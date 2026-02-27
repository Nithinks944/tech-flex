import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

export async function parseTextFromFile(buffer: Buffer, mimeType: string, fileName: string) {
  if (mimeType.includes("pdf") || fileName.toLowerCase().endsWith(".pdf")) {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    const parsed = await parser.getText();
    await parser.destroy();
    return (parsed.text || "").replace(/\s+/g, " ").trim();
  }

  if (
    mimeType.includes("word") ||
    fileName.toLowerCase().endsWith(".docx") ||
    fileName.toLowerCase().endsWith(".doc")
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.replace(/\s+/g, " ").trim();
  }

  return buffer.toString("utf-8").replace(/\s+/g, " ").trim();
}
