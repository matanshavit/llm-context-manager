import { encode } from 'gpt-tokenizer';

/**
 * Token counter using gpt-tokenizer library.
 * Uses GPT-4 tokenizer as approximation for Claude (both are BPE-based).
 */

const SAFETY_BUFFER = 1.15; // 15% buffer as per ticket requirements

export interface TokenCount {
  tokens: number;
  tokensWithBuffer: number;
}

/**
 * Count tokens in text using GPT-4 tokenizer (closest approximation to Claude).
 * Adds 10-15% safety buffer as Claude's actual tokenizer may differ.
 */
export function countTokens(text: string): TokenCount {
  if (!text || text.trim().length === 0) {
    return { tokens: 0, tokensWithBuffer: 0 };
  }

  try {
    // Use GPT-4 tokenizer as approximation for Claude
    // Both Claude and GPT use BPE-based tokenization
    const tokens = encode(text);
    const count = tokens.length;

    return {
      tokens: count,
      tokensWithBuffer: Math.ceil(count * SAFETY_BUFFER),
    };
  } catch (error) {
    console.error('[Token Counter] Error counting tokens:', error);
    // Fallback: rough estimate (4 chars per token)
    const estimate = Math.ceil(text.length / 4);
    return {
      tokens: estimate,
      tokensWithBuffer: Math.ceil(estimate * SAFETY_BUFFER),
    };
  }
}

/**
 * Count tokens for multiple text segments and return breakdown.
 */
export function countTokensBreakdown(segments: Record<string, string>): Record<string, TokenCount> {
  const result: Record<string, TokenCount> = {};

  for (const [key, text] of Object.entries(segments)) {
    result[key] = countTokens(text);
  }

  return result;
}
