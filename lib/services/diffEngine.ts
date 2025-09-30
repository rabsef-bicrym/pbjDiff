/**
 * Document Diff Engine
 *
 * Utilities for parsing, chunking, and comparing instruction documents.
 * The primary purpose is to split documents into semantically meaningful chunks
 * for embedding generation and similarity analysis.
 */

import { InstructionDocument } from '@/lib/types';

/**
 * Splits instruction document into paragraph-level chunks
 *
 * Uses double newlines (`\n\n`) as paragraph boundaries because:
 * - Paragraphs typically contain coherent semantic units
 * - Avoids over-splitting (sentences lose context)
 * - Avoids under-splitting (full documents are too coarse)
 *
 * @param content - The document text to chunk
 * @returns Array of non-empty paragraph strings
 *
 * @example
 * ```typescript
 * const doc = "First paragraph here.\n\nSecond paragraph here.";
 * const chunks = chunkDocument(doc);
 * console.log(chunks); // ["First paragraph here.", "Second paragraph here."]
 * ```
 */
export function chunkDocument(content: string): string[] {
  // Split by double newlines (paragraph boundaries)
  const paragraphs = content
    .split(/\n\n+/)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  return paragraphs;
}

/**
 * Compares two instruction documents and returns a basic diff
 *
 * **Note**: This is a simple set-based diff. For production use,
 * consider implementing a proper diff algorithm (e.g., Myers diff).
 *
 * @param original - The baseline document
 * @param modified - The edited document
 * @returns Object containing added, removed, and modified chunks
 *
 * @example
 * ```typescript
 * const baseline = { id: '1', content: 'Para 1\n\nPara 2', createdAt: new Date() };
 * const edited = { id: '2', content: 'Para 1\n\nPara 3', createdAt: new Date() };
 * const diff = compareDocuments(baseline, edited);
 * console.log(diff.added); // ["Para 3"]
 * console.log(diff.removed); // ["Para 2"]
 * ```
 */
export function compareDocuments(
  original: InstructionDocument,
  modified: InstructionDocument
): {
  added: string[];
  removed: string[];
  modified: string[];
} {
  const originalChunks = chunkDocument(original.content);
  const modifiedChunks = chunkDocument(modified.content);

  // Simple set-based diff (order-independent)
  const added = modifiedChunks.filter(chunk => !originalChunks.includes(chunk));
  const removed = originalChunks.filter(chunk => !modifiedChunks.includes(chunk));

  return {
    added,
    removed,
    modified: [], // TODO: Implement edit detection (requires sequence alignment)
  };
}

/**
 * Calculates Jaccard similarity between two text strings
 *
 * Uses word-level Jaccard index: |A ∩ B| / |A ∪ B|
 * - Returns 0 for completely dissimilar texts
 * - Returns 1 for identical texts
 * - Case-insensitive
 *
 * @param text1 - First text string
 * @param text2 - Second text string
 * @returns Similarity score between 0 and 1
 *
 * @example
 * ```typescript
 * const sim = calculateTextSimilarity(
 *   "get bread and butter",
 *   "get bread and jelly"
 * );
 * console.log(sim); // 0.75 (3 common words out of 4 unique)
 * ```
 */
export function calculateTextSimilarity(text1: string, text2: string): number {
  const words1 = new Set(text1.toLowerCase().split(/\s+/));
  const words2 = new Set(text2.toLowerCase().split(/\s+/));

  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);

  return intersection.size / union.size;
}