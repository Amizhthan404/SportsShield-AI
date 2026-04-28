/**
 * Compute cosine similarity between two numeric vectors.
 * Returns a value between -1.0 and 1.0 (1.0 = identical direction).
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error('Vectors must have equal length');

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }

  const magnitude = Math.sqrt(magA) * Math.sqrt(magB);
  if (magnitude === 0) return 0;

  return dot / magnitude;
}

/**
 * Normalize a vector to unit length (L2 normalization)
 */
export function normalizeVector(v: number[]): number[] {
  const magnitude = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
  if (magnitude === 0) return v;
  return v.map((x) => x / magnitude);
}

/**
 * Pad or truncate a vector to exactly targetDim dimensions
 */
export function padVector(v: number[], targetDim: number): number[] {
  if (v.length === targetDim) return v;
  if (v.length > targetDim) return v.slice(0, targetDim);
  return [...v, ...new Array(targetDim - v.length).fill(0)];
}
