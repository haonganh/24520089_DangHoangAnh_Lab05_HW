import React, { useEffect, useRef, useState } from 'react';

export function ReelCard({ reel, rootRef }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const userPausedRef = useRef(false);
  const eligibleRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container || typeof IntersectionObserver === 'undefined') return undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotion = event => { if (event.matches) { eligibleRef.current = false; video.pause(); } };
    motion.addEventListener?.('change', handleMotion);
    const observer = new IntersectionObserver(([entry]) => {
      eligibleRef.current = entry.isIntersecting && entry.intersectionRatio >= 0.75 && !motion.matches;
      if (eligibleRef.current && !userPausedRef.current) {
        video.play().catch(() => {});
      } else if (!eligibleRef.current) video.pause();
    }, { root: rootRef.current, threshold: 0.75 });
    observer.observe(container);
    return () => { observer.disconnect(); motion.removeEventListener?.('change', handleMotion); eligibleRef.current = false; video.pause(); };
  }, [rootRef]);

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) { userPausedRef.current = false; try { await video.play(); } catch { /* Native controls remain available. */ } }
    else { userPausedRef.current = true; video.pause(); }
  }

  return <article className="reel-card" ref={containerRef}>
    <div className="reel-video"><video ref={videoRef} src={reel.videoUrl} controls muted loop playsInline preload="none" aria-label={reel.title} onPlay={() => setPlaying(true)} onPause={() => { if (eligibleRef.current) userPausedRef.current = true; setPlaying(false); }} />
      <aside className="reel-hud" aria-label="Demo telemetry"><strong>DEMO TELEMETRY</strong><p>FPS {reel.telemetry.fps} · recoil {reel.telemetry.verticalRecoilDeg}° · sync {reel.telemetry.syncOffsetMs} ms</p><div className="ticker" aria-hidden="true"><span className="ticker-track">DEMO TELEMETRY · DEMO TELEMETRY · </span></div></aside>
    </div>
    <div className="reel-caption"><div><span>{reel.stage}</span><h3>{reel.title}</h3><p>{reel.description}</p></div><button type="button" aria-pressed={playing} onClick={togglePlayback}>{playing ? 'Pause reel' : 'Play reel'}</button></div>
  </article>;
}
