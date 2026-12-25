import test from 'node:test';
import assert from 'node:assert/strict';
import {
  insertHighScore,
  isHighScoreCandidate,
  MAX_HIGH_SCORES,
  sanitizeHighScoreEntry,
  sortAndTrimHighScores,
} from './highscores';
import {
  applyCitrusPower,
  applyDamageToPlayer,
  calculateProgressPct,
  calculateScoreGain,
  canShootPineapples,
  canSwimInLava,
  checkAllPlayersDown,
  clampDt,
  clampLevelIndex,
  getSkinUnlockedByLevel,
  isSolidTile,
  isStompHit,
  rectsOverlap,
  stepLavaVelocity,
  unlockSkinForLevel,
} from './rules';

test('rectsOverlap detects collisions and separated bounds accurately', () => {
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }), false);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 5, h: 5 }), false);
});

test('solid tile classification matches gameplay rules', () => {
  assert.equal(isSolidTile('ground'), true);
  assert.equal(isSolidTile('brick'), true);
  assert.equal(isSolidTile('citrusBlock'), true);
  assert.equal(isSolidTile('lava'), false);
  assert.equal(isSolidTile('platform'), false);
  assert.equal(isSolidTile('empty'), false);
});

test('citrus power-ups grant unique abilities and shield stacks independently', () => {
  const player = {
    activePower: null as null | 'lava' | 'pineapple' | 'jump' | 'shield',
    powerTimer: 0,
    powerMaxDuration: 0,
    shieldActive: false,
  };
  applyCitrusPower(player, 'lava');
  assert.equal(canSwimInLava(player), true);
  assert.equal(canShootPineapples(player), false);
  assert.ok(player.powerTimer > 0);

  applyCitrusPower(player, 'shield');
  assert.equal(player.shieldActive, true);
  assert.equal(canSwimInLava(player), true);

  applyCitrusPower(player, 'pineapple');
  assert.equal(canShootPineapples(player), true);
  assert.equal(canSwimInLava(player), false);
  assert.equal(player.shieldActive, true);
});

test('lava swimming moves player smoothly in all directions including upward dive recovery', () => {
  const up = stepLavaVelocity(0, 100, 1, -1, 0.016);
  assert.ok(up.vx > 0);
  assert.ok(up.vy < 100);

  const down = stepLavaVelocity(0, 0, -1, 1, 0.05);
  assert.ok(down.vx < 0);
  assert.ok(down.vy > 0);
});

test('damage respects shield, powerMaxDuration reset, invulnerability, and co-op rescue bubble', () => {
  const coopPlayer = {
    hp: 1,
    invulnTimer: 0,
    shieldActive: true,
    activePower: 'shield' as 'shield' | null,
    powerTimer: 20,
    powerMaxDuration: 30,
    bubble: false,
    alive: true,
  };
  const firstHit = applyDamageToPlayer(coopPlayer, 1, true);
  assert.equal(firstHit.shieldBroken, true);
  assert.equal(firstHit.damaged, false);
  assert.equal(coopPlayer.hp, 1);
  assert.equal(coopPlayer.powerMaxDuration, 0);

  const blocked = applyDamageToPlayer(coopPlayer, 1, true);
  assert.equal(blocked.damaged, false);

  coopPlayer.invulnTimer = 0;
  const secondHit = applyDamageToPlayer(coopPlayer, 1, true);
  assert.equal(secondHit.bubbled, true);
  assert.equal(coopPlayer.bubble, true);
  assert.equal(checkAllPlayersDown([coopPlayer]), true);
  assert.equal(checkAllPlayersDown([coopPlayer, { alive: true, bubble: false }]), false);
});

test('score combo, progress percentage, level index clamp, stomp detection, and dt clamp behave safely', () => {
  assert.equal(calculateScoreGain(100, 1), 100);
  assert.equal(calculateScoreGain(100, 3), 300);
  assert.equal(calculateScoreGain(100, 99), 800);
  assert.equal(calculateProgressPct(550, 50, 1050), 50);
  assert.equal(calculateProgressPct(2000, 50, 1050), 100);
  assert.equal(calculateProgressPct(0, 50, 1050), 0);
  assert.equal(clampDt(0.5), 0.05);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(Number.NaN), 0);
  assert.equal(clampLevelIndex(1.9, 25), 1);
  assert.equal(clampLevelIndex(-4, 25), 0);
  assert.equal(clampLevelIndex(99, 25), 24);
  assert.equal(clampLevelIndex(Number.NaN, 25), 0);
  assert.equal(isStompHit(132, 600, 100, 40, 0.05), true);
  assert.equal(isStompHit(150, 100, 100, 40, 0.016), false);
  assert.equal(isStompHit(110, -200, 100, 40, 0.016), false);
});

test('high score board sorts descending, trims to top 10, sanitizes empty names, and rejects corrupt rows', () => {
  const base = Array.from({ length: 10 }, (_, i) => ({
    id: `t-${i}`,
    name: `P${i}`,
    score: (i + 1) * 100,
    coins: i,
    levelCode: '1-1',
    mode: '1p' as const,
    skin: 'scarf' as const,
    outcome: 'victory' as const,
    date: '2026-12-24',
  }));
  const sorted = sortAndTrimHighScores(base);
  assert.equal(sorted[0].score, 1000);
  assert.equal(sorted.length, MAX_HIGH_SCORES);
  assert.equal(isHighScoreCandidate(sorted, 50), false);
  assert.equal(isHighScoreCandidate(sorted, 500), true);

  const inserted = insertHighScore(sorted, {
    name: '   ',
    score: 5000,
    coins: 20,
    levelCode: '2-5',
    mode: '2p',
    skin: 'yuzu',
    outcome: 'victory',
  });
  assert.equal(inserted.length, MAX_HIGH_SCORES);
  assert.equal(inserted[0].score, 5000);
  assert.equal(inserted[0].name, 'Kapibara');

  assert.equal(sanitizeHighScoreEntry(null), null);
  assert.equal(sanitizeHighScoreEntry({ score: 'bad' }), null);
  const cleaned = sanitizeHighScoreEntry({
    score: 420.4,
    coins: -5,
    skin: 'toString',
    name: 123,
  });
  assert.ok(cleaned);
  assert.equal(cleaned.score, 420);
  assert.equal(cleaned.coins, 0);
  assert.equal(cleaned.skin, 'scarf');
  assert.equal(cleaned.name, 'Kapibara');
});

test('beating each level unlocks a new skin without duplicates', () => {
  assert.equal(getSkinUnlockedByLevel(0), 'dj');
  assert.equal(getSkinUnlockedByLevel(9), 'king');

  const first = unlockSkinForLevel(['scarf'], 0);
  assert.equal(first.newlyUnlocked, 'dj');
  assert.deepEqual(first.unlockedSkins, ['scarf', 'dj']);

  const repeat = unlockSkinForLevel(first.unlockedSkins, 0);
  assert.equal(repeat.newlyUnlocked, null);
  assert.deepEqual(repeat.unlockedSkins, ['scarf', 'dj']);

  const ensured = unlockSkinForLevel([], 5);
  assert.equal(ensured.newlyUnlocked, 'bamboo');
  assert.equal(ensured.unlockedSkins.includes('scarf'), true);
});
