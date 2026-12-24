import { DIFFICULTIES, TOPICS, type Difficulty, type Topic, type TopicChoice } from '@mb/engine';
import { PROFILES } from './profiles';

/** A finished (or ended early) practice session, stored only on this device. */
export interface PracticeSession {
  id: string;
  playerId: string;
  topic: TopicChoice;
  difficulty: Difficulty;
  correct: number;
  answered: number;
  totalMs: number;
  completedAt: number;
  perTopic: Partial<Record<Topic, { correct: number; answered: number }>>;
}

/**
 * Data stays in this browser on this device. On GitHub Pages every project site of the same
 * account shares one origin (and so one localStorage), hence the app-specific key prefix.
 */
export const SESSIONS_KEY = 'familyMathsBattle.practiceSessions.v1';
export const PROFILE_KEY = 'familyMathsBattle.activeProfile.v1';
const MAX_SESSIONS = 500;
const MAX_QUESTIONS = 10;
const MAX_MS = 24 * 60 * 60 * 1000;

const TOPIC_CHOICES: readonly string[] = [...TOPICS, 'mixed'];
const PLAYER_IDS = new Set(PROFILES.map((p) => p.id));

const isCount = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= MAX_QUESTIONS;

/** localStorage can be edited by anyone with the device, so every record is re-validated on load. */
export function isValidSession(value: unknown): value is PracticeSession {
  if (typeof value !== 'object' || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    typeof s.id === 'string' &&
    s.id.length <= 64 &&
    typeof s.playerId === 'string' &&
    PLAYER_IDS.has(s.playerId) &&
    typeof s.topic === 'string' &&
    TOPIC_CHOICES.includes(s.topic) &&
    typeof s.difficulty === 'string' &&
    (DIFFICULTIES as readonly string[]).includes(s.difficulty) &&
    isCount(s.correct) &&
    isCount(s.answered) &&
    s.correct <= s.answered &&
    typeof s.totalMs === 'number' &&
    s.totalMs >= 0 &&
    s.totalMs <= MAX_MS &&
    typeof s.completedAt === 'number' &&
    Number.isFinite(s.completedAt) &&
    typeof s.perTopic === 'object' &&
    s.perTopic !== null
  );
}

/**
 * Some browsers throw on merely reading `window.localStorage` when site data is blocked.
 * Resolving it inside each try block keeps the app usable; history is then not kept.
 */
const deviceStorage = (storage?: Storage): Storage => storage ?? window.localStorage;

export function loadSessions(storage?: Storage): PracticeSession[] {
  try {
    const raw = deviceStorage(storage).getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidSession) : [];
  } catch {
    return [];
  }
}

export function saveSession(session: PracticeSession, storage?: Storage): void {
  if (!isValidSession(session) || session.answered === 0) return;
  const all = [...loadSessions(storage), session].slice(-MAX_SESSIONS);
  try {
    deviceStorage(storage).setItem(SESSIONS_KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked (private mode). Practice still works; history is not kept.
  }
}

export function loadActiveProfile(storage?: Storage): string | null {
  try {
    const id = deviceStorage(storage).getItem(PROFILE_KEY);
    return id && PLAYER_IDS.has(id) ? id : null;
  } catch {
    return null;
  }
}

export function saveActiveProfile(id: string | null, storage?: Storage): void {
  try {
    const s = deviceStorage(storage);
    if (id === null) s.removeItem(PROFILE_KEY);
    else if (PLAYER_IDS.has(id)) s.setItem(PROFILE_KEY, id);
  } catch {
    // Ignore: the profile simply is not remembered.
  }
}
