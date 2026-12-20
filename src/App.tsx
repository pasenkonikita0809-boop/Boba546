import { useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { BagModal, CraftModal, DeathOverlay, StartPauseOverlay } from './components/Menus';
import { TouchControls } from './components/TouchControls';
import { NedashkyEngine } from './game/engine';
import { createInitialInventory } from './game/constants';
import { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  locked: false,
  started: false,
  dead: false,
  isTouch: false,
  sleeping: false,
  inCave: false,
  caveName: null,
  crouching: false,
  carryingCorpse: false,
  placing: false,
  placeValid: false,
  craftOpen: false,
  bagOpen: false,
  pauseOpen: false,
  muted: false,
  quality: 'high',
  day: 1,
  timeText: '09:20',
  nightFactor: 0,
  hp: 100,
  st: 100,
  hu: 100,
  th: 100,
  tired: false,
  armorType: 'none',
  armorHp: 0,
  armorMax: 0,
  poisoned: false,
  stealthFactor: 0,
  weaponId: 0,
  weaponName: 'Сокира',
  weaponKind: 'melee',
  ammoText: '',
  spearUses: 0,
  flashOn: false,
  torchOn: false,
  torchPct: 100,
  batteryPct: 100,
  inv: createInitialInventory(),
  ownedWeapons: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  knownBerries: {},
  prompt: null,
  hint: null,
  locationToast: null,
  hurtOpacity: 0,
  bowCharge: 0,
  kills: 0,
  mutantKills: 0,
  bonesBurned: 0,
  animalsHunted: 0,
  discoveredCount: 0,
  totalLocations: 15,
  compass: [],
  headingDeg: 0,
  hitMarker: 0,
  hasSave: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NedashkyEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new NedashkyEngine(el, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#14120e]">
      <div ref={mountRef} className="h-full w-full" />

      <GameHUD hud={hud} />
      <TouchControls hud={hud} engine={engineRef.current} />

      <StartPauseOverlay
        hud={hud}
        onEnter={() => engineRef.current?.enterGame()}
        onRestart={() => engineRef.current?.restartGame()}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onSetQuality={(q) => engineRef.current?.setQuality(q)}
      />

      <CraftModal
        hud={hud}
        onCraft={(id) => engineRef.current?.craftRecipe(id)}
        onClose={() => engineRef.current?.closeModals()}
        onResume={() => engineRef.current?.enterGame()}
      />

      <BagModal
        hud={hud}
        onUse={(id) => engineRef.current?.consumeBagItem(id)}
        onClose={() => engineRef.current?.closeModals()}
        onResume={() => engineRef.current?.enterGame()}
      />

      <DeathOverlay hud={hud} onRestart={() => engineRef.current?.restartGame()} />
    </div>
  );
}
