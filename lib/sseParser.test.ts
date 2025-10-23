import { describe, it, expect } from 'vitest';

import { parseSSEStream, isSSEResponse } from './sseParser';

describe('sseParser', () => {
  it('should parse thinking deltas from SSE stream', () => {
    const sseStream = `event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"Let me think"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":" about this"}}`;

    const result = parseSSEStream(sseStream);
    expect(result.thinking).toBe('Let me think about this');
    expect(result.hasThinking).toBe(true);
  });

  it('should parse text deltas from SSE stream', () => {
    const sseStream = `event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"Hello"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":" world"}}`;

    const result = parseSSEStream(sseStream);
    expect(result.text).toBe('Hello world');
    expect(result.hasText).toBe(true);
  });

  it('should handle empty SSE stream', () => {
    const result = parseSSEStream('');
    expect(result.thinking).toBe('');
    expect(result.text).toBe('');
    expect(result.hasThinking).toBe(false);
    expect(result.hasText).toBe(false);
  });

  it('should detect SSE content type', () => {
    expect(isSSEResponse('text/event-stream')).toBe(true);
    expect(isSSEResponse('text/event-stream; charset=utf-8')).toBe(true);
    expect(isSSEResponse('application/json')).toBe(false);
    expect(isSSEResponse(null)).toBe(false);
  });
});
