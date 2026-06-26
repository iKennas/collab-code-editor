# Collab Code Editor

Multiplayer code buffer over WebSockets with **Yjs** CRDT sync, live presence, and cursor broadcast. **Ctrl+Space** runs a local LLM completion stub (no API key required).

## Run

```bash
# terminal 1
cd server && npm install && npm run dev

# terminal 2
cd client && npm install && npm run dev
```

Open two tabs: `http://localhost:5174?room=demo&name=Alice`

## Tests

```bash
npm test          # from repo root (server + client)
```

## Architecture

```
client/   React editor, Yjs doc, WS transport
server/   ws hub, per-room Y.Doc, presence relay
```

## License

MIT
