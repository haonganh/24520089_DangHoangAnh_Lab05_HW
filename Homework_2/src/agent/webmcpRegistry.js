import { createReadTools } from './readTools.js';
import { createAppealTool } from './appealTool.js';

export function registerWebMcpTools({ documentObject = globalThis.document, navigatorObject = globalThis.navigator, stageDraft, requestUserConsent, fetcher = fetch }) {
  const modern = documentObject?.modelContext;
  const legacy = navigatorObject?.modelContext;
  const context = modern?.registerTool ? modern : legacy;
  if (!context?.registerTool) return { available: false, reason: 'WebMCP is unavailable in this browser.', cleanup() {} };
  const useModern = context === modern;
  if (!useModern && typeof context.unregisterTool !== 'function') return { available: false, reason: 'Legacy WebMCP cleanup is unavailable.', cleanup() {} };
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
  try {
    for (const tool of tools) {
      if (useModern) context.registerTool(tool, { signal: controller.signal });
      else context.registerTool(tool);
      registered.push(tool.name);
    }
  } catch (error) {
    cleanup();
    return { available: false, reason: 'WebMCP registration failed.', cleanup() {} };
  }
  return { available: true, api: useModern ? 'document' : 'navigator', cleanup };
}
