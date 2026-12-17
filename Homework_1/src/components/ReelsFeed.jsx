import React, { useEffect, useMemo, useRef } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { RecoilTelemetryHud } from './RecoilTelemetryHud.jsx';
import { filterEvidence } from './evidence.js';
import { EndorseButton } from './EndorseButton.jsx';

export function ReelsFeed() {
  const { evidenceList, loading, error, filterTag, filterStage } = useAppState();
  const dispatch = useAppDispatch();
  const feedRef = useRef(null);
  const filtered = useMemo(() => filterEvidence(evidenceList, filterTag, filterStage), [evidenceList, filterTag, filterStage]);
  const stages = useMemo(() => [...new Set(evidenceList.map(item => item.stage).filter(Boolean))], [evidenceList]);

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
  }, [filtered, loading, error, dispatch]);
  if (loading) return <>
    <p className="demo-notice">Demo media and synthetic telemetry — not actual case evidence.</p>
    <div className="filters" aria-hidden="true"><span className="filter-placeholder" /></div>
    <div className="feed-placeholder" role="status">Loading evidence…</div>
  </>;
  if (error) return <p role="alert">Could not load evidence: {error}</p>;
  return (
    <>
    <p className="demo-notice">Demo media and synthetic telemetry — not actual case evidence.</p>
    <div className="filters" aria-label="Evidence filters">
      <label>Player <select value={filterTag} onChange={event => dispatch({ type: 'SET_FILTER_TAG', tag: event.target.value })}><option value="">All players</option><option>Himass</option><option>TanVuu</option></select></label>
      <label>Stage <select value={filterStage} onChange={event => dispatch({ type: 'SET_FILTER_STAGE', stage: event.target.value })}><option value="">All stages</option>{stages.map(stage => <option key={stage}>{stage}</option>)}</select></label>
    </div>
    {!filtered.length ? <div className="empty"><span className="eyebrow">EVIDENCE ARCHIVE</span><h2>No clips found</h2><p>Verified evidence clips will appear here when available.</p></div> :
    <div className="reels-feed" role="region" aria-label="Evidence reels" tabIndex={0} ref={feedRef}>
      {filtered.map(item => (
        <article className="reel" key={item._id}>
          <div className="reel-media">{item.videoUrl && <video data-reel-id={item._id} src={item.videoUrl} controls playsInline loop muted preload="none" aria-label={item.title || 'Evidence video'} />}
          <RecoilTelemetryHud telemetry={item.telemetry} zone={item.zone} />
          </div>
          <div className="reel-details"><div className="reel-info"><span className="eyebrow">{item.stage}</span><h2>{item.title}</h2><p>{item.description}</p></div><EndorseButton reelId={item._id} endorsements={item.endorsements} /></div>
        </article>
      ))}
    </div>
    }
    </>
  );
}
