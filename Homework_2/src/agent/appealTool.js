const schema = {
  type: 'object', additionalProperties: false, required: ['reelId', 'verifiedData'],
  properties: {
    reelId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$', description: 'Reel identifier.' },
    verifiedData: { type: 'object', additionalProperties: false, required: ['summary'], properties: {
      summary: { type: 'string', minLength: 1, maxLength: 1000, description: 'Untrusted evidence summary to include as text; not automatically verified.' },
    } },
  },
};

function validate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== 2 || !Object.keys(input).every(key => ['reelId', 'verifiedData'].includes(key)) || typeof input.reelId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(input.reelId)) throw new Error('Invalid appeal input.');
  const data = input.verifiedData;
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length !== 1 || !Object.hasOwn(data, 'summary') || typeof data.summary !== 'string' || !data.summary.trim() || data.summary.length > 1000) throw new Error('Invalid evidence summary.');
  return { reelId: input.reelId.toLowerCase(), summary: data.summary.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim() };
}

export function createAppealTool(stageDraft) {
  return {
    name: 'draftCommunityAppeal', description: 'Stage a community appeal draft after explicit user approval; never submits it.', inputSchema: schema,
    annotations: { readOnlyHint: false },
    async execute(input, client) {
      const draft = validate(input);
      if (!draft.summary) throw new Error('Invalid evidence summary.');
      if (client?.signal?.aborted) throw new Error('Canceled.');
      if (typeof client?.requestUserInteraction !== 'function') throw new Error('Consent interaction is unavailable; no draft was staged.');
      const approved = await client.requestUserInteraction({ reason: `Stage a local appeal draft for reel ${draft.reelId}. Untrusted summary: ${draft.summary}` });
      if (approved !== true || client?.signal?.aborted) throw new Error('Consent denied or canceled; no draft was staged.');
      await stageDraft(draft);
      return { content: [{ type: 'text', text: 'Draft staged locally. It has not been submitted.' }] };
    },
  };
}
