/**
 * Voyage AI Embedding Service
 *
 * Handles text-to-vector embedding generation using Voyage AI's API.
 * Uses the voyage-3 model for high-quality semantic embeddings.
 *
 * @see https://docs.voyageai.com/
 */

import { VoyageAIClient } from 'voyageai';

// Initialize Voyage AI client with API key from environment
const client = new VoyageAIClient({
  apiKey: process.env.VOYAGE_API_KEY,
});

/**
 * Generates a vector embedding for a single text string
 *
 * @param text - The text to embed
 * @returns A Promise resolving to a number array (embedding vector)
 * @throws Error if API call fails or API key is missing
 *
 * @example
 * ```typescript
 * const embedding = await generateEmbedding("First, get two slices of bread");
 * console.log(embedding.length); // 1024 (voyage-3 dimension)
 * ```
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await client.embed({
    input: text,
    model: 'voyage-3',
  });

  return response.data[0].embedding;
}

/**
 * Generates vector embeddings for multiple texts in a single batch request
 *
 * Preferred over multiple `generateEmbedding` calls for efficiency:
 * - Reduces API calls (rate limit friendly)
 * - Better for processing document chunks
 * - Maintains order: output[i] corresponds to texts[i]
 *
 * @param texts - Array of text strings to embed
 * @returns A Promise resolving to a 2D array of embeddings
 * @throws Error if API call fails or API key is missing
 *
 * @example
 * ```typescript
 * const chunks = ["First paragraph...", "Second paragraph..."];
 * const embeddings = await generateEmbeddings(chunks);
 * console.log(embeddings.length); // 2
 * console.log(embeddings[0].length); // 1024
 * ```
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const response = await client.embed({
    input: texts,
    model: 'voyage-3',
  });

  return response.data.map(item => item.embedding);
}