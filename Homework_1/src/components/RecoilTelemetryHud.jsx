import React from 'react';

export function RecoilTelemetryHud({ telemetry }) {
  if (!telemetry) return <aside className="telemetry-hud" aria-label="Recoil telemetry">Telemetry unavailable</aside>;
  const { fps, verticalRecoilDeg, syncOffsetMs } = telemetry;
  const value = (number, suffix) => Number.isFinite(number) ? `${number}${suffix}` : 'Unavailable';
  return <aside className="telemetry-hud" aria-label="Recoil telemetry">
    <strong>RECOIL TELEMETRY</strong>
    <dl><div><dt>FPS</dt><dd>{value(fps, '')}</dd></div><div><dt>Vertical recoil</dt><dd>{value(verticalRecoilDeg, '°')}</dd></div><div><dt>Sync offset</dt><dd>{value(syncOffsetMs, ' ms')}</dd></div></dl>
    <div className="telemetry-marquee" aria-hidden="true"><span>FRAME TELEMETRY • RECOIL ANALYSIS • </span></div>
  </aside>;
}
