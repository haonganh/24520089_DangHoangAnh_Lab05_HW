import React, { useEffect, useRef, useState } from 'react';
import { runChatCommand } from '../agent/chatCommands.js';

export function ChatPanel() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  const activeRequest = useRef(null);
  useEffect(() => () => activeRequest.current?.abort(), []);
  async function addMessage(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text || activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setPending(true);
    setMessages(previous => [...previous, { id: crypto.randomUUID(), role: 'You', text }].slice(-30));
    setInput('');
    try {
      const reply = await runChatCommand(text, { signal: controller.signal });
      if (!controller.signal.aborted) setMessages(previous => [...previous, { id: crypto.randomUUID(), role: 'Copilot', text: reply }].slice(-30));
    } catch {
      if (!controller.signal.aborted) setMessages(previous => [...previous, { id: crypto.randomUUID(), role: 'Copilot', text: 'Unable to load data. Please retry.' }].slice(-30));
    } finally {
      if (!controller.signal.aborted) { activeRequest.current = null; setPending(false); }
    }
  }
  return <section className="chat-panel" aria-labelledby="chat-heading">
    <h2 id="chat-heading">Evidence chat</h2>
    <p>Rule-based local chat, not an AI model. Use <code>/telemetry &lt;reelId&gt;</code> or <code>/timeline &lt;reelId&gt;</code>. All other messages are treated as text.</p>
    <div className="messages" role="log" aria-label="Evidence chat" aria-live="polite">{messages.length ? messages.map(message => <p key={message.id}><strong>{message.role}: </strong>{message.text}</p>) : <p>No messages yet.</p>}</div>
    <form onSubmit={addMessage}><label htmlFor="chat-input">Message</label><textarea id="chat-input" maxLength={1000} value={input} onChange={event => setInput(event.target.value)} /><button type="submit" disabled={!input.trim() || pending}>{pending ? 'Loading…' : 'Send'}</button></form>
  </section>;
}
