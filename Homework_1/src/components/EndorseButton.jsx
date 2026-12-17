import React, { useEffect, useRef, useState } from 'react';

export function EndorseButton({ reelId, endorsements = 0 }) {
  const [count, setCount] = useState(endorsements);
  const [status, setStatus] = useState('idle');
  const pending = useRef(false);
  const didEndorse = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/v2/reels/${encodeURIComponent(reelId)}`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (data && !controller.signal.aborted && !pending.current && !didEndorse.current) setCount(data.endorsements); })
      .catch(() => {});
    return () => controller.abort();
  }, [reelId]);
  async function endorse() {
    if (pending.current || status === 'success' || status === 'duplicate') return;
    pending.current = true;
    setStatus('pending');
    try {
      const identity = await fetch('/api/v2/identity', { method: 'POST', credentials: 'same-origin' });
      if (!identity.ok) throw new Error('Identity failed');
      const response = await fetch(`/api/v2/reels/${encodeURIComponent(reelId)}/endorse`, { method: 'PATCH', credentials: 'same-origin' });
      if (response.status === 409) { setStatus('duplicate'); return; }
      if (!response.ok) throw new Error('Endorsement failed');
      const data = await response.json();
      didEndorse.current = true;
      setCount(data.endorsements);
      setStatus('success');
    } catch {
      setStatus('error');
    } finally { pending.current = false; }
  }
  return <div className="endorsement"><button type="button" onClick={endorse} disabled={['pending', 'success', 'duplicate'].includes(status)} aria-pressed={status === 'success' || status === 'duplicate'}>{status === 'pending' ? 'Endorsing…' : 'Endorse'}</button> <span>{count} endorsements</span><p role="status">{status === 'success' ? 'Endorsement recorded.' : status === 'duplicate' ? 'This browser has already endorsed this reel.' : status === 'error' ? 'Could not endorse. Please try again.' : ''}</p></div>;
}
