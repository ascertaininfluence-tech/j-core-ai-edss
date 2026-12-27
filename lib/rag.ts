import { getGeminiClient } from './gemini';

export interface StoredChunk {
  id: string;
  docId: string;
  docName: string;
  text: string;
  embedding?: number[];
}

export function splitTextIntoChunks(
  text: string,
  chunkSize = 800,
  chunkOverlap = 150
): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (!cleaned) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);
    if (end < cleaned.length) {
      const lastParagraph = cleaned.lastIndexOf('\n', end);
      const lastSentence = cleaned.lastIndexOf('।', end);
      const lastDot = cleaned.lastIndexOf('.', end);
      const lastSpace = cleaned.lastIndexOf(' ', end);
      const breakPoint = Math.max(lastParagraph, lastSentence, lastDot, lastSpace);
      if (breakPoint > start + Math.floor(chunkSize * 0.45)) {
        end = breakPoint + 1;
      }
    }

    const slice = cleaned.slice(start, end).trim();
    if (slice) {
      chunks.push(slice);
    }

    if (end >= cleaned.length) break;
    start = Math.max(end - chunkOverlap, start + 1);
  }

  return chunks;
}

export async function embedTexts(
  texts: string[]
): Promise<{ embeddings: Array<number[] | undefined>; mode: 'vector' | 'lexical' }> {
  if (texts.length === 0) {
    return { embeddings: [], mode: 'lexical' };
  }

  try {
    const ai = getGeminiClient();
    const embeddings: Array<number[] | undefined> = [];
    // Embed in modest batches to avoid payload limits
    const batchSize = 12;
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const res = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: batch,
      });
      const batchVectors = res.embeddings ?? [];
      for (let j = 0; j < batch.length; j++) {
        embeddings.push(batchVectors[j]?.values);
      }
    }

    const hasVectors = embeddings.some((v) => Array.isArray(v) && v.length > 0);
    return {
      embeddings,
      mode: hasVectors ? 'vector' : 'lexical',
    };
  } catch {
    return {
      embeddings: new Array(texts.length).fill(undefined),
      mode: 'lexical',
    };
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

function lexicalScore(query: string, doc: string): number {
  const tokenize = (s: string) =>
    s
      .toLowerCase()
      .split(/[\s,.;:!?()[\]{}"'\/\\|\-—]+/)
      .filter((t) => t.length >= 2);
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return 0;
  const docLower = doc.toLowerCase();
  let score = 0;
  for (const token of qTokens) {
    if (docLower.includes(token)) {
      score += 1;
    }
  }
  return score / qTokens.length;
}

export async function retrieveTopChunks(
  query: string,
  chunks: StoredChunk[],
  k = 3
): Promise<StoredChunk[]> {
  if (chunks.length === 0) return [];

  let queryVector: number[] | undefined;
  const hasAnyEmbeddings = chunks.some((c) => c.embedding && c.embedding.length > 0);

  if (hasAnyEmbeddings) {
    try {
      const ai = getGeminiClient();
      const res = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: query,
      });
      queryVector = res.embeddings?.[0]?.values;
    } catch {
      queryVector = undefined;
    }
  }

  const scored = chunks.map((chunk) => {
    const vectorSim =
      queryVector && chunk.embedding
        ? cosineSimilarity(queryVector, chunk.embedding)
        : 0;
    const lexSim = lexicalScore(query, chunk.text);
    const combined =
      queryVector && chunk.embedding ? vectorSim * 0.85 + lexSim * 0.15 : lexSim;
    return { chunk, score: combined };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k).map((item) => item.chunk);
}
