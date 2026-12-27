/** L1: words are split at spaces, so "Nf3" and "back-rank" each count as one. */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}
