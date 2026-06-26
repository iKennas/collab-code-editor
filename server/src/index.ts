import http from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import * as Y from 'yjs';
import { applyUpdate, encodeFullState, getText, pickColor } from './yjs-utils.js';

const PORT = Number(process.env.PORT) || 4100;
const rooms = new Map<string, Y.Doc>();

function getRoom(roomId: string): Y.Doc {
  let doc = rooms.get(roomId);
  if (!doc) {
    doc = new Y.Doc();
    rooms.set(roomId, doc);
  }
  return doc;
}

const app = express();
app.use(cors());
app.get('/health', (_req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientMeta {
  roomId: string;
  name: string;
  ws: WebSocket;
}

const clients = new Map<WebSocket, ClientMeta>();

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg: { type: string; [k: string]: unknown };
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'join') {
      const roomId = String(msg.room ?? 'default');
      const name = String(msg.name ?? 'anon');
      clients.set(ws, { roomId, name, ws });
      const doc = getRoom(roomId);
      ws.send(JSON.stringify({ type: 'sync', update: Array.from(encodeFullState(doc)) }));
      broadcastPresence(roomId);
      return;
    }

    const meta = clients.get(ws);
    if (!meta) return;

    if (msg.type === 'yjs-update' && Array.isArray(msg.update)) {
      const update = new Uint8Array(msg.update as number[]);
      applyUpdate(getRoom(meta.roomId), update);
      for (const [peer, m] of clients) {
        if (peer !== ws && m.roomId === meta.roomId && peer.readyState === WebSocket.OPEN) {
          peer.send(JSON.stringify({ type: 'yjs-update', update: msg.update }));
        }
      }
    }

    if (msg.type === 'cursor' && msg.cursor) {
      for (const [peer, m] of clients) {
        if (peer !== ws && m.roomId === meta.roomId && peer.readyState === WebSocket.OPEN) {
          peer.send(
            JSON.stringify({
              type: 'cursor',
              user: { id: meta.name, color: pickColor(meta.name) },
              cursor: msg.cursor,
            }),
          );
        }
      }
    }
  });

  ws.on('close', () => {
    const meta = clients.get(ws);
    clients.delete(ws);
    if (meta) broadcastPresence(meta.roomId);
  });
});

function broadcastPresence(roomId: string) {
  const users = [...clients.entries()]
    .filter(([, m]) => m.roomId === roomId)
    .map(([, m]) => ({ id: m.name, color: pickColor(m.name) }));

  for (const [, m] of clients) {
    if (m.roomId === roomId && m.ws.readyState === WebSocket.OPEN) {
      m.ws.send(JSON.stringify({ type: 'presence', users }));
    }
  }
}

server.listen(PORT, () => {
  console.log(`collab-code-editor ws on :${PORT}`);
});

// stub for tests
export function roomText(roomId: string): string {
  return getText(getRoom(roomId)).toString();
}
