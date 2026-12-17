import React from 'react';
import { useAppState } from '../context/AppProvider.jsx';

export function ReelsFeed() {
  const { evidenceList, loading, error } = useAppState();
  if (loading) return <p role="status">Loading evidence…</p>;
  if (error) return <p role="alert">Could not load evidence: {error}</p>;
  if (!evidenceList.length) return <div className="empty"><span className="eyebrow">EVIDENCE ARCHIVE</span><h2>No clips yet</h2><p>Verified evidence clips will appear here when available.</p></div>;

  return (
    <div className="reels-feed" aria-label="Evidence reels">
      {evidenceList.map(item => (
        <article className="reel" key={item._id}>
          {item.videoUrl && <video src={item.videoUrl} playsInline loop muted preload="metadata" aria-label={item.title} />}
          <div className="reel-info"><span className="eyebrow">{item.stage}</span><h2>{item.title}</h2><p>{item.description}</p></div>
        </article>
      ))}
    </div>
  );
}
