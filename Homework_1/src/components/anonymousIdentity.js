export class IdentityCoordinationUnavailableError extends Error {
  constructor() {
    super('This browser cannot safely coordinate anonymous identity across tabs.');
    this.name = 'IdentityCoordinationUnavailableError';
  }
}

export async function initializeAnonymousIdentity(locks = globalThis.navigator?.locks, fetcher = fetch) {
  if (!locks?.request) throw new IdentityCoordinationUnavailableError();
  await locks.request('telemetry-voter-identity', async () => {
    const response = await fetcher('/api/v2/identity', { method: 'POST', credentials: 'same-origin' });
    if (!response.ok) throw new Error('Identity initialization failed');
  });
}
