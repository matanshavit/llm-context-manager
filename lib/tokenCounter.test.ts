import { describe, it, expect } from 'vitest';

import { countTokens, countTokensBreakdown } from './tokenCounter';

describe('tokenCounter', () => {
  it('should count tokens in simple text', () => {
    const result = countTokens('Hello world');
    expect(result.tokens).toBeGreaterThan(0);
    expect(result.tokensWithBuffer).toBeGreaterThan(result.tokens);
  });

  it('should handle empty strings', () => {
    const result = countTokens('');
    expect(result.tokens).toBe(0);
    expect(result.tokensWithBuffer).toBe(0);
  });

  it('should apply 15% buffer correctly', () => {
    const result = countTokens('test');
    const expectedBuffer = Math.ceil(result.tokens * 1.15);
    expect(result.tokensWithBuffer).toBe(expectedBuffer);
  });

  it('should count code with appropriate tokens', () => {
    const code = 'function test() { return 42; }';
    const result = countTokens(code);
    expect(result.tokens).toBeGreaterThan(5);
  });

  it('should handle breakdown for multiple segments', () => {
    const breakdown = countTokensBreakdown({
      prompt: 'What is 2+2?',
      thinking: 'Let me calculate...',
      response: 'The answer is 4',
    });

    expect(breakdown.prompt.tokens).toBeGreaterThan(0);
    expect(breakdown.thinking.tokens).toBeGreaterThan(0);
    expect(breakdown.response.tokens).toBeGreaterThan(0);
  });
});
