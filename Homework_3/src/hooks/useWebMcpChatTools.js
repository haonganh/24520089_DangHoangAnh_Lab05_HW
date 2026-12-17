import { useEffect } from 'react';

/**
 * Registers the browser-native WebMCP chat tool with a mandatory
 * human-in-the-loop consent gate and unregisters cleanly on unmount.
 */
export function useWebMcpChatTools({ api, getAuthToken } = {}) {
  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.modelContext?.registerTool ||
      !navigator.modelContext?.unregisterTool
    ) {
      return undefined;
    }

    navigator.modelContext.registerTool({
      name: 'sendSupportMessage',
      description: 'Post verified telemetry appeal message',
      parameters: {
        roomId: 'string',
        messageContent: 'string',
        authorTag: 'string',
      },
      execute: async (params, client) => {
        // Safety & Auth Guard: Mandatory Human-in-the-Loop Consent
        await client.requestUserInteraction({
          reason: 'Confirm posting message to public room',
        });

        const token = getAuthToken ? await getAuthToken() : null;
        if (api?.post) {
          return api.post('/chat', params, token);
        }

        const headers = { 'Content-Type': 'application/json' };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers,
          body: JSON.stringify(params),
        });
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        return response.json();
      },
    });

    // Lifecycle Cleanup: unregisterTool on unmount
    return () => {
      navigator.modelContext.unregisterTool('sendSupportMessage');
    };
  }, [api, getAuthToken]);
}
