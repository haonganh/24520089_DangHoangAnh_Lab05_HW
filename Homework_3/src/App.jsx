import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  isFirebaseConfigured,
  logoutUser,
  signInWithGoogle,
  subscribeToAuthChanges,
} from '../lib/firebase.js';
import { useRealtimeRoom } from './hooks/useRealtimeRoom.js';
import { useWebMcpChatTools } from './hooks/useWebMcpChatTools.js';
import { chatReducer, initialChatState } from './state/chatReducer.js';

const ROOMS = [
  {
    id: 'community-appeal-hub',
    title: 'Community Appeal Hub',
    subtitle: '#JusticeForHimassTanVuu — Evidence Verification',
  },
  {
    id: 'hen-ho-nhung-khong-yeu',
    title: 'Hen Ho Nhung Khong Yeu',
    subtitle: 'Khiem & Huong Giang — Tactical Debate',
  },
];

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function parseJsonSafely(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `Backend API is unreachable or returned non-JSON (${response.status}). Make sure Express server is running.`
    );
  }
  return response.json();
}

export default function App() {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const [draftMessage, setDraftMessage] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const drawerToggleRef = useRef(null);
  const feedEndRef = useRef(null);

  const activeRoomMeta = ROOMS.find((room) => room.id === state.activeRoom) || ROOMS[0];
  const messages = state.messagesByRoom[state.activeRoom] || [];

  useEffect(() => {
    return subscribeToAuthChanges((firebaseUser) => {
      dispatch({ type: 'SET_USER', payload: firebaseUser });
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    dispatch({ type: 'SET_LOADING', payload: true });

    fetch(`${API_BASE}/api/rooms/${state.activeRoom}/messages`)
      .then(async (res) => {
        const data = await parseJsonSafely(res);
        if (!res.ok) {
          throw new Error(data?.error || `Failed to fetch messages (${res.status})`);
        }
        return data;
      })
      .then((data) => {
        if (!cancelled) {
          dispatch({
            type: 'SET_MESSAGES',
            payload: { roomId: state.activeRoom, messages: data.messages || [] },
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          dispatch({ type: 'SET_ERROR', payload: err.message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [state.activeRoom]);

  // Leak-free Pusher subscription ([roomId, dispatch] only)
  useRealtimeRoom(state.activeRoom, dispatch);

  const getAuthToken = useCallback(async () => {
    if (!state.user?.getIdToken) return null;
    return state.user.getIdToken();
  }, [state.user]);

  useWebMcpChatTools({ getAuthToken });

  useEffect(() => {
    if (!state.drawerOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        dispatch({ type: 'CLOSE_DRAWER' });
        drawerToggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.drawerOpen]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
  }, [messages.length]);

  async function handleSignIn() {
    try {
      dispatch({ type: 'SET_ERROR', payload: null });
      await signInWithGoogle();
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err.message });
    }
  }

  async function handleSignOut() {
    try {
      await logoutUser();
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err.message });
    }
  }

  async function handleSendMessage(event) {
    event.preventDefault();
    const content = draftMessage.trim();
    if (!content) return;

    setSubmitting(true);
    dispatch({ type: 'SET_ERROR', payload: null });

    try {
      const token = await getAuthToken();
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE}/api/rooms/${state.activeRoom}/messages`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messageContent: content,
          evidenceRef: state.activeRoom === 'community-appeal-hub' ? evidenceRef.trim() : '',
          authorTag:
            state.activeRoom === 'community-appeal-hub' ? 'Verification' : 'Tactical Debate',
        }),
      });

      const data = await parseJsonSafely(response);
      if (!response.ok) {
        throw new Error(data?.error || `Request rejected (${response.status})`);
      }

      if (data?.message) {
        dispatch({ type: 'APPEND_MESSAGE', payload: data.message });
      }
      setDraftMessage('');
      setEvidenceRef('');
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="chat-workspace-container">
      <a className="skip-link" href="#main-chat">
        Skip to chat workspace
      </a>

      <header className="workspace-header">
        <div className="header-brand">
          <button
            ref={drawerToggleRef}
            type="button"
            className="drawer-toggle"
            aria-expanded={state.drawerOpen}
            aria-controls="room-drawer"
            onClick={() => dispatch({ type: 'TOGGLE_DRAWER' })}
          >
            Rooms
          </button>
          <div>
            <h1 className="header-title">S3T Multi-Room Real-Time Chat</h1>
            <p className="header-subtitle">WCAG 2.2 AA • Firebase v10+ • Scoped Change Streams</p>
          </div>
        </div>

        <div className="auth-controls">
          {state.user ? (
            <>
              <span className="user-pill">
                Signed in as {state.user.displayName || state.user.email}
              </span>
              <button type="button" className="auth-btn" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <button
              type="button"
              className="auth-btn"
              onClick={handleSignIn}
              disabled={!isFirebaseConfigured}
              title={
                isFirebaseConfigured
                  ? 'Sign in with Google'
                  : 'Configure VITE_FIREBASE_* in .env to enable Google OAuth'
              }
            >
              Sign in with Google
            </button>
          )}
        </div>
      </header>

      <div className="chat-grid">
        <aside
          id="room-drawer"
          className="chat-drawer"
          aria-expanded={state.drawerOpen}
          aria-label="Room navigation"
        >
          <h2 className="drawer-heading">Active Rooms</h2>
          <nav aria-label="Chat rooms">
            <ul className="room-list">
              {ROOMS.map((room) => (
                <li key={room.id}>
                  <button
                    type="button"
                    className="room-tab-btn"
                    aria-current={state.activeRoom === room.id ? 'page' : undefined}
                    onClick={() => dispatch({ type: 'SET_ROOM', payload: room.id })}
                  >
                    <span className="room-tab-title">{room.title}</span>
                    <span className="room-tab-subtitle">{room.subtitle}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main id="main-chat" className="chat-main">
          <div className="room-banner">
            <h2>{activeRoomMeta.title}</h2>
            <p>{activeRoomMeta.subtitle}</p>
          </div>

          {state.error && (
            <div role="alert" className="status-alert">
              {state.error}
            </div>
          )}

          <div
            className="messages-feed"
            role="log"
            aria-live="polite"
            aria-label={`${activeRoomMeta.title} messages`}
          >
            {state.loading && messages.length === 0 ? (
              <p className="header-subtitle">Loading room history...</p>
            ) : messages.length === 0 ? (
              <p className="header-subtitle">No messages yet in this room.</p>
            ) : (
              messages.map((msg) => (
                <article key={msg._id || msg.id} className="chat-bubble">
                  <div className="bubble-meta">
                    <span className="bubble-author">{msg.authorName || 'Member'}</span>
                    {msg.authorTag && <span className="bubble-badge">{msg.authorTag}</span>}
                    {msg.verified && <span className="bubble-verified">Verified Evidence</span>}
                    {msg.evidenceRef && <span>Ref: {msg.evidenceRef}</span>}
                  </div>
                  <p className="bubble-body">{msg.messageContent}</p>
                </article>
              ))
            )}
            <div ref={feedEndRef} />
          </div>

          <form className="composer-form" onSubmit={handleSendMessage}>
            <div className="composer-row">
              <div className="field-group">
                <label className="field-label" htmlFor="chat-message-input">
                  Message to {activeRoomMeta.title}
                </label>
                <input
                  id="chat-message-input"
                  type="text"
                  className="text-input"
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  placeholder="Write a verified message..."
                  maxLength={2000}
                  required
                />
              </div>

              {state.activeRoom === 'community-appeal-hub' && (
                <div className="field-group">
                  <label className="field-label" htmlFor="evidence-ref-input">
                    Evidence Reference (optional)
                  </label>
                  <input
                    id="evidence-ref-input"
                    type="text"
                    className="text-input"
                    value={evidenceRef}
                    onChange={(e) => setEvidenceRef(e.target.value)}
                    placeholder="e.g., VOD-14:22"
                  />
                </div>
              )}

              <button
                type="submit"
                className="chat-send-btn"
                disabled={submitting || !draftMessage.trim()}
              >
                {submitting ? 'Sending...' : 'Send'}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
