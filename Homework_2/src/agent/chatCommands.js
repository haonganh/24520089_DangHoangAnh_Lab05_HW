import { createReadTools } from './readTools.js';

// Only these exact commands are executable; all other text remains inert data.
export async function runChatCommand(text, { fetcher = fetch, signal } = {}) {
  const match = /^\/(telemetry|timeline)\s+([0-9a-fA-F]{24})$/i.exec(text.trim());
  if (!match) return 'Available commands: /telemetry <reelId> or /timeline <reelId>. Other messages are not interpreted as instructions.';
  const tools = createReadTools(fetcher);
  const tool = match[1].toLowerCase() === 'telemetry' ? tools[0] : tools[1];
  const result = await tool.execute({ reelId: match[2] }, { signal });
  return result.content[0].text;
}
