/**
 * API Route: GET /api/embeddings
 *
 * Fetches all document chunks with their embeddings from LanceDB.
 * Used by the graph visualization page to render the semantic similarity space.
 *
 * Returns:
 * - items: Array of embedding objects with vector, text, and metadata
 *
 * Each item contains:
 * - id: Unique identifier (documentId-chunkIndex)
 * - vector: 1024-dimensional embedding from Voyage AI
 * - text: The actual paragraph text
 * - group: Document ID (for aggregation and coloring)
 * - meta: Additional metadata (documentId, chunkIndex)
 */

import { NextResponse } from 'next/server';
import { initVectorStore } from '@/lib/services/vectorStore';

export async function GET() {
  try {
    // Connect to LanceDB and open the embeddings table
    const database = await initVectorStore();
    const table = await database.openTable('instruction_embeddings');

    // Fetch all embeddings (limit 1000 for safety, but typically < 200)
    const results = await table.query().limit(1000).toArray();

    // Transform database rows to the format expected by EmbeddingExplorer component
    const items = results.map((row: { documentId: string; chunkIndex: number; embedding: number[]; content: string }) => ({
      id: `${row.documentId}-${row.chunkIndex}`,  // Unique chunk identifier
      vector: row.embedding,                       // 1024-dim vector from Voyage AI
      text: row.content,                           // Paragraph text
      group: row.documentId,                       // Document ID for grouping
      meta: {
        documentId: row.documentId,
        chunkIndex: row.chunkIndex,
      }
    }));

    return NextResponse.json({ items });
  } catch (error) {
    console.error('Error fetching embeddings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch embeddings' },
      { status: 500 }
    );
  }
}