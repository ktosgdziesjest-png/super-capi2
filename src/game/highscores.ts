import { SKINS, STORAGE_HIGHSCORES_KEY } from './constants';
import { HighScoreEntry, SkinId } from './types';

export const MAX_HIGH_SCORES = 10;

export const DEFAULT_HIGH_SCORES: HighScoreEntry[] = [
  {
    id: 'seed-1',
    name: 'KapiMistrz',
    score: 2850,
    coins: 24,
    levelCode: '2-5',
    mode: '1p',
    skin: 'yuzu',
    outcome: 'victory',
    date: '2026-12-20',
  },
  {
    id: 'seed-2',
    name: 'DJ Kapibara',
    score: 2150,
    coins: 19,
    levelCode: '1-4',
    mode: '2p',
    skin: 'dj',
    outcome: 'victory',
    date: '2026-12-21',
  },
  {
    id: 'seed-3',
    name: 'SzalikTeam',
    score: 1620,
    coins: 14,
    levelCode: '1-3',
    mode: '2p',
    skin: 'scarf',
    outcome: 'victory',
    date: '2026-12-22',
  },
  {
    id: 'seed-4',
    name: 'Dzwoneczek',
    score: 1180,
    coins: 11,
    levelCode: '1-2',
    mode: '1p',
    skin: 'bell',
    outcome: 'victory',
    date: '2026-12-23',
  },
  {
    id: 'seed-5',
    name: 'Śpioch',
    score: 840,
    coins: 8,
    levelCode: '1-1',
    mode: '1p',
    skin: 'sleepy',
    outcome: 'victory',
    date: '2026-12-24',
  },
];

function makeEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `hs-${crypto.randomUUID()}`;
  }
  return `hs-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

export function sanitizeHighScoreEntry(raw: unknown, fallbackIndex = 0): HighScoreEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const score = typeof r.score === 'number' && Number.isFinite(r.score) ? Math.max(0, Math.round(r.score)) : null;
  if (score === null) return null;
  const coins = typeof r.coins === 'number' && Number.isFinite(r.coins) ? Math.max(0, Math.round(r.coins)) : 0;
  const name = typeof r.name === 'string' ? r.name.trim().slice(0, 16) || 'Kapibara' : 'Kapibara';
  const levelCode = typeof r.levelCode === 'string' && r.levelCode.trim() ? r.levelCode.trim().slice(0, 8) : '1-1';
  const mode = r.mode === '2p' ? '2p' : '1p';
  const skin: SkinId = typeof r.skin === 'string' && Object.hasOwn(SKINS, r.skin) ? (r.skin as SkinId) : 'scarf';
  const outcome = r.outcome === 'victory' ? 'victory' : 'defeat';
  const date = typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : new Date().toISOString().slice(0, 10);
  const id = typeof r.id === 'string' && r.id.trim() ? r.id.trim().slice(0, 64) : `hs-legacy-${fallbackIndex}`;
  return { id, name, score, coins, levelCode, mode, skin, outcome, date };
}

export function sortAndTrimHighScores(entries: HighScoreEntry[]): HighScoreEntry[] {
  return [...entries]
    .filter((e) => Number.isFinite(e.score) && e.score >= 0)
    .sort((a, b) => b.score - a.score || b.coins - a.coins)
    .slice(0, MAX_HIGH_SCORES);
}

export function isHighScoreCandidate(entries: HighScoreEntry[], score: number): boolean {
  if (!Number.isFinite(score) || score <= 0) return false;
  if (entries.length < MAX_HIGH_SCORES) return true;
  const sorted = sortAndTrimHighScores(entries);
  return score >= sorted[sorted.length - 1].score;
}

export function insertHighScore(
  entries: HighScoreEntry[],
  newEntry: Omit<HighScoreEntry, 'id' | 'date'>
): HighScoreEntry[] {
  const cleanName = newEntry.name.trim().slice(0, 16) || 'Kapibara';
  const entry: HighScoreEntry = {
    ...newEntry,
    name: cleanName,
    id: makeEntryId(),
    date: new Date().toISOString().slice(0, 10),
  };
  return sortAndTrimHighScores([...entries, entry]);
}

export function loadHighScores(): HighScoreEntry[] {
  if (typeof window === 'undefined') return DEFAULT_HIGH_SCORES;
  try {
    const raw = window.localStorage.getItem(STORAGE_HIGHSCORES_KEY);
    if (!raw) return DEFAULT_HIGH_SCORES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_HIGH_SCORES;
    const valid = parsed
      .map((item, idx) => sanitizeHighScoreEntry(item, idx))
      .filter((item): item is HighScoreEntry => item !== null);
    if (valid.length === 0) return DEFAULT_HIGH_SCORES;
    return sortAndTrimHighScores(valid);
  } catch {
    return DEFAULT_HIGH_SCORES;
  }
}

export function saveHighScores(entries: HighScoreEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_HIGHSCORES_KEY,
      JSON.stringify(sortAndTrimHighScores(entries))
    );
  } catch {
    // Ignore storage quota errors
  }
}
