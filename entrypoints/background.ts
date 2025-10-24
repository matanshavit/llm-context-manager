import { countTokens } from '@/lib/tokenCounter';
import type { ClaudeApiMessage, TokenUsage, TokenCounts, StoredCall } from '@/lib/types';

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
    // Calculate token counts
    const tokenCounts = calculateTokenCounts(request, response);

    // For now, just store the last 10 intercepted calls
    // Future: Implement proper storage strategy with limits
    const stored = await chrome.storage.local.get('interceptedCalls');
    const calls = stored.interceptedCalls || [];

    calls.push({
      request,
      response,
      timestamp: Date.now(),
      tokenCounts, // Add token counts
    } as StoredCall);

    // Keep only last 10 calls
    if (calls.length > 10) {
      calls.shift();
    }

    await chrome.storage.local.set({ interceptedCalls: calls });

    console.log('[LLM Context Manager] Stored intercepted call, total stored:', calls.length);

    // Log token counts for debugging
    if (tokenCounts) {
      console.log('[LLM Context Manager] Token counts:', {
        input: tokenCounts.input.prompt,
        output: tokenCounts.output.total,
        thinking: tokenCounts.output.thinking,
        text: tokenCounts.output.text,
        total: tokenCounts.total,
        totalWithBuffer: tokenCounts.totalWithBuffer,
      });
    }
  } catch (error) {
    console.error('[LLM Context Manager] Storage error:', error);
  }
}

// Add new function to calculate token counts
function calculateTokenCounts(request: unknown, response: unknown): TokenCounts | null {
  try {
    // Extract request prompt
    let promptText = '';
    if (request && typeof request === 'object' && 'body' in request) {
      const body = request.body;
      if (typeof body === 'string') {
        try {
          const parsed = JSON.parse(body);
          // Claude API sends prompt in 'prompt' field
          promptText = parsed.prompt || '';
        } catch {
          // If not JSON, use raw body
          promptText = body;
        }
      }
    }

    // Extract response content (thinking + text)
    let thinkingText = '';
    let responseText = '';

    if (response && typeof response === 'object' && 'data' in response) {
      const data = response.data;

      // Check if it's parsed SSE data
      if (data && typeof data === 'object' && '_type' in data && data._type === 'sse_stream') {
        if ('parsed' in data && data.parsed) {
          const parsed = data.parsed as { thinking?: string; text?: string };
          thinkingText = parsed.thinking || '';
          responseText = parsed.text || '';
        }
      }
    }

    // Count tokens for each segment
    const promptCount = countTokens(promptText);
    const thinkingCount = countTokens(thinkingText);
    const textCount = countTokens(responseText);

    const outputTotal = thinkingCount.tokens + textCount.tokens;
    const outputTotalWithBuffer = thinkingCount.tokensWithBuffer + textCount.tokensWithBuffer;

    const total = promptCount.tokens + outputTotal;
    const totalWithBuffer = promptCount.tokensWithBuffer + outputTotalWithBuffer;

    return {
      input: {
        prompt: promptCount.tokens,
        promptWithBuffer: promptCount.tokensWithBuffer,
      },
      output: {
        thinking: thinkingCount.tokens,
        text: textCount.tokens,
        total: outputTotal,
        totalWithBuffer: outputTotalWithBuffer,
      },
      total,
      totalWithBuffer,
    };
  } catch (error) {
    console.error('[LLM Context Manager] Error calculating token counts:', error);
    return null;
  }
}
