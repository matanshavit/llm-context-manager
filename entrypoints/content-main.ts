import { parseSSEStream, type ParsedSSEContent } from '@/lib/sseParser';
import type { InterceptedRequest, InterceptedResponse } from '@/lib/types';

export default defineContentScript({
  matches: ['https://claude.ai/*'],
  runAt: 'document_start',
  world: 'MAIN',

  main() {
    // Save original functions before any page code runs
    const originalFetch = window.fetch;
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;

    // Fetch interception
    window.fetch = async function (...args: Parameters<typeof fetch>): Promise<Response> {
      const [resource, config] = args;
      const url = resource.toString();

      // Only intercept Claude completion API calls
      // Claude uses: https://claude.ai/api/organizations/{org_id}/chat_conversations/{conv_id}/completion
      const isClaudeCompletion = isClaudeCompletionUrl(url);

      if (!isClaudeCompletion) {
        return originalFetch.apply(this, args);
      }

      console.log('[LLM Context Manager] Intercepting Claude completion:', url);

      try {
        // Make original request
        const response = await originalFetch.apply(this, args);

        // Clone response so we can read it without consuming the original
        const clonedResponse = response.clone();

        // Extract request data
        const requestData: InterceptedRequest = {
          url,
          method: config?.method || 'GET',
          headers: extractHeaders(config?.headers),
          body: config?.body ? String(config.body) : null,
          timestamp: Date.now(),
        };

        console.log('[LLM Context Manager] Request body:', config?.body);

        // Extract response data based on content type
        const contentType = response.headers.get('content-type') || '';
        console.log('[LLM Context Manager] Response content-type:', contentType);
        console.log('[LLM Context Manager] Response status:', response.status);

        let responseData: unknown = null;
        let parsedSSEContent: ParsedSSEContent | null = null;

        try {
          if (contentType.includes('text/event-stream')) {
            // SSE response - parse to extract content
            const sseText = await clonedResponse.text();
            parsedSSEContent = parseSSEStream(sseText);

            // Store both raw SSE and parsed content
            responseData = {
              _type: 'sse_stream',
              rawStream: sseText,
              parsed: parsedSSEContent,
            };
          } else if (contentType.includes('application/json')) {
            responseData = await clonedResponse.json();
          } else if (contentType.includes('text/')) {
            responseData = await clonedResponse.text();
          } else {
            // Binary or unknown - just log metadata
            const blob = await clonedResponse.blob();
            responseData = {
              _metadata: 'Binary data',
              size: blob.size,
              type: contentType,
            };
          }
        } catch (parseError) {
          console.warn('[LLM Context Manager] Failed to parse response:', parseError);
          responseData = { _error: 'Failed to parse response body' };
        }

        // Create response object
        const responseInfo: InterceptedResponse = {
          url,
          status: response.status,
          statusText: response.statusText,
          headers: extractHeadersFromResponse(response),
          data: responseData,
          timestamp: Date.now(),
          contentType,
        };

        // Log full response data to main console
        console.log('[LLM Context Manager] Full response data:', responseData);

        // Log parsed SSE content if available
        if (parsedSSEContent && (parsedSSEContent.hasThinking || parsedSSEContent.hasText)) {
          console.log('[LLM Context Manager] Parsed SSE content:', {
            thinking:
              parsedSSEContent.thinking.substring(0, 100) +
              (parsedSSEContent.thinking.length > 100 ? '...' : ''),
            text:
              parsedSSEContent.text.substring(0, 100) +
              (parsedSSEContent.text.length > 100 ? '...' : ''),
            hasThinking: parsedSSEContent.hasThinking,
            hasText: parsedSSEContent.hasText,
          });
        }

        // Dispatch CustomEvent with intercepted data
        document.dispatchEvent(
          new CustomEvent('claude-api-intercepted', {
            detail: {
              request: requestData,
              response: responseInfo,
            },
          })
        );

        // Return original response unchanged
        return response;
      } catch (error) {
        console.error('[LLM Context Manager] Error intercepting fetch:', error);
        // Return original fetch on error to avoid breaking the page
        return originalFetch.apply(this, args);
      }
    };

    // XMLHttpRequest interception
    let xhrData: { method: string; url: string } | null = null;

    XMLHttpRequest.prototype.open = function (
      method: string,
      url: string | URL,
      ...rest: unknown[]
    ) {
      const urlString = url.toString();

      // Store for later in send()
      if (isClaudeCompletionUrl(urlString)) {
        xhrData = { method, url: urlString };
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return originalXHROpen.apply(this, [method, url, ...rest] as any);
    };

    XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
      // Store reference to 'this' for use in event listener
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      const xhr = this;

      if (xhrData && isClaudeCompletionUrl(xhrData.url)) {
        const { method, url } = xhrData;

        // Listen for response
        xhr.addEventListener('load', function () {
          try {
            const requestData: InterceptedRequest = {
              url,
              method,
              headers: {}, // XHR headers not easily accessible
              body: body ? String(body) : null,
              timestamp: Date.now(),
            };

            const contentType = xhr.getResponseHeader('content-type') || '';
            let responseData: unknown = null;

            try {
              if (contentType.includes('text/event-stream')) {
                // SSE response - parse to extract content
                const sseText = xhr.responseText;
                const parsedSSEContent = parseSSEStream(sseText);

                // Store both raw SSE and parsed content
                responseData = {
                  _type: 'sse_stream',
                  rawStream: sseText,
                  parsed: parsedSSEContent,
                };
              } else if (contentType.includes('application/json')) {
                responseData = JSON.parse(xhr.responseText);
              } else {
                responseData = xhr.responseText;
              }
            } catch (parseError) {
              console.warn('[LLM Context Manager] Failed to parse XHR response:', parseError);
              responseData = { _error: 'Failed to parse response body' };
            }

            const responseInfo: InterceptedResponse = {
              url,
              status: xhr.status,
              statusText: xhr.statusText,
              headers: getAllResponseHeaders(xhr),
              data: responseData,
              timestamp: Date.now(),
              contentType,
            };

            // Log full response data to main console
            console.log('[LLM Context Manager] Full XHR response data:', responseData);

            document.dispatchEvent(
              new CustomEvent('claude-api-intercepted', {
                detail: {
                  request: requestData,
                  response: responseInfo,
                },
              })
            );
          } catch (error) {
            console.error('[LLM Context Manager] Error intercepting XHR:', error);
          }
        });

        xhrData = null; // Reset
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return originalXHRSend.apply(this, [body] as any);
    };

    console.log('[LLM Context Manager] Fetch/XHR interception initialized');

    // Helper function to detect Claude completion API URLs
    function isClaudeCompletionUrl(url: string): boolean {
      return url.includes('claude.ai/api/') && url.includes('/completion');
    }

    // Helper functions
    function extractHeaders(headers: HeadersInit | undefined): Record<string, string> {
      const result: Record<string, string> = {};

      if (!headers) return result;

      if (headers instanceof Headers) {
        headers.forEach((value, key) => {
          result[key] = value;
        });
      } else if (Array.isArray(headers)) {
        headers.forEach(([key, value]) => {
          result[key] = value;
        });
      } else {
        Object.assign(result, headers);
      }

      return result;
    }

    function extractHeadersFromResponse(response: Response): Record<string, string> {
      const result: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        result[key] = value;
      });
      return result;
    }

    function getAllResponseHeaders(xhr: XMLHttpRequest): Record<string, string> {
      const headers: Record<string, string> = {};
      const headersString = xhr.getAllResponseHeaders();

      if (headersString) {
        headersString.split('\r\n').forEach(line => {
          const parts = line.split(': ');
          if (parts.length === 2) {
            headers[parts[0]] = parts[1];
          }
        });
      }

      return headers;
    }

    // TODO: Add EventSource interception if testing reveals it's needed
    // const OriginalEventSource = window.EventSource;
    // window.EventSource = function(url, config) { ... };
  },
});
