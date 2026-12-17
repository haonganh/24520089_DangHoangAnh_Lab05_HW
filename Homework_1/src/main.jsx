import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppProvider.jsx';

function App() {
  return <main><h1>Telemetry Reels</h1></main>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><AppProvider><App /></AppProvider></React.StrictMode>);
