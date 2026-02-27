const WORDS_PER_TOKEN_APPROX = 0.75;

export function estimateTokens(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.ceil(words / WORDS_PER_TOKEN_APPROX);
}

export function splitIntoChunks(text: string, minTokens = 800, maxTokens = 1000) {
  const words = text.split(/\s+/).filter(Boolean);
  const minWords = Math.floor(minTokens * WORDS_PER_TOKEN_APPROX);
  const maxWords = Math.floor(maxTokens * WORDS_PER_TOKEN_APPROX);

  const chunks: string[] = [];
  let start = 0;

  while (start < words.length) {
    const end = Math.min(start + maxWords, words.length);
    const chunkWords = words.slice(start, end);
    if (chunkWords.length < minWords && chunks.length > 0) {
      chunks[chunks.length - 1] += ` ${chunkWords.join(" ")}`;
    } else {
      chunks.push(chunkWords.join(" "));
    }
    start = end;
  }

  return chunks;
}
