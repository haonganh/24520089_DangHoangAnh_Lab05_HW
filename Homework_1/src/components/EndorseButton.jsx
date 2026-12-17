import React, { useEffect, useRef, useState } from 'react';
import { initializeAnonymousIdentity, IdentityCoordinationUnavailableError } from './anonymousIdentity.js';

export function EndorseButton({ reelId, endorsements = 0 }) {
  const [count, setCount] = useState(endorsements);
  const [status, setStatus] = useState('idle');
  const pending = useRef(false);
  const didEndorse = useRef(false);
  const requestSeq = useRef(0);
  useEffect(() => {
    const controller = new AbortController();
    const sequence = ++requestSeq.current;
    fetch(`/api/v2/reels/${encodeURIComponent(reelId)}`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (data && sequence === requestSeq.current && !controller.signal.aborted && !pending.current && !didEndorse.current) setCount(data.endorsements); })
      .catch(() => {});
    return () => controller.abort();
  }, [reelId]);
  async function endorse() {
    if (pending.current || status === 'success' || status === 'duplicate') return;
    pending.current = true;
    requestSeq.current += 1;
    setStatus('pending');
    try {
      await initializeAnonymousIdentity();
      const response = await fetch(`/api/v2/reels/${encodeURIComponent(reelId)}/endorse`, { method: 'PATCH', credentials: 'same-origin' });
      if (response.status === 409) {
        try {
          const current = await fetch(`/api/v2/reels/${encodeURIComponent(reelId)}`, { credentials: 'same-origin' });
          if (!current.ok) throw new Error('Count unavailable');
          const reel = await current.json();
          setCount(Number.isFinite(reel.endorsements) ? reel.endorsements : null);
        } catch {
          setCount(null);
        }
        setStatus('duplicate');
        return;
      }
      if (!response.ok) throw new Error('Endorsement failed');
      const data = await response.json();
      didEndorse.current = true;
      setCount(data.endorsements);
      setStatus('success');
    } catch (error) {
      setStatus(error instanceof IdentityCoordinationUnavailableError ? 'unsupported' : 'error');
    } finally { pending.current = false; }
  }
  return <div className="endorsement"><button type="button" onClick={endorse} disabled={['pending', 'success', 'duplicate'].includes(status)} aria-pressed={status === 'success' || status === 'duplicate'}>{status === 'pending' ? 'Endorsing…' : 'Endorse'}</button> <span>{count === null ? 'Count unavailable' : `${count} endorsements`}</span><p role="status">{status === 'success' ? 'Endorsement recorded.' : status === 'duplicate' ? 'This browser has already endorsed this reel.' : status === 'unsupported' ? 'This browser cannot safely coordinate anonymous identity across tabs.' : status === 'error' ? 'Could not endorse. Please try again.' : ''}</p></div>;
}
