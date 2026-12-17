import React, { useRef } from 'react';
import { ReelCard } from './ReelCard.jsx';
import '../styles/Reels.css';

export function ReelsFeed({ reels }) {
  const rootRef = useRef(null);
  if (!reels.length) return <p>No demo reels are available.</p>;
  return <div className="reels-feed" ref={rootRef} role="region" aria-label="Evidence reels" tabIndex={0}>{reels.map(reel => <ReelCard key={reel._id} reel={reel} rootRef={rootRef} />)}</div>;
}
