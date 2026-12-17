import React from 'react';
import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { ReelsFeed } from './components/ReelsFeed.jsx';
import { ChatPanel } from './components/ChatPanel.jsx';
import { registerWebMcpTools } from './agent/webmcpRegistry.js';
import { createConsentBroker } from './agent/consentBroker.js';
import { ConsentDialog } from './components/ConsentDialog.jsx';
import './styles/App.css';

function App() {
  const [state, setState] = useState({ loading: true, reels: [], error: '' });
  const [agentStatus, setAgentStatus] = useState('Checking WebMCP availability…');
  const [draft, setDraft] = useState(null);
  const [consentRequest, setConsentRequest] = useState(null);
  const consentBroker = useRef(null);
  useEffect(() => {
    const broker = createConsentBroker(setConsentRequest);
    consentBroker.current = broker;
    const registration = registerWebMcpTools({ stageDraft: value => setDraft(value), requestUserConsent: broker.request });
    let active = true;
    registration.ready.then(result => { if (active) setAgentStatus(result.available ? `WebMCP registered (${result.api} API). Drafting requires explicit approval.` : result.reason); });
    return () => { active = false; registration.cleanup(); broker.dispose(); consentBroker.current = null; };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v2/reels', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Unable to load reels');
      return response.json();
    }).then(data => setState({ loading: false, reels: data.items, error: '' }))
      .catch(error => { if (!controller.signal.aborted) setState({ loading: false, reels: [], error: error.message }); });
    return () => controller.abort();
  }, []);
  return <main><h1>Evidence &amp; Chat Copilot</h1><p>Demo media and synthetic telemetry — not actual case evidence.</p><p role="status">{agentStatus}</p><div className="columns"><section aria-labelledby="reels-heading"><h2 id="reels-heading">Evidence reels</h2>{state.loading ? <p role="status">Loading reels…</p> : state.error ? <p role="alert">{state.error}</p> : <ReelsFeed reels={state.reels} />}</section><div><ChatPanel />{draft && <section aria-labelledby="draft-heading"><h2 id="draft-heading">Staged local draft</h2><p>Reel: {draft.reelId}</p><p>{draft.summary}</p><p>Not submitted.</p></section>}</div></div>{consentRequest && <ConsentDialog request={consentRequest} onDecision={decision => consentBroker.current?.resolve(decision)} />}</main>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
