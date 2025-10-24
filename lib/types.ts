/**
 * Message types for communication between content scripts and background
 */

export interface InterceptedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
  timestamp: number;
}

export interface InterceptedResponse {
  url: string;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: unknown;
  timestamp: number;
  contentType: string | null;
}

export interface ClaudeApiMessage {
  type: 'CLAUDE_API_INTERCEPTED';
  request: InterceptedRequest;
  response: InterceptedResponse;
}

export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
}

export interface TokenCounts {
  input: {
    prompt: number;
    promptWithBuffer: number;
  };
  output: {
    thinking: number;
    text: number;
    total: number;
    totalWithBuffer: number;
  };
  total: number;
  totalWithBuffer: number;
}

export interface StoredCall {
  request: InterceptedRequest;
  response: InterceptedResponse;
  timestamp: number;
  tokenCounts?: TokenCounts; // Optional for backward compatibility
}
