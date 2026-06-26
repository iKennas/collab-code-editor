import { useEffect, useRef, useState, useCallback } from 'react';
import * as Y from 'yjs';
import { bindTextarea, createCollabDoc, stubCompletion } from './collab';

const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://localhost:4100/ws';

interface User {
  id: string;
  color: string;
}

interface RemoteCursor {
  user: User;
  cursor: { line: number; ch: number };
}

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const room = params.get('room') ?? 'playground';
  const name = params.get('name') ?? `user-${Math.random().toString(36).slice(2, 6)}`;

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const docRef = useRef<Y.Doc>(createCollabDoc());
  const [users, setUsers] = useState<User[]>([]);
  const [cursors, setCursors] = useState<RemoteCursor[]>([]);
  const [status, setStatus] = useState<'connecting' | 'open' | 'closed'>('connecting');
  const [completion, setCompletion] = useState<string | null>(null);

  const reportCursor = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const line = before.split('\n').length - 1;
    const ch = before.length - before.lastIndexOf('\n') - 1;
    return { line, ch };
  }, []);

  useEffect(() => {
    const doc = docRef.current;
    const el = textareaRef.current;
    if (!el) return;

    const unbind = bindTextarea(doc, el);
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      setStatus('open');
      ws.send(JSON.stringify({ type: 'join', room, name }));
    };
    ws.onclose = () => setStatus('closed');

    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'sync' && Array.isArray(msg.update)) {
        Y.applyUpdate(doc, new Uint8Array(msg.update));
      }
      if (msg.type === 'yjs-update' && Array.isArray(msg.update)) {
        Y.applyUpdate(doc, new Uint8Array(msg.update));
      }
      if (msg.type === 'presence') setUsers(msg.users ?? []);
      if (msg.type === 'cursor') {
        setCursors((prev) => {
          const rest = prev.filter((c) => c.user.id !== msg.user.id);
          return [...rest, { user: msg.user, cursor: msg.cursor }];
        });
      }
    };

    const onYjs = (update: Uint8Array) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'yjs-update', update: Array.from(update) }));
      }
    };
    doc.on('update', onYjs);

    const onSelect = () => {
      const cursor = reportCursor();
      if (cursor && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'cursor', cursor }));
      }
    };
    el.addEventListener('keyup', onSelect);
    el.addEventListener('click', onSelect);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === ' ') {
        e.preventDefault();
        setCompletion(stubCompletion(el.value));
      }
    };
    el.addEventListener('keydown', onKeyDown);

    return () => {
      unbind();
      doc.off('update', onYjs);
      el.removeEventListener('keyup', onSelect);
      el.removeEventListener('click', onSelect);
      el.removeEventListener('keydown', onKeyDown);
      ws.close();
    };
  }, [room, name, reportCursor]);

  const applyCompletion = () => {
    const el = textareaRef.current;
    if (!el || !completion) return;
    const start = el.selectionStart;
    el.setRangeText(completion, start, start, 'end');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    setCompletion(null);
  };

  return (
    <div className="app">
      <header>
        <h1>Collab Code Editor</h1>
        <span className={`status ${status}`}>{status}</span>
        <span className="room">room: {room}</span>
      </header>
      <div className="presence">
        {users.map((u) => (
          <span key={u.id} style={{ color: u.color }}>
            {u.id}
          </span>
        ))}
      </div>
      <textarea ref={textareaRef} spellCheck={false} placeholder="// shared buffer — open two tabs" />
      {cursors.length > 0 && (
        <p className="cursors">
          Cursors: {cursors.map((c) => `${c.user.id}@${c.cursor.line}:${c.cursor.ch}`).join(', ')}
        </p>
      )}
      {completion && (
        <div className="completion">
          <code>{completion}</code>
          <button type="button" onClick={applyCompletion}>
            Insert (Ctrl+Space stub)
          </button>
          <button type="button" onClick={() => setCompletion(null)}>
            Dismiss
          </button>
        </div>
      )}
      <p className="hint">Ctrl+Space triggers LLM completion stub.</p>
    </div>
  );
}
