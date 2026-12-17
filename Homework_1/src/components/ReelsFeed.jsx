import React, { useEffect, useRef } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { RecoilTelemetryHud } from './RecoilTelemetryHud.jsx';

export function ReelsFeed() {
  const { evidenceList, loading, error } = useAppState();
  const dispatch = useAppDispatch();
  const feedRef = useRef(null);

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed || typeof IntersectionObserver === 'undefined') return undefined;
    const videos = Array.from(feed.querySelectorAll('video'));
    const visibility = new Map();
    let active = null;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) visibility.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
      const next = videos.reduce((best, video) => (visibility.get(video) || 0) > (visibility.get(best) || 0) ? video : best, null);
      if (next === active) return;
      if (active) active.pause();
      active = next;
      dispatch({ type: 'SET_ACTIVE_REEL', id: next?.dataset.reelId ?? null });
      if (next) next.play().catch(() => {});
    }, { root: feed, threshold: [0, 0.5, 0.75, 1] });
    videos.forEach(video => observer.observe(video));
    return () => {
      observer.disconnect();
      videos.forEach(video => video.pause());
      dispatch({ type: 'SET_ACTIVE_REEL', id: null });
    };
  }, [evidenceList, loading, error, dispatch]);
  if (loading) return <p role="status">Loading evidence…</p>;
  if (error) return <p role="alert">Could not load evidence: {error}</p>;
  if (!evidenceList.length) return <div className="empty"><span className="eyebrow">EVIDENCE ARCHIVE</span><h2>No clips yet</h2><p>Verified evidence clips will appear here when available.</p></div>;

  return (
    <div className="reels-feed" role="region" aria-label="Evidence reels" tabIndex={0} ref={feedRef}>
      {evidenceList.map(item => (
        <article className="reel" key={item._id}>
          {item.videoUrl && <video data-reel-id={item._id} src={item.videoUrl} controls playsInline loop muted preload="metadata" aria-label={item.title || 'Evidence video'} />}
          <RecoilTelemetryHud telemetry={item.telemetry} />
          <div className="reel-info"><span className="eyebrow">{item.stage}</span><h2>{item.title}</h2><p>{item.description}</p></div>
        </article>
      ))}
    </div>
  );
}
