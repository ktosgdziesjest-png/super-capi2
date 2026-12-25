import { useEffect, useRef, useState } from 'react';
import { HighScoreModal } from './components/HighScoreModal';
import { Hud } from './components/Hud';
import { BluetoothLobby } from './components/BluetoothLobby';
import { MobileControls } from './components/MobileControls';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './game/engine';
import {
  insertHighScore,
  isHighScoreCandidate,
  loadHighScores,
  saveHighScores,
} from './game/highscores';
import { LEVELS } from './game/levels';
import { clampLevelIndex } from './game/rules';
import { BluetoothCoop, isAndroidApp, type BluetoothControl, type BluetoothRole } from './game/bluetooth';
import { GameMode, HighScoreEntry, HudSnapshot, SkinId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: '1p',
  levelIndex: 0,
  levelCode: '1-1',
  levelName: 'Słoneczna Łąka',
  theme: 'meadow',
  elapsed: 0,
  totalScore: 0,
  totalCoins: 0,
  totalCherries: 0,
  bestScore: 0,
  progressPct: 0,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  damageTaken: 0,
  players: [
    {
      id: 1,
      skin: 'scarf',
      hp: 3,
      maxHp: 3,
      activePower: null,
      powerTimer: 0,
      powerMaxDuration: 0,
      shieldActive: false,
      carrying: false,
      coins: 0,
      score: 0,
      bubble: false,
      alive: true,
      combo: 0,
    },
  ],
  muted: false,
  musicEnabled: true,
  highestUnlocked: LEVELS.length - 1,
  unlockedSkins: ['scarf', 'papi', 'leon', 'kajtek'],
  newlyUnlockedSkin: null,
  toastText: '',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [mode, setMode] = useState<GameMode>('1p');
  const [skinP1, setSkinP1] = useState<SkinId>('scarf');
  const [skinP2, setSkinP2] = useState<SkinId>('scarf');
  const [levelIndex, setLevelIndex] = useState<number>(0);
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [showHighScores, setShowHighScores] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [showBluetoothLobby, setShowBluetoothLobby] = useState(false);
  const [bluetoothRole, setBluetoothRole] = useState<BluetoothRole | null>(null);
  const bluetoothRoleRef = useRef<BluetoothRole | null>(null);
  const [bluetoothConnected, setBluetoothConnected] = useState(false);
  const [bluetoothPeerName, setBluetoothPeerName] = useState('');
  const [remoteFrame, setRemoteFrame] = useState('');
  const [remoteHud, setRemoteHud] = useState<HudSnapshot | null>(null);
  const hudRef = useRef(hud);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('touch') === '1') return true;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    return isCoarse || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;
  });

  const prevPhaseRef = useRef(hud.phase);

  useEffect(() => {
    if (
      (hud.phase === 'victory' || hud.phase === 'defeat') &&
      prevPhaseRef.current !== hud.phase
    ) {
      setScoreSaved(false);
    }
    prevPhaseRef.current = hud.phase;
  }, [hud.phase]);

  useEffect(() => {
    engineRef.current?.setModalOpen(showHighScores);
  }, [showHighScores]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('touch') === '1') return;
    const onResize = () => {
      const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      setShowTouchControls(isCoarse || navigator.maxTouchPoints > 0 || window.innerWidth <= 900);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, (snapshot) => {
      hudRef.current = snapshot;
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    // Support ?autostart=1 and optional ?level=N / ?mode=2p / ?scores=1
    const params = new URLSearchParams(window.location.search);
    if (params.get('scores') === '1') {
      setShowHighScores(true);
      engine.setModalOpen(true);
    }
    const paramMode = params.get('mode');
    if (paramMode === '2p') {
      setMode('2p');
      engine.setMode('2p');
    }
    const paramLevel = params.get('level');
    let parsedLevelIdx = 0;
    if (paramLevel !== null && paramLevel.trim() !== '') {
      const raw = Number(paramLevel);
      if (Number.isFinite(raw)) {
        parsedLevelIdx = clampLevelIndex(raw, LEVELS.length);
        setLevelIndex(parsedLevelIdx);
        engine.selectLevel(parsedLevelIdx);
      }
    }
    if (params.get('autostart') === '1') {
      engine.startGame(parsedLevelIdx);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isAndroidApp()) return;
    let active = true;
    let handles: Array<{ remove: () => Promise<void> }> = [];

    void Promise.all([
      BluetoothCoop.addListener('connection', (event) => {
        if (!event.connected || !event.role) {
          bluetoothRoleRef.current = null;
          setBluetoothRole(null);
          setBluetoothConnected(false);
          setBluetoothPeerName('');
          setRemoteFrame('');
          setRemoteHud(null);
          for (const control of ['left', 'right', 'down', 'jump', 'action'] as const) {
            engineRef.current?.setRemoteVirtualInput(control, false);
          }
          return;
        }

        bluetoothRoleRef.current = event.role;
        setBluetoothRole(event.role);
        setBluetoothConnected(true);
        setBluetoothPeerName(event.peerName ?? 'Telefon');
        if (event.role === 'host') {
          setMode('2p');
          engineRef.current?.setMode('2p');
        }
      }),
      BluetoothCoop.addListener('message', ({ data }) => {
        try {
          const message = JSON.parse(data) as {
            type?: string;
            control?: string;
            pressed?: boolean;
            image?: string;
            hud?: HudSnapshot;
          };
          if (message.type === 'input' && bluetoothRoleRef.current === 'host') {
            const controls: BluetoothControl[] = ['left', 'right', 'down', 'jump', 'action'];
            if (controls.includes(message.control as BluetoothControl) && typeof message.pressed === 'boolean') {
              engineRef.current?.setRemoteVirtualInput(message.control as BluetoothControl, message.pressed);
            }
          } else if (message.type === 'frame' && bluetoothRoleRef.current === 'guest') {
            if (typeof message.image === 'string') setRemoteFrame(message.image);
            if (message.hud) setRemoteHud(message.hud);
          }
        } catch {
          // Ignore malformed Bluetooth messages and keep the game running.
        }
      }),
    ]).then((registered) => {
      if (active) handles = registered;
      else registered.forEach((handle) => void handle.remove());
    });

    return () => {
      active = false;
      handles.forEach((handle) => void handle.remove());
    };
  }, []);

  useEffect(() => {
    if (!bluetoothConnected || bluetoothRole !== 'host') return;
    const source = canvasRef.current;
    if (!source) return;

    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = 480;
    frameCanvas.height = 270;
    const frameContext = frameCanvas.getContext('2d', { alpha: false });
    if (!frameContext) return;
    let sending = false;

    const timer = window.setInterval(() => {
      const currentCanvas = canvasRef.current;
      if (sending || !currentCanvas || bluetoothRoleRef.current !== 'host') return;
      try {
        frameContext.drawImage(currentCanvas, 0, 0, frameCanvas.width, frameCanvas.height);
        const message = JSON.stringify({
          type: 'frame',
          image: frameCanvas.toDataURL('image/jpeg', 0.42),
          hud: hudRef.current,
        });
        sending = true;
        void BluetoothCoop.send({ data: message })
          .catch(() => undefined)
          .finally(() => { sending = false; });
      } catch {
        sending = false;
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [bluetoothConnected, bluetoothRole]);

  const handleModeChange = (nextMode: GameMode) => {
    const actualMode = bluetoothConnected && bluetoothRole === 'host' ? '2p' : nextMode;
    setMode(actualMode);
    engineRef.current?.setMode(actualMode);
  };

  const handleSkinChange = (playerId: 1 | 2, skin: SkinId) => {
    if (!hud.unlockedSkins.includes(skin)) return;
    if (playerId === 1) setSkinP1(skin);
    else setSkinP2(skin);
    engineRef.current?.setSkin(playerId, skin);
  };

  const handleLevelChange = (idx: number) => {
    setLevelIndex(idx);
    engineRef.current?.selectLevel(idx);
  };

  const handleStart = () => {
    setShowHighScores(false);
    if (bluetoothConnected && bluetoothRole === 'host') {
      setMode('2p');
      engineRef.current?.setMode('2p');
    }
    engineRef.current?.startGame(levelIndex);
  };

  const sendRemoteInput = (control: BluetoothControl, pressed: boolean) => {
    if (bluetoothRoleRef.current !== 'guest') return;
    void BluetoothCoop.send({ data: JSON.stringify({ type: 'input', control, pressed }) }).catch(() => undefined);
  };

  const disconnectBluetooth = () => {
    void BluetoothCoop.disconnect().catch(() => undefined);
  };

  const handleSaveScore = (name: string) => {
    if (scoreSaved || !isHighScoreCandidate(highScores, hud.totalScore)) return;
    const next = insertHighScore(highScores, {
      name,
      score: hud.totalScore,
      coins: hud.totalCoins,
      levelCode: hud.levelCode,
      mode: hud.mode,
      skin: hud.players[0]?.skin ?? skinP1,
      outcome: hud.phase === 'victory' ? 'victory' : 'defeat',
    });
    setHighScores(next);
    saveHighScores(next);
    setScoreSaved(true);
  };

  const boardBest = highScores[0]?.score ?? 0;
  const displayBest = Math.max(hud.bestScore, boardBest);
  const canSaveScore =
    (hud.phase === 'victory' || hud.phase === 'defeat') &&
    isHighScoreCandidate(highScores, hud.totalScore);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#5C94FC]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        tabIndex={0}
        className="block w-full h-full outline-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-[1] opacity-[0.04]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #000000 0px, #000000 1px, transparent 1px, transparent 3px)',
        }}
      />

      {hud.phase === 'title' && (
        <TitleScreen
          mode={mode}
          skinP1={skinP1}
          skinP2={skinP2}
          unlockedSkins={hud.unlockedSkins}
          levelIndex={levelIndex}
          bestScore={displayBest}
          onModeChange={handleModeChange}
          onSkinChange={handleSkinChange}
          onLevelChange={handleLevelChange}
          onOpenHighScores={() => setShowHighScores(true)}
          onBluetoothCoop={() => setShowBluetoothLobby(true)}
          onStart={handleStart}
        />
      )}

      {hud.phase !== 'title' && (
        <Hud
          hud={hud}
          showTouchControls={showTouchControls}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setPaused(hud.phase === 'playing')}
          onRestart={() => engineRef.current?.restartLevel()}
        />
      )}

      {hud.phase === 'playing' && showTouchControls && (
        <MobileControls
          onInput={(control, pressed) => engineRef.current?.setVirtualInput(control, pressed)}
        />
      )}

      {(hud.phase === 'paused' || hud.phase === 'victory' || hud.phase === 'defeat') && (
        <StatusModal
          hud={{ ...hud, bestScore: displayBest }}
          canSaveScore={canSaveScore}
          scoreSaved={scoreSaved}
          onSaveScore={handleSaveScore}
          onOpenHighScores={() => setShowHighScores(true)}
          onEquipSkin={(skin) => handleSkinChange(1, skin)}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => engineRef.current?.restartLevel()}
          onNextLevel={() => engineRef.current?.nextLevel()}
          onTitle={() => engineRef.current?.goToTitle()}
        />
      )}

      {showHighScores && (
        <HighScoreModal
          entries={highScores}
          onClose={() => setShowHighScores(false)}
        />
      )}

      {bluetoothConnected && bluetoothRole === 'host' && hud.phase !== 'title' && (
        <div className="fixed bottom-2 left-1/2 z-20 -translate-x-1/2 rounded-xl border-2 border-[#2C1A12] bg-[#FBF3D5]/95 px-3 py-1.5 text-xs font-bold text-[#2C1A12] shadow-lg">
          Gracz 2: {bluetoothPeerName}
          <button type="button" onClick={disconnectBluetooth} className="ml-2 rounded bg-[#F07D6C] px-2 py-0.5">Rozłącz</button>
        </div>
      )}

      {showBluetoothLobby && (
        <BluetoothLobby
          connected={bluetoothConnected}
          role={bluetoothRole}
          peerName={bluetoothPeerName}
          onClose={() => setShowBluetoothLobby(false)}
        />
      )}

      {bluetoothConnected && bluetoothRole === 'guest' && (
        <div className="fixed inset-0 z-20 overflow-hidden bg-[#101420]">
          {remoteFrame ? (
            <img src={remoteFrame} alt="Podgląd gry z telefonu gospodarza" className="absolute inset-0 h-full w-full object-contain" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-6 text-center font-display text-lg font-bold text-white">
              Czekam na obraz gry od gospodarza…
            </div>
          )}
          <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-[#172033dd] p-2 text-white shadow-lg" style={{ paddingTop: 'max(8px, env(safe-area-inset-top))' }}>
            <div className="min-w-0 text-xs font-bold sm:text-sm">
              <div className="truncate">Bluetooth co-op · {bluetoothPeerName}</div>
              {remoteHud && <div className="truncate text-[#FFE59E]">{remoteHud.levelCode} · {remoteHud.levelName} · {remoteHud.totalScore} pkt</div>}
            </div>
            {remoteHud && <div className="hidden shrink-0 text-xs font-bold sm:block">{remoteHud.players.map((player) => `G${player.id}: ${player.hp} ♥`).join('  ')}</div>}
            <button type="button" onClick={disconnectBluetooth} className="shrink-0 rounded-lg bg-[#F07D6C] px-2 py-1 text-xs font-bold text-[#2C1A12]">Rozłącz</button>
          </div>
          {remoteHud?.phase === 'playing' && <MobileControls onInput={sendRemoteInput} />}
        </div>
      )}
    </div>
  );
}
