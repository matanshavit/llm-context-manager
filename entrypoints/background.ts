import type { ClaudeApiMessage, TokenUsage } from '@/lib/types';

export default defineBackground(() => {
  console.log('[LLM Context Manager] Background script initialized', {
    id: browser.runtime.id,
  });

  // Listen for messages from content scripts
  chrome.runtime.onMessage.addListener((message, sender, _sendResponse) => {
    if (message.type === 'CLAUDE_API_INTERCEPTED') {
      handleClaudeApiInterception(message as ClaudeApiMessage, sender);
    }

    // Return false to indicate synchronous response (no sendResponse needed)
    return false;
  });
});

function handleClaudeApiInterception(
  message: ClaudeApiMessage,
  sender: chrome.runtime.MessageSender
) {
  try {
    const { request, response } = message;

    // Log intercepted data (ACCEPTANCE CRITERIA: Console logs show intercepted data)
    console.log('[LLM Context Manager] Intercepted Claude API call:', {
      url: request.url,
      method: request.method,
      status: response.status,
      timestamp: new Date(request.timestamp).toISOString(),
      tabId: sender.tab?.id,
    });

    // Extract token usage if present in response
    if (response.data && typeof response.data === 'object' && 'usage' in response.data) {
      const usage = response.data.usage as TokenUsage;

      console.log('[LLM Context Manager] Token usage:', {
        input_tokens: usage.input_tokens,
        output_tokens: usage.output_tokens,
        cache_creation_input_tokens: usage.cache_creation_input_tokens,
        cache_read_input_tokens: usage.cache_read_input_tokens,
        total_tokens: usage.input_tokens + usage.output_tokens,
      });
    }

    // Log full request/response for debugging
    console.log('[LLM Context Manager] Full request:', request);
    console.log('[LLM Context Manager] Full response:', response);

    // Store in chrome.storage for future use
    storeInterceptedData(request, response).catch(error => {
      console.error('[LLM Context Manager] Error storing data:', error);
    });
  } catch (error) {
    console.error('[LLM Context Manager] Error handling interception:', error);
  }
}

async function storeInterceptedData(request: unknown, response: unknown): Promise<void> {
  try {
    // For now, just store the last 10 intercepted calls
    // Future: Implement proper storage strategy with limits
    const stored = await chrome.storage.local.get('interceptedCalls');
    const calls = stored.interceptedCalls || [];

    calls.push({
      request,
      response,
      timestamp: Date.now(),
    });

    // Keep only last 10 calls
    if (calls.length > 10) {
      calls.shift();
    }

    await chrome.storage.local.set({ interceptedCalls: calls });

    console.log('[LLM Context Manager] Stored intercepted call, total stored:', calls.length);
  } catch (error) {
    console.error('[LLM Context Manager] Storage error:', error);
  }
}
