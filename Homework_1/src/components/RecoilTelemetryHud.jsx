import React, { useMemo } from 'react';
import { calcZoneDelta, fpsStatus } from './telemetry.js';

export function RecoilTelemetryHud({ telemetry, zone }) {
  const regionalVariance = useMemo(() => calcZoneDelta(telemetry?.verticalRecoilDeg, zone), [telemetry?.verticalRecoilDeg, zone]);
  if (!telemetry) return <aside className="telemetry-hud" aria-label="Recoil telemetry">Telemetry unavailable</aside>;
  const { fps, verticalRecoilDeg, syncOffsetMs } = telemetry;
  const value = (number, suffix) => Number.isFinite(number) ? `${number}${suffix}` : 'Unavailable';
  return <aside className="telemetry-hud" aria-label="Recoil telemetry">
    <strong>RECOIL TELEMETRY</strong>
    <p className="telemetry-status">Status: {fpsStatus(fps)}</p>
    <p>Regional delta (demo): {regionalVariance === null ? 'Unavailable' : `${regionalVariance}°`}</p>
    <dl><div><dt>FPS</dt><dd>{value(fps, '')}</dd></div><div><dt>Vertical recoil</dt><dd>{value(verticalRecoilDeg, '°')}</dd></div><div><dt>Sync offset</dt><dd>{value(syncOffsetMs, ' ms')}</dd></div></dl>
    <div className="telemetry-marquee" aria-hidden="true"><span>FRAME TELEMETRY • RECOIL ANALYSIS • </span></div>
  </aside>;
}
