import { useEffect, useState } from 'react';

import type { StoredCall } from '@/lib/types';

function App() {
  const [latestCall, setLatestCall] = useState<StoredCall | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load latest intercepted call from storage
    chrome.storage.local.get('interceptedCalls').then(result => {
      const calls = result.interceptedCalls || [];
      if (calls.length > 0) {
        // Get most recent call
        setLatestCall(calls[calls.length - 1]);
      }
      setLoading(false);
    });

    // Listen for storage changes
    const handleStorageChange = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes.interceptedCalls) {
        const calls = changes.interceptedCalls.newValue || [];
        if (calls.length > 0) {
          setLatestCall(calls[calls.length - 1]);
        }
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  if (loading) {
    return (
      <div className="p-4 w-80">
        <div className="card">
          <h1 className="text-xl font-bold mb-4">LLM Context Manager</h1>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!latestCall || !latestCall.tokenCounts) {
    return (
      <div className="p-4 w-80">
        <div className="card">
          <h1 className="text-xl font-bold mb-4">LLM Context Manager</h1>
          <p className="text-gray-600">No conversations tracked yet.</p>
          <p className="text-sm text-gray-500 mt-2">
            Start a conversation on claude.ai to see token counts.
          </p>
        </div>
      </div>
    );
  }

  const { tokenCounts } = latestCall;

  return (
    <div className="p-4 w-80">
      <div className="card">
        <h1 className="text-xl font-bold mb-4">Token Breakdown</h1>

        {/* Input Tokens */}
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-2">Input</h2>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Prompt:</span>
            <span className="font-mono">{tokenCounts.input.prompt}</span>
          </div>
        </div>

        {/* Output Tokens */}
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-2">Output</h2>
          {tokenCounts.output.thinking > 0 && (
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">Thinking:</span>
              <span className="font-mono">{tokenCounts.output.thinking}</span>
            </div>
          )}
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-600">Response:</span>
            <span className="font-mono">{tokenCounts.output.text}</span>
          </div>
          <div className="flex justify-between text-sm font-semibold border-t pt-1">
            <span className="text-gray-700">Total Output:</span>
            <span className="font-mono">{tokenCounts.output.total}</span>
          </div>
        </div>

        {/* Total */}
        <div className="border-t pt-3">
          <div className="flex justify-between text-base font-bold mb-1">
            <span>Total Tokens:</span>
            <span className="font-mono">{tokenCounts.total}</span>
          </div>
          <div className="flex justify-between text-sm text-gray-600">
            <span>With Buffer (15%):</span>
            <span className="font-mono">{tokenCounts.totalWithBuffer}</span>
          </div>
        </div>

        {/* Timestamp */}
        <div className="mt-4 text-xs text-gray-500 text-center">
          Last updated: {new Date(latestCall.timestamp).toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
}

export default App;
