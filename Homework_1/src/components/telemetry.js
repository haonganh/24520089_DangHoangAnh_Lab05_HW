export function fpsStatus(fps) {
  if (!Number.isFinite(fps) || fps < 0) return 'UNAVAILABLE';
  if (fps >= 59.4) return 'NOMINAL';
  if (fps >= 55) return 'MARGINAL';
  return 'DESYNC';
}
