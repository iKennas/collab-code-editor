import { describe, it, expect } from 'vitest';
import * as Y from 'yjs';
import { applyUpdate, encodeFullState, getText, pickColor } from './yjs-utils.js';

describe('yjs-utils', () => {
  it('syncs text between two docs', () => {
    const a = new Y.Doc();
    const b = new Y.Doc();
    getText(a).insert(0, 'hello');
    applyUpdate(b, encodeFullState(a));
    expect(getText(b).toString()).toBe('hello');
  });

  it('pickColor is stable', () => {
    expect(pickColor('user-1')).toBe(pickColor('user-1'));
  });
});
