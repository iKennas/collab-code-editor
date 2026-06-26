import * as Y from 'yjs';

export function applyUpdate(doc: Y.Doc, data: Uint8Array): void {
  Y.applyUpdate(doc, data);
}

export function encodeFullState(doc: Y.Doc): Uint8Array {
  return Y.encodeStateAsUpdate(doc);
}

export function pickColor(id: string): string {
  const palette = ['#e06c75', '#61afef', '#98c379', '#d19a66', '#c678dd', '#56b6c2'];
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return palette[hash % palette.length];
}

export function getText(doc: Y.Doc, field = 'code'): Y.Text {
  return doc.getText(field);
}
