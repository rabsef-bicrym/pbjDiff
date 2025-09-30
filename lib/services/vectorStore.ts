/**
 * LanceDB Vector Store Service
 *
 * Manages persistent vector storage using LanceDB, a local embedded vector database.
 * All data is stored in the `data/lancedb/` directory and committed to version control.
 *
 * Key Features:
 * - Local-first: No cloud dependencies
 * - Persistent: Data survives application restarts
 * - Fast: Optimized vector similarity search
 * - Type-safe: Full TypeScript support
 *
 * @see https://lancedb.github.io/lancedb/
 */

import * as lancedb from '@lancedb/lancedb';
import { DocumentChunk, SimilarityResult } from '@/lib/types';
import path from 'path';

// Database location: data/lancedb/ (committed to git)
const DB_PATH = path.join(process.cwd(), 'data', 'lancedb');

// Singleton connection instance
let db: lancedb.Connection | null = null;

/**
 * Initializes or returns existing LanceDB connection
 *
 * Uses singleton pattern to ensure only one connection exists.
 * Connection is lazy-loaded on first access.
 *
 * @returns Promise resolving to LanceDB Connection
 * @throws Error if database directory is not accessible
 */
export async function initVectorStore(): Promise<lancedb.Connection> {
  if (!db) {
    db = await lancedb.connect(DB_PATH);
  }
  return db;
}

/**
 * Stores document chunks with their embeddings in the vector database
 *
 * Automatically creates the `instruction_embeddings` table if it doesn't exist.
 * If the table exists, appends new chunks to it.
 *
 * @param chunks - Array of document chunks with embeddings to store
 * @throws Error if database write fails
 *
 * @example
 * ```typescript
 * const chunks: DocumentChunk[] = [
 *   {
 *     documentId: '01-basic',
 *     chunkIndex: 0,
 *     content: 'First, get two slices of bread.',
 *     embedding: [0.1, 0.2, ...] // 1024-dim vector
 *   }
 * ];
 * await storeEmbeddings(chunks);
 * ```
 */
export async function storeEmbeddings(chunks: DocumentChunk[]): Promise<void> {
  const database = await initVectorStore();

  try {
    // Try to open existing table
    const table = await database.openTable('instruction_embeddings');
    await table.add(chunks);
  } catch {
    // Table doesn't exist yet, create it
    await database.createTable('instruction_embeddings', chunks);
  }
}

/**
 * Finds document chunks similar to the given embedding vector
 *
 * Uses cosine similarity via LanceDB's vector search.
 * Results are sorted by similarity (highest first).
 *
 * **Important**: LanceDB returns distances, which we convert to similarities
 * using the formula: similarity = 1 - distance
 *
 * @param embedding - Query vector (typically from Voyage AI)
 * @param limit - Maximum number of results to return (default: 10)
 * @returns Promise resolving to array of similar chunks with similarity scores
 *
 * @example
 * ```typescript
 * const queryEmbedding = await generateEmbedding("bread and peanut butter");
 * const similar = await findSimilar(queryEmbedding, 5);
 * console.log(similar[0].similarity); // 0.95 (very similar)
 * ```
 */
export async function findSimilar(
  embedding: number[],
  limit: number = 10
): Promise<SimilarityResult[]> {
  const database = await initVectorStore();

  try {
    const table = await database.openTable('instruction_embeddings');
    const results = await table
      .search(embedding)
      .limit(limit)
      .execute();

    return results.map((result: { documentId: string; _distance: number; content: string }) => ({
      documentId: result.documentId,
      similarity: 1 - result._distance, // Convert distance to similarity (0-1 range)
      content: result.content,
    }));
  } catch (error) {
    console.error('Error finding similar documents:', error);
    return [];
  }
}

/**
 * Retrieves all document chunks from the vector database
 *
 * Used primarily for building the full similarity graph.
 * Returns ALL chunks including their embeddings and metadata.
 *
 * @returns Promise resolving to array of all document chunks
 *
 * @example
 * ```typescript
 * const allDocs = await getAllDocuments();
 * console.log(allDocs.length); // 148 (from 25 seed documents)
 * ```
 */
export async function getAllDocuments(): Promise<DocumentChunk[]> {
  const database = await initVectorStore();

  try {
    const table = await database.openTable('instruction_embeddings');
    const results = await table.query().execute();
    return results as DocumentChunk[];
  } catch (error) {
    console.error('Error fetching documents:', error);
    return [];
  }
}