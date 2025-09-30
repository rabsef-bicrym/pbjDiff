// Seed script to populate LanceDB with example instructions
// Run once to generate embeddings and populate the database

import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { generateEmbeddings } from '../lib/services/voyage';
import { storeEmbeddings } from '../lib/services/vectorStore';
import { chunkDocument } from '../lib/services/diffEngine';
import { DocumentChunk } from '../lib/types';

async function seedDatabase() {
  console.log('🌱 Starting database seed...\n');

  const seedDataDir = path.join(process.cwd(), 'seed-data');
  const files = fs.readdirSync(seedDataDir).filter(f => f.endsWith('.txt'));

  console.log(`Found ${files.length} instruction files to process\n`);

  let totalChunks = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const filePath = path.join(seedDataDir, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    const documentId = path.basename(file, '.txt');

    console.log(`[${i + 1}/${files.length}] Processing: ${file}`);

    // Chunk the document
    const chunks = chunkDocument(content);
    console.log(`  - Split into ${chunks.length} chunks`);

    // Generate embeddings for all chunks
    console.log(`  - Generating embeddings...`);
    const embeddings = await generateEmbeddings(chunks);

    // Create document chunks with embeddings
    const documentChunks: DocumentChunk[] = chunks.map((chunk, i) => ({
      documentId,
      chunkIndex: i,
      content: chunk,
      embedding: embeddings[i],
    }));

    // Store in LanceDB
    console.log(`  - Storing in vector database...`);
    await storeEmbeddings(documentChunks);

    totalChunks += chunks.length;
    console.log(`  ✓ Complete\n`);

    // Rate limit: 3 RPM = wait 20 seconds between requests
    if (i < files.length - 1) {
      console.log(`  ⏳ Waiting 20s to respect rate limits...\n`);
      await new Promise(resolve => setTimeout(resolve, 20000));
    }
  }

  console.log(`\n✨ Seed complete!`);
  console.log(`   Files processed: ${files.length}`);
  console.log(`   Total chunks: ${totalChunks}`);
  console.log(`   Database location: ${path.join(process.cwd(), 'data/lancedb')}\n`);
}

// Run the seed
seedDatabase()
  .then(() => {
    console.log('🎉 Database seeded successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  });