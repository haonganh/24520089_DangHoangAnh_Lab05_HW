import React, { useState } from 'react';

export function ChatPanel() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  function addMessage(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    setMessages(previous => [...previous, { id: crypto.randomUUID(), text }].slice(-30));
    setInput('');
  }
  return <section className="chat-panel" aria-labelledby="chat-heading">
    <h2 id="chat-heading">Case notes</h2>
    <p>Local notes only. Messages are untrusted text and are not sent to an AI service.</p>
    <div className="messages" role="log" aria-label="Case notes" aria-live="polite">{messages.length ? messages.map(message => <p key={message.id}>{message.text}</p>) : <p>No notes yet.</p>}</div>
    <form onSubmit={addMessage}><label htmlFor="chat-input">Add a note</label><textarea id="chat-input" maxLength={1000} value={input} onChange={event => setInput(event.target.value)} /><button type="submit" disabled={!input.trim()}>Add note</button></form>
  </section>;
}
