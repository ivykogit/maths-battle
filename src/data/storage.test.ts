import { describe, expect, it } from 'vitest';
import {
  PROFILE_KEY,
  SESSIONS_KEY,
  isValidSession,
  loadActiveProfile,
  loadSessions,
  saveActiveProfile,
  saveSession,
  type PracticeSession,
} from './storage';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(i: number) {
    return [...this.data.keys()][i] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

/** Behaves like Safari or Firefox when site data is blocked: every access throws. */
class BlockedStorage extends MemoryStorage {
  getItem(): string | null {
    throw new DOMException('blocked', 'SecurityError');
  }
  setItem(): void {
    throw new DOMException('blocked', 'SecurityError');
  }
  removeItem(): void {
    throw new DOMException('blocked', 'SecurityError');
  }
}

const valid: PracticeSession = {
  id: 's1',
  playerId: 'captain-comet',
  topic: 'fractions',
  difficulty: 'easy',
  correct: 7,
  answered: 10,
  totalMs: 64_000,
  completedAt: 1_700_000_000_000,
  perTopic: { fractions: { correct: 7, answered: 10 } },
};

describe('practice session storage', () => {
  it('round-trips a valid session', () => {
    const storage = new MemoryStorage();
    saveSession(valid, storage);
    expect(loadSessions(storage)).toEqual([valid]);
  });

  it('uses app-specific keys, since GitHub Pages sites of one account share an origin', () => {
    const storage = new MemoryStorage();
    saveSession(valid, storage);
    saveActiveProfile('captain-comet', storage);
    expect(storage.key(0)).toBe(SESSIONS_KEY);
    expect(storage.key(1)).toBe(PROFILE_KEY);
    expect([SESSIONS_KEY, PROFILE_KEY].every((k) => k.startsWith('familyMathsBattle.'))).toBe(true);
  });

  it('rejects tampered or malformed records', () => {
    expect(isValidSession({ ...valid, correct: 11 })).toBe(false);
    expect(isValidSession({ ...valid, correct: 8, answered: 5 })).toBe(false);
    expect(isValidSession({ ...valid, playerId: 'someone-else' })).toBe(false);
    expect(isValidSession({ ...valid, topic: '<script>' })).toBe(false);
    expect(isValidSession({ ...valid, totalMs: -1 })).toBe(false);
    expect(isValidSession(null)).toBe(false);
  });

  it('ignores corrupt JSON and filters invalid entries', () => {
    const storage = new MemoryStorage();
    storage.setItem(SESSIONS_KEY, '{not json');
    expect(loadSessions(storage)).toEqual([]);
    storage.setItem(SESSIONS_KEY, JSON.stringify([valid, { id: 1 }]));
    expect(loadSessions(storage)).toEqual([valid]);
  });

  it('does not save sessions with no answers', () => {
    const storage = new MemoryStorage();
    saveSession({ ...valid, correct: 0, answered: 0 }, storage);
    expect(loadSessions(storage)).toEqual([]);
  });

  it('only remembers known profiles', () => {
    const storage = new MemoryStorage();
    saveActiveProfile('zara-zigzag', storage);
    expect(loadActiveProfile(storage)).toBe('zara-zigzag');
    storage.setItem(PROFILE_KEY, 'intruder');
    expect(loadActiveProfile(storage)).toBeNull();
  });

  it('keeps working when the browser blocks storage', () => {
    const storage = new BlockedStorage();
    expect(() => saveSession(valid, storage)).not.toThrow();
    expect(loadSessions(storage)).toEqual([]);
    expect(() => saveActiveProfile('zara-zigzag', storage)).not.toThrow();
    expect(loadActiveProfile(storage)).toBeNull();
  });
});
