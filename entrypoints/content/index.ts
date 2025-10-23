// ISOLATED world content script - runs in extension context with chrome API access
// Listens for CustomEvents from MAIN world and forwards to background

export default defineContentScript({
  matches: ['https://claude.ai/*'],
  runAt: 'document_start',
  // world: 'ISOLATED' is the default, no need to specify

  main() {
    document.addEventListener('claude-api-intercepted', ((event: CustomEvent) => {
      try {
        const { request, response } = event.detail;

        // Validation: Ensure data structure is correct
        if (!request || !response) {
          console.warn('[LLM Context Manager] Invalid intercepted data structure');
          return;
        }

        // Validation: Ensure URL is actually Claude completion API
        const isValidUrl =
          request.url &&
          request.url.includes('claude.ai/api/') &&
          request.url.includes('/completion');

        if (!isValidUrl) {
          console.warn('[LLM Context Manager] Intercepted invalid URL:', request.url);
          return;
        }

        // Sanitization: Limit string lengths to prevent abuse
        const sanitizedRequest = {
          url: String(request.url).substring(0, 2000),
          method: String(request.method).substring(0, 10),
          headers: sanitizeHeaders(request.headers),
          body: request.body ? String(request.body).substring(0, 100000) : null, // 100KB limit
          timestamp: Number(request.timestamp),
        };

        const sanitizedResponse = {
          url: String(response.url).substring(0, 2000),
          status: Number(response.status),
          statusText: String(response.statusText).substring(0, 100),
          headers: sanitizeHeaders(response.headers),
          data: response.data, // Keep full data for now, background can handle
          timestamp: Number(response.timestamp),
          contentType: response.contentType ? String(response.contentType).substring(0, 200) : null,
        };

        // Forward to background script
        chrome.runtime
          .sendMessage({
            type: 'CLAUDE_API_INTERCEPTED',
            request: sanitizedRequest,
            response: sanitizedResponse,
          })
          .catch(error => {
            console.error('[LLM Context Manager] Error sending message to background:', error);
          });
      } catch (error) {
        console.error('[LLM Context Manager] Error in ISOLATED listener:', error);
      }
    }) as EventListener);

    function sanitizeHeaders(headers: unknown): Record<string, string> {
      const result: Record<string, string> = {};

      if (headers && typeof headers === 'object') {
        Object.keys(headers)
          .slice(0, 50)
          .forEach(key => {
            // Max 50 headers
            const sanitizedKey = String(key).substring(0, 200);
            const sanitizedValue = String(headers[key]).substring(0, 2000);
            result[sanitizedKey] = sanitizedValue;
          });
      }

      return result;
    }

    console.log('[LLM Context Manager] ISOLATED world listener initialized');
  },
});
