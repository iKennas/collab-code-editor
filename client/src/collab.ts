import * as Y from 'yjs';

export function createCollabDoc(): Y.Doc {
  return new Y.Doc();
}

export function bindTextarea(doc: Y.Doc, el: HTMLTextAreaElement): () => void {
  const text = doc.getText('code');
  let syncing = false;

  const onDoc = () => {
    if (syncing) return;
    syncing = true;
    el.value = text.toString();
    syncing = false;
  };

  const onInput = () => {
    if (syncing) return;
    syncing = true;
    const current = text.toString();
    const next = el.value;
    if (current !== next) {
      doc.transact(() => {
        text.delete(0, current.length);
        text.insert(0, next);
      });
    }
    syncing = false;
  };

  text.observe(onDoc);
  el.addEventListener('input', onInput);
  onDoc();

  return () => {
    text.unobserve(onDoc);
    el.removeEventListener('input', onInput);
  };
}

/** Stub LLM completion — returns a canned suffix for demo hotkey */
export function stubCompletion(prefix: string): string {
  const tail = prefix.trimEnd().split('\n').pop() ?? '';
  if (tail.startsWith('function')) return ' {\n  // TODO\n}';
  if (tail.startsWith('const')) return ' = null;';
  return '// AI suggestion (stub)';
}
