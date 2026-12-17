export function fpsStatus(fps) {
  if (!Number.isFinite(fps) || fps < 0) return 'UNAVAILABLE';
  if (fps >= 59.4) return 'NOMINAL';
  if (fps >= 55) return 'MARGINAL';
  return 'DESYNC';
}

// Coursework-only reference values, not measurements from PUBG servers.
export const DEMO_ZONE_BASELINES = Object.freeze({ ASIA: 14, EUROPE: 13.5, AMERICA: 14.5 });

export function calcZoneDelta(verticalRecoilDeg, zone) {
  const baseline = DEMO_ZONE_BASELINES[zone];
  return Number.isFinite(verticalRecoilDeg) && baseline !== undefined
    ? Number((verticalRecoilDeg - baseline).toFixed(2))
    : null;
}
