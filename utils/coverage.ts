export function estimateKnowledgeCoverage(text: string) {
  const headings = (text.match(/\n[A-Z][^\n]{5,60}\n/g) || []).length;
  const paragraphs = text.split(/\n\s*\n/).filter(Boolean).length;
  const lexicalVariety = (() => {
    const words = text
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3);
    const unique = new Set(words);
    return words.length ? unique.size / words.length : 0;
  })();

  const score = Math.min(100, Math.round(headings * 2 + paragraphs * 0.6 + lexicalVariety * 100));
  return Math.max(15, score);
}
