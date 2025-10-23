/**
 * Parser for Server-Sent Events (SSE) from Claude API.
 * Extracts thinking blocks and text blocks from the event stream.
 */

export interface ParsedSSEContent {
  thinking: string;
  text: string;
  hasThinking: boolean;
  hasText: boolean;
}

/**
 * Parse SSE stream and extract content blocks.
 *
 * Claude SSE format:
 * event: content_block_delta
 * data: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"..."}}
 *
 * event: content_block_delta
 * data: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"..."}}
 */
export function parseSSEStream(sseText: string): ParsedSSEContent {
  const result: ParsedSSEContent = {
    thinking: '',
    text: '',
    hasThinking: false,
    hasText: false,
  };

  if (!sseText || typeof sseText !== 'string') {
    return result;
  }

  try {
    // Split by double newline to get individual events
    const events = sseText.split('\n\n');

    for (const event of events) {
      // Parse event lines
      const lines = event.split('\n');
      let eventType = '';
      let data = '';

      for (const line of lines) {
        if (line.startsWith('event: ')) {
          eventType = line.substring(7).trim();
        } else if (line.startsWith('data: ')) {
          data = line.substring(6).trim();
        }
      }

      // Only process content_block_delta events
      if (eventType === 'content_block_delta' && data) {
        try {
          const parsed = JSON.parse(data);

          // Extract thinking deltas
          if (parsed.delta?.type === 'thinking_delta' && parsed.delta.thinking) {
            result.thinking += parsed.delta.thinking;
            result.hasThinking = true;
          }

          // Extract text deltas
          if (parsed.delta?.type === 'text_delta' && parsed.delta.text) {
            result.text += parsed.delta.text;
            result.hasText = true;
          }
        } catch (parseError) {
          // Skip malformed JSON in individual events
          console.warn('[SSE Parser] Failed to parse event data:', parseError);
        }
      }
    }

    return result;
  } catch (error) {
    console.error('[SSE Parser] Error parsing SSE stream:', error);
    return result;
  }
}

/**
 * Check if content type indicates SSE stream
 */
export function isSSEResponse(contentType: string | null): boolean {
  return contentType?.includes('text/event-stream') ?? false;
}
