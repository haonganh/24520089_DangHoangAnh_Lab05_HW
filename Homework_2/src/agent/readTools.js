const reelSchema = {
  type: 'object',
  properties: { reelId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$', description: 'Reel identifier.' } },
  required: ['reelId'],
  additionalProperties: false,
};

function validateReelInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== 1 || !Object.hasOwn(input, 'reelId') || typeof input.reelId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(input.reelId)) throw new Error('Expected an object containing only a valid reelId.');
  return input.reelId.toLowerCase();
}

async function readJson(path, signal, fetcher) {
  const response = await fetcher(path, { method: 'GET', signal, credentials: 'same-origin' });
  if (!response.ok) throw new Error(`Read request failed (${response.status}).`);
  return response.json();
}

const result = value => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });

export function createReadTools(fetcher = fetch) {
  return [
    {
      name: 'queryEvidenceTelemetry', description: 'Read telemetry for one evidence reel, including whether it is demo data.', inputSchema: reelSchema,
      annotations: { readOnlyHint: true },
      async execute(input, context = {}) {
        const reelId = validateReelInput(input);
        return result(await readJson(`/api/v2/reels/${reelId}/telemetry`, context.signal, fetcher));
      },
    },
    {
      name: 'compareBanTimeline', description: 'Read the sourced case timeline and identify whether a verified video comparison exists.', inputSchema: reelSchema,
      annotations: { readOnlyHint: true },
      async execute(input, context = {}) {
        const reelId = validateReelInput(input);
        const [telemetry, timeline] = await Promise.all([
          readJson(`/api/v2/reels/${reelId}/telemetry`, context.signal, fetcher),
          readJson('/api/v2/timeline', context.signal, fetcher),
        ]);
        return result({ reelId, telemetry, timeline, comparison: 'Unavailable: no verified synchronized ban logs or handcam timestamps supplied.' });
      },
    },
  ];
}
