# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# pbjdiff - PB&J Instruction Divergence Experiment

## Project Overview

A web application that visualizes how different people write instructions for making a PB&J sandwich. Users edit a baseline document once, then their submission is:
1. Chunked into paragraphs
2. Embedded using Voyage AI (voyage-3 model)
3. Stored in local LanceDB
4. Visualized in a force-directed graph where semantic similarity determines edge weights

The repository includes 25 pre-seeded instruction examples (148 total chunks with embeddings) covering diverse writing styles from technical to poetic.

## Essential Commands

```bash
npm install           # Install dependencies
npm run dev           # Start dev server (localhost:3000)
npm run build         # Build for production
npm run lint          # Run ESLint
npm run seed          # Re-seed database (requires VOYAGE_API_KEY, takes ~8-10 min)
```

## Environment Variables

Create `.env.local` (copy from `.env.example`):
```bash
VOYAGE_API_KEY=your_key_here  # Only needed for new submissions or re-seeding
```

**Note**: The app works immediately without an API key due to pre-seeded data in `data/lancedb/`.

## Architecture

**Stack**: Next.js 15 (App Router) + TypeScript + Tailwind CSS + LanceDB (local vector DB) + Voyage AI embeddings

**Key Design Decisions**:
- Fully local vector database (committed to git with seed data)
- Paragraph-level chunking for semantic coherence
- Document similarity computed via cosine similarity of aggregated chunk embeddings
- Default similarity threshold: 0.5 for graph edges

**Directory Structure**:
```
app/                  # Next.js pages (mostly unimplemented)
lib/services/         # Core business logic (implemented)
  ├── voyage.ts       # Embedding generation via Voyage AI
  ├── vectorStore.ts  # LanceDB connection and CRUD
  ├── diffEngine.ts   # Document chunking utilities
  └── graphBuilder.ts # Graph construction from vectors
lib/types/            # TypeScript interfaces
seed-data/            # 25 pre-written instruction examples
data/lancedb/         # Persistent vector database (COMMITTED)
scripts/seed.ts       # One-time seeding script with rate limiting
```

## Core Services (lib/services/)

### voyage.ts
- `generateEmbedding(text: string)`: Single text → vector
- `generateEmbeddings(texts: string[])`: Batch texts → vectors (use for rate limit efficiency)
- Model: `voyage-3`

### vectorStore.ts
- `initVectorStore()`: Lazy connection to `data/lancedb/`
- `storeEmbeddings(chunks: DocumentChunk[])`: Upsert chunks into `instruction_embeddings` table
- `findSimilar(embedding, limit)`: Vector search returning top-k by cosine similarity
- `getAllDocuments()`: Retrieve all chunks (for graph building)
- **Important**: LanceDB converts distances to similarities via `1 - distance`

### diffEngine.ts
- `chunkDocument(content: string)`: Splits text by double newlines (`\n\n`) into paragraph chunks
- Used by seeding script and future submission API

### graphBuilder.ts
- `buildSimilarityGraph(threshold: number)`: Constructs `GraphNode[]` and `GraphEdge[]` from all documents
- Aggregates chunk embeddings per document, computes pairwise similarities
- Filters edges below threshold (default 0.5)

## Data Flows

**Submission** (not yet implemented):
```
User text → chunkDocument() → generateEmbeddings() → storeEmbeddings() → Success
```

**Graph Generation** (not yet implemented):
```
getAllDocuments() → buildSimilarityGraph(threshold) → {nodes, edges} → Frontend visualization
```

**Seeding** (already done, committed):
```
25 .txt files → chunkDocument() → generateEmbeddings() (rate-limited) → storeEmbeddings()
Result: 148 chunks in data/lancedb/instruction_embeddings table
```

## Implementation Status

**✅ Completed**:
- Core services (voyage, vectorStore, diffEngine, graphBuilder)
- Seeding infrastructure with rate limiting
- 25 diverse instruction examples pre-embedded (148 chunks)
- TypeScript types

**🚧 TODO** (in priority order):
1. **Graph visualization page** (`app/graph/page.tsx`) - START HERE since data exists
   - Fetch from `/api/graph`
   - Render with D3.js/vis.js/react-force-graph (Lombardi-style force-directed)
   - Interactive: hover tooltips, zoom/pan, click to view full doc

2. **API route: GET /api/graph**
   - Call `getAllDocuments()` and `buildSimilarityGraph(0.5)`
   - Return `{nodes: GraphNode[], edges: GraphEdge[]}`

3. **Landing page** (`app/page.tsx`)
   - Explain experiment concept
   - Navigation to graph and editor

4. **Editor page** (`app/edit/page.tsx`)
   - Textarea with baseline PB&J instructions
   - Validation: must differ from original
   - Submit to `/api/submit`

5. **API route: POST /api/submit**
   - Accept `{content: string}`
   - Generate UUID
   - Call `chunkDocument()`, `generateEmbeddings()`, `storeEmbeddings()`
   - Return `{id: string, success: boolean}`

6. **Optional enhancements**:
   - GET `/api/document/[id]` for full document view
   - Threshold slider on graph page
   - Cluster coloring/labeling

## Key Implementation Notes

### Document ID Strategy
Use `crypto.randomUUID()` for new submissions. Seeded documents use filename without extension (e.g., `01-basic`).

### One-Edit-Per-User Enforcement
Recommendation: Start with localStorage (easy bypass), add IP tracking later if needed.

### Graph Visualization Libraries
- **react-force-graph**: Easiest Next.js integration, good performance, WebGL support
- **D3.js**: Most flexible, steeper learning curve
- **vis.js**: Quick setup, less customizable

### Voyage AI Rate Limits
Free tier: 3 requests/minute. The seeding script handles this with 20s delays. For production with many users, consider:
- Queue system for embedding generation
- Batch multiple submissions
- Upgrade API plan

### LanceDB on Vercel
**Warning**: Vercel has read-only filesystem in production. For deployment:
- Use Vercel KV/Blob for persistence, OR
- Switch to hosted vector DB (Pinecone, Weaviate), OR
- Deploy to VPS with writable storage

## Development Tips

**Testing vector search locally**:
```typescript
import { findSimilar } from '@/lib/services/vectorStore';
import { generateEmbedding } from '@/lib/services/voyage';

const query = "First, get bread from the pantry";
const embedding = await generateEmbedding(query);
const results = await findSimilar(embedding, 5);
console.log(results); // Top 5 similar chunks
```

**Adding documents programmatically**:
```typescript
import { chunkDocument } from '@/lib/services/diffEngine';
import { generateEmbeddings } from '@/lib/services/voyage';
import { storeEmbeddings } from '@/lib/services/vectorStore';

const chunks = chunkDocument(userText);
const embeddings = await generateEmbeddings(chunks);
const docChunks = chunks.map((c, i) => ({
  documentId: crypto.randomUUID(),
  chunkIndex: i,
  content: c,
  embedding: embeddings[i]
}));
await storeEmbeddings(docChunks);
```