import { describe, it, expect } from 'vitest';
import { stubCompletion } from './collab';

describe('stubCompletion', () => {
  it('suggests block for function', () => {
    expect(stubCompletion('function foo')).toContain('TODO');
  });

  it('falls back to comment', () => {
    expect(stubCompletion('x = 1')).toContain('stub');
  });
});
