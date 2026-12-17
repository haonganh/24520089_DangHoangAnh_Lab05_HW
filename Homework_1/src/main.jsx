import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppProvider.jsx';
import { ReelsFeed } from './components/ReelsFeed.jsx';
import { EvidenceGrid } from './components/EvidenceGrid.jsx';
import { CaseTimeline } from './components/CaseTimeline.jsx';
import './styles.css';

function App() {
  return <><header className="site-header"><div><span className="brand">S3T / EVIDENCE ARCHIVE</span><h1>Telemetry Reels</h1></div><span className="header-label">#JusticeForHimassTanVuu</span></header><main><ReelsFeed /><EvidenceGrid /><CaseTimeline /></main></>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><AppProvider><App /></AppProvider></React.StrictMode>);
