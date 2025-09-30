/**
 * Graph Builder Service
 *
 * Constructs semantic similarity graphs from document embeddings.
 * Nodes represent documents, edges represent semantic similarity relationships.
 *
 * The graph can be used for:
 * - Visualizing document relationships (force-directed layouts)
 * - Identifying clusters of similar writing styles
 * - Finding outliers or unique documents
 */

import { GraphNode, GraphEdge } from '@/lib/types';
import { findSimilar, getAllDocuments } from './vectorStore';

/**
 * Builds a similarity graph from all documents in the vector database
 *
 * Algorithm:
 * 1. Fetch all documents and their embeddings
 * 2. For each document, find its K most similar neighbors
 * 3. Create edges for similarities above the threshold
 * 4. Deduplicate edges (undirected graph)
 *
 * @param threshold - Minimum similarity score (0-1) to create an edge (default: 0.5)
 * @returns Object containing graph nodes and edges
 *
 * @example
 * ```typescript
 * // Build graph with default threshold
 * const { nodes, edges } = await buildSimilarityGraph(0.5);
 * console.log(`Graph has ${nodes.length} nodes and ${edges.length} edges`);
 *
 * // Higher threshold = sparser graph (only very similar documents connected)
 * const sparse = await buildSimilarityGraph(0.8);
 * ```
 */
export async function buildSimilarityGraph(
  threshold: number = 0.5
): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
  const allDocs = await getAllDocuments();

  // Create nodes (one per document)
  const nodes: GraphNode[] = allDocs.map(doc => ({
    id: doc.documentId,
    content: doc.content,
  }));

  const edges: GraphEdge[] = [];
  const processedPairs = new Set<string>();

  // For each document, find similar documents and create edges
  for (const doc of allDocs) {
    const similar = await findSimilar(doc.embedding, 5);

    for (const sim of similar) {
      // Skip self-similarity
      if (sim.documentId === doc.documentId) continue;

      // Skip if similarity below threshold
      if (sim.similarity < threshold) continue;

      // Create a unique key for this pair (sorted to avoid duplicates)
      // This ensures undirected edges: A-B and B-A are the same
      const pairKey = [doc.documentId, sim.documentId].sort().join('-');

      if (!processedPairs.has(pairKey)) {
        edges.push({
          source: doc.documentId,
          target: sim.documentId,
          weight: sim.similarity,
        });
        processedPairs.add(pairKey);
      }
    }
  }

  return { nodes, edges };
}

/**
 * Clusters documents into groups based on edge similarity
 *
 * **Note**: This is a basic greedy clustering implementation.
 * For production use, consider:
 * - Community detection algorithms (Louvain, Label Propagation)
 * - Hierarchical clustering
 * - DBSCAN or other density-based methods
 *
 * @param edges - Graph edges with similarity weights
 * @param threshold - Minimum similarity to form a cluster (default: 0.7)
 * @returns Array of clusters (each cluster is an array of document IDs)
 *
 * @example
 * ```typescript
 * const { edges } = await buildSimilarityGraph(0.5);
 * const clusters = clusterDocuments(edges, 0.75);
 * console.log(`Found ${clusters.length} clusters`);
 * clusters.forEach((cluster, i) => {
 *   console.log(`Cluster ${i}: ${cluster.join(', ')}`);
 * });
 * ```
 */
export function clusterDocuments(
  edges: GraphEdge[],
  threshold: number = 0.7
): string[][] {
  const clusters: string[][] = [];
  const visited = new Set<string>();

  // Simple greedy clustering: connect pairs with high similarity
  for (const edge of edges) {
    if (edge.weight >= threshold) {
      if (!visited.has(edge.source) && !visited.has(edge.target)) {
        clusters.push([edge.source, edge.target]);
        visited.add(edge.source);
        visited.add(edge.target);
      }
    }
  }

  return clusters;
}