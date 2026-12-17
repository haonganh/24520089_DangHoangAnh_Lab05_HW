import { createReadTools } from './readTools.js';
import { createAppealTool } from './appealTool.js';

export function registerWebMcpTools({ documentObject = globalThis.document, navigatorObject = globalThis.navigator, stageDraft, requestUserConsent, fetcher = fetch }) {
  const modern = documentObject?.modelContext;
  const legacy = navigatorObject?.modelContext;
  const context = modern?.registerTool ? modern : legacy;
  if (!context?.registerTool) return { ready: Promise.resolve({ available: false, reason: 'WebMCP is unavailable in this browser.' }), cleanup() {} };
  const useModern = context === modern;
  if (!useModern && typeof context.unregisterTool !== 'function') return { ready: Promise.resolve({ available: false, reason: 'Legacy WebMCP cleanup is unavailable.' }), cleanup() {} };
  const controller = new AbortController();
  const registered = [];
  const appealTool = createAppealTool(stageDraft);
  if (useModern && typeof requestUserConsent === 'function') {
    const execute = appealTool.execute;
    appealTool.execute = (input, client = {}) => execute(input, {
      signal: client.signal,
      requestUserInteraction: typeof client.requestUserInteraction === 'function'
        ? client.requestUserInteraction.bind(client)
        : request => requestUserConsent(request, client.signal),
    });
  }
  const tools = [...createReadTools(fetcher), appealTool];
  function cleanup() {
    controller.abort();
    if (!useModern) while (registered.length) context.unregisterTool(registered.pop());
  }
  const ready = (async () => {
    try {
      for (const tool of tools) {
        if (controller.signal.aborted) return { available: false, reason: 'WebMCP registration canceled.' };
        if (useModern) await context.registerTool(tool, { signal: controller.signal });
        else await context.registerTool(tool);
        if (controller.signal.aborted) {
          if (!useModern) context.unregisterTool(tool.name);
          return { available: false, reason: 'WebMCP registration canceled.' };
        }
        registered.push(tool.name);
      }
      return { available: true, api: useModern ? 'document' : 'navigator' };
    } catch {
      cleanup();
      return { available: false, reason: 'WebMCP registration failed.' };
    }
  })();
  return { ready, cleanup };
}
