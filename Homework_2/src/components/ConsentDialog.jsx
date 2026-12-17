import React, { useEffect, useRef } from 'react';

export function ConsentDialog({ request, onDecision }) {
  const dialog = useRef(null);
  const reject = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
    reject.current.focus();
    return () => { if (dialog.current?.open) dialog.current.close(); };
  }, []);
  return <dialog ref={dialog} aria-labelledby="consent-title" aria-describedby="consent-description" onCancel={event => { event.preventDefault(); onDecision(false); }}>
    <h2 id="consent-title">Approve local draft?</h2>
    <p id="consent-description">A browser agent asks to stage the following draft. The text is untrusted; nothing will be sent or submitted.</p>
    <pre className="consent-reason">{request.reason}</pre>
    <div className="consent-actions"><button ref={reject} type="button" onClick={() => onDecision(false)}>Decline</button><button type="button" onClick={() => onDecision(true)}>Approve draft</button></div>
  </dialog>;
}
