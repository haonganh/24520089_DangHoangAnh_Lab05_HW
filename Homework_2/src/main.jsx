import React from 'react';
import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { ReelsFeed } from './components/ReelsFeed.jsx';
import { ChatPanel } from './components/ChatPanel.jsx';
import './styles/App.css';

function App() {
  const [state, setState] = useState({ loading: true, reels: [], error: '' });
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v2/reels', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Unable to load reels');
      return response.json();
    }).then(data => setState({ loading: false, reels: data.items, error: '' }))
      .catch(error => { if (!controller.signal.aborted) setState({ loading: false, reels: [], error: error.message }); });
    return () => controller.abort();
  }, []);
  return <main><h1>Evidence &amp; Chat Copilot</h1><p>Demo media and synthetic telemetry — not actual case evidence.</p><div className="columns"><section aria-labelledby="reels-heading"><h2 id="reels-heading">Evidence reels</h2>{state.loading ? <p role="status">Loading reels…</p> : state.error ? <p role="alert">{state.error}</p> : <ReelsFeed reels={state.reels} />}</section><ChatPanel /></div></main>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
