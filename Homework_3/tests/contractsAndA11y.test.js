import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chatReducer, initialChatState } from '../src/state/chatReducer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('useRealtimeRoom enforces [roomId, dispatch] deps and full Pusher teardown', async () => {
  const source = await fs.readFile(path.join(rootDir, 'src/hooks/useRealtimeRoom.js'), 'utf8');
  const codeWithoutComments = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  assert.match(codeWithoutComments, /\},\s*\[roomId,\s*dispatch\]\);/);
  assert.doesNotMatch(codeWithoutComments, /\[.*messages.*\]/);
  assert.match(source, /channel\.unbind_all\(\)/);
  assert.match(source, /pusher\.unsubscribe\(`room-\$\{roomId\}`\)/);
  assert.match(source, /pusher\.disconnect\(\)/);
});

test('lib/firebase.js uses Firebase v10+ modular imports with zero v8 namespaces', async () => {
  const source = await fs.readFile(path.join(rootDir, 'lib/firebase.js'), 'utf8');
  assert.match(source, /from 'firebase\/app'/);
  assert.match(source, /from 'firebase\/auth'/);
  assert.doesNotMatch(source, /firebase\.initializeApp/);
  assert.doesNotMatch(source, /firebase\.auth\(\)/);
});

test('useWebMcpChatTools enforces requestUserInteraction consent gate and cleanup', async () => {
  const source = await fs.readFile(path.join(rootDir, 'src/hooks/useWebMcpChatTools.js'), 'utf8');
  assert.match(source, /registerTool\(/);
  assert.match(source, /name:\s*'sendSupportMessage'/);
  assert.match(source, /client\.requestUserInteraction\(/);
  assert.match(source, /unregisterTool\('sendSupportMessage'\)/);
});

test('ChatWorkspace.css satisfies @container 600px drawer and WCAG 2.2 AA contracts', async () => {
  const css = await fs.readFile(path.join(rootDir, 'src/styles/ChatWorkspace.css'), 'utf8');
  assert.match(css, /container-type:\s*inline-size;/);
  assert.match(css, /container-name:\s*chatWorkspace;/);
  assert.match(css, /@container\s+chatWorkspace\s*\(max-width:\s*600px\)/);
  assert.match(css, /\.chat-drawer\[aria-expanded=['"]true['"]\]/);
  assert.match(css, /min-height:\s*44px;/);
  assert.match(css, /min-width:\s*44px;/);
  assert.match(css, /background:\s*#161f30;/i);
  assert.match(css, /color:\s*#f8fafc;/i);
});

test('chatReducer handles room switching, drawer toggle, and deduplicated message appends', () => {
  let state = chatReducer(initialChatState, {
    type: 'APPEND_MESSAGE',
    payload: { _id: '1', roomId: 'community-appeal-hub', messageContent: 'First' },
  });
  state = chatReducer(state, {
    type: 'APPEND_MESSAGE',
    payload: { _id: '1', roomId: 'community-appeal-hub', messageContent: 'First Updated' },
  });
  assert.equal(state.messagesByRoom['community-appeal-hub'].length, 1);
  assert.equal(state.messagesByRoom['community-appeal-hub'][0].messageContent, 'First Updated');

  state = chatReducer(state, { type: 'TOGGLE_DRAWER' });
  assert.equal(state.drawerOpen, true);

  state = chatReducer(state, { type: 'SET_ROOM', payload: 'hen-ho-nhung-khong-yeu' });
  assert.equal(state.activeRoom, 'hen-ho-nhung-khong-yeu');
  assert.equal(state.drawerOpen, false);
});
