/**
 * Core Type Definitions for pbjdiff
 *
 * Defines interfaces for documents, embeddings, and graph structures
 * used throughout the application.
 */

/**
 * Represents a complete instruction document
 *
 * Used for user submissions and baseline documents.
 */
export interface InstructionDocument {
  /** Unique document identifier (UUID or filename-based) */
  id: string;

  /** Full text content of the instruction document */
  content: string;

  /** Timestamp when document was created */
  createdAt: Date;

  /** Optional: Full document embedding (if not chunked) */
  embedding?: number[];
}

/**
 * Represents a paragraph-level chunk of a document with its embedding
 *
 * Documents are split into chunks for finer-grained semantic analysis.
 * Each chunk gets its own embedding vector from Voyage AI.
 */
export interface DocumentChunk {
  /** ID of the parent document */
  documentId: string;

  /** Position of this chunk within the document (0-indexed) */
  chunkIndex: number;

  /** The text content of this chunk (typically one paragraph) */
  content: string;

  /** 1024-dimensional embedding vector from Voyage AI */
  embedding: number[];
}

/**
 * Result from vector similarity search
 *
 * Returned by `findSimilar()` when querying the vector database.
 */
export interface SimilarityResult {
  /** ID of the similar document */
  documentId: string;

  /** Cosine similarity score (0-1, where 1 is identical) */
  similarity: number;

  /** Text content of the similar chunk */
  content: string;
}

/**
 * Node in the similarity graph
 *
 * Represents one document in the graph visualization.
 */
export interface GraphNode {
  /** Unique node identifier (document ID) */
  id: string;

  /** Text content (for tooltips and detail views) */
  content: string;

  /** Optional: X coordinate (if pre-computed layout) */
  x?: number;

  /** Optional: Y coordinate (if pre-computed layout) */
  y?: number;
}

/**
 * Edge in the similarity graph
 *
 * Represents a semantic similarity relationship between two documents.
 */
export interface GraphEdge {
  /** Source node ID */
  source: string;

  /** Target node ID */
  target: string;

  /** Edge weight (cosine similarity score, 0-1) */
  weight: number;
}