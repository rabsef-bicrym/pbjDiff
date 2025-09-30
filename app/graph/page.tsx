"use client";

/**
 * Graph Visualization Page
 *
 * Displays an interactive 2D visualization of all PB&J instruction documents
 * in embedding space. Documents are projected from 1024 dimensions to 2D using PCA.
 *
 * Features:
 * - Real-time loading of embeddings from LanceDB via API
 * - Interactive exploration (click, pan, zoom)
 * - Semantic similarity visualization
 * - Document aggregation (chunks combined by document ID)
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import EmbeddingExplorer from '@/components/EmbeddingExplorer';

type EmbeddingItem = {
  id: string;
  vector: number[];
  text?: string;
  group?: string;
  meta?: Record<string, string | number>;
};

export default function GraphPage() {
  const [items, setItems] = useState<EmbeddingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchEmbeddings() {
      try {
        const response = await fetch('/api/embeddings');
        if (!response.ok) {
          throw new Error('Failed to fetch embeddings');
        }
        const data = await response.json();
        setItems(data.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchEmbeddings();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b1020] flex items-center justify-center">
        <div className="text-white text-xl">Loading embeddings...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0b1020] flex items-center justify-center">
        <div className="text-red-400 text-xl">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1020]">
      <div className="container mx-auto p-4">
        <div className="mb-4">
          <Link
            href="/"
            className="text-white/60 hover:text-white transition text-sm"
          >
            ← Back to Home
          </Link>
        </div>
        <EmbeddingExplorer items={items} labelKey="group" k={6} />
      </div>
    </div>
  );
}