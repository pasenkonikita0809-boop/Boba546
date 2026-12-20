import { useRef, useState } from 'react';
import { HudSnapshot } from '../game/types';
import { NedashkyEngine } from '../game/engine';

interface Props {
  hud: HudSnapshot;
  engine: NedashkyEngine | null;
}

export function TouchControls({ hud, engine }: Props) {
  const [stickPos, setStickPos] = useState<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const stickId = useRef<number | null>(null);
  const stickOrigin = useRef({ x: 0, y: 0 });
  const lookId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });

  if (!hud.isTouch || !hud.locked || hud.dead || hud.craftOpen || hud.bagOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {/* Left Joystick Zone */}
      <div
        className="pointer-events-auto fixed bottom-0 left-0 top-0 w-[45%]"
        onTouchStart={(e) => {
          if (stickId.current !== null) return;
          const t = e.changedTouches[0];
          stickId.current = t.identifier;
          stickOrigin.current = { x: t.clientX, y: t.clientY };
          setStickPos({ x: t.clientX, y: t.clientY });
          setKnobOffset({ x: 0, y: 0 });
        }}
        onTouchMove={(e) => {
          for (const t of Array.from(e.changedTouches)) {
            if (t.identifier === stickId.current) {
              let dx = t.clientX - stickOrigin.current.x;
              let dy = t.clientY - stickOrigin.current.y;
              const max = 52;
              const d = Math.hypot(dx, dy);
              if (d > max) {
                dx *= max / d;
                dy *= max / d;
              }
              setKnobOffset({ x: dx, y: dy });
              engine?.setJoystick(dx / max, dy / max);
            }
          }
        }}
        onTouchEnd={(e) => {
          for (const t of Array.from(e.changedTouches)) {
            if (t.identifier === stickId.current) {
              stickId.current = null;
              setStickPos(null);
              setKnobOffset({ x: 0, y: 0 });
              engine?.setJoystick(0, 0);
            }
          }
        }}
        onTouchCancel={() => {
          stickId.current = null;
          setStickPos(null);
          engine?.setJoystick(0, 0);
        }}
      />

      {/* Right Look Zone */}
      <div
        className="pointer-events-auto fixed bottom-0 right-0 top-0 w-[55%]"
        onTouchStart={(e) => {
          if (lookId.current !== null) return;
          const t = e.changedTouches[0];
          lookId.current = t.identifier;
          lookLast.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          for (const t of Array.from(e.changedTouches)) {
            if (t.identifier === lookId.current) {
              const dx = t.clientX - lookLast.current.x;
              const dy = t.clientY - lookLast.current.y;
              lookLast.current = { x: t.clientX, y: t.clientY };
              engine?.addLookDelta(dx, dy);
            }
          }
        }}
        onTouchEnd={(e) => {
          for (const t of Array.from(e.changedTouches)) {
            if (t.identifier === lookId.current) lookId.current = null;
          }
        }}
        onTouchCancel={() => {
          lookId.current = null;
        }}
      />

      {/* Virtual Stick Visual */}
      {stickPos && (
        <div
          className="fixed h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#e6dfd0]/40 bg-[#120e0a]/30"
          style={{ left: stickPos.x, top: stickPos.y }}
        >
          <div
            className="absolute left-1/2 top-1/2 h-11 w-11 rounded-full bg-[#e6dfd0]/55"
            style={{
              transform: `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`,
            }}
          />
        </div>
      )}

      {/* Top Right Utility Buttons */}
      <div className="pointer-events-auto fixed right-3 top-3 flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          {hud.placing && (
            <>
              <button
                type="button"
                onTouchStart={(e) => { e.stopPropagation(); engine?.cancelPlacement(); }}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e6dfd0]/50 bg-[#16120e]/70 text-sm text-[#e6dfd0]"
              >
                ✕
              </button>
              <button
                type="button"
                onTouchStart={(e) => { e.stopPropagation(); engine?.rotatePlacement(); }}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e6dfd0]/50 bg-[#16120e]/70 text-base text-[#e6dfd0]"
              >
                ↻
              </button>
            </>
          )}
          <button
            type="button"
            onTouchStart={(e) => { e.stopPropagation(); engine?.pauseGame(); }}
            className="flex h-10 w-10 items-center justify-center rounded border border-[#e6dfd0]/45 bg-[#16120e]/70 text-xs text-[#e6dfd0]"
          >
            II
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <MiniBtn
            label="Ліхтар"
            subLabel={`${Math.ceil(hud.batteryPct)}%`}
            active={hud.flashOn}
            onTap={() => engine?.toggleFlash()}
          />
          <MiniBtn label="Крафт" onTap={() => engine?.toggleCraft()} />
          <MiniBtn label="Факел" active={hud.torchOn} onTap={() => engine?.toggleTorch()} />
          <MiniBtn label="Дія" highlight={!!hud.prompt} onTap={() => engine?.triggerAction()} />
          <MiniBtn label="Зброя" onTap={() => engine?.switchWeapon()} />
          <MiniBtn label="Рюкзак" onTap={() => engine?.toggleBag()} />
        </div>
      </div>

      {/* Bottom Right Action Buttons */}
      <div className="pointer-events-auto fixed bottom-6 right-5 flex items-end gap-3">
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onTouchStart={(e) => { e.stopPropagation(); engine?.toggleCrouch(); }}
            className={`flex h-13 w-13 items-center justify-center rounded-full border text-[11px] text-[#e6dfd0] ${
              hud.crouching ? 'border-[#90a24b] bg-[#90a24b]/55' : 'border-[#e6dfd0]/45 bg-[#16120e]/60'
            }`}
          >
            Тихо
          </button>
          <button
            type="button"
            onTouchStart={(e) => { e.stopPropagation(); engine?.setRunPressed(true); }}
            onTouchEnd={() => engine?.setRunPressed(false)}
            onTouchCancel={() => engine?.setRunPressed(false)}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-[#e6dfd0]/50 bg-[#16120e]/60 text-xs text-[#e6dfd0]"
          >
            Біг
          </button>
          <button
            type="button"
            onTouchStart={(e) => { e.stopPropagation(); engine?.setJumpPressed(true); }}
            onTouchEnd={() => engine?.setJumpPressed(false)}
            onTouchCancel={() => engine?.setJumpPressed(false)}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-[#e6dfd0]/50 bg-[#16120e]/60 text-xs text-[#e6dfd0]"
          >
            Стриб.
          </button>
        </div>

        <button
          type="button"
          onTouchStart={(e) => { e.stopPropagation(); engine?.triggerPrimaryDown(); }}
          onTouchEnd={() => engine?.triggerPrimaryUp()}
          onTouchCancel={() => engine?.triggerPrimaryUp()}
          className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#e6dfd0]/65 bg-[#16120e]/65 text-sm font-medium text-[#e6dfd0] active:bg-[#90a24b]/65"
        >
          {hud.placing ? 'Став' : hud.weaponKind === 'gun' || hud.weaponKind === 'flare' ? 'Вогонь' : hud.weaponKind === 'bow' ? 'Постріл' : hud.weaponKind === 'throw' ? 'Кидок' : 'Удар'}
        </button>
      </div>
    </div>
  );
}

function MiniBtn({
  label,
  subLabel,
  active,
  highlight,
  onTap,
}: {
  label: string;
  subLabel?: string;
  active?: boolean;
  highlight?: boolean;
  onTap: () => void;
}) {
  return (
    <button
      type="button"
      onTouchStart={(e) => {
        e.stopPropagation();
        onTap();
      }}
      className={`flex h-11 w-14 flex-col items-center justify-center rounded-full border leading-tight text-[#e6dfd0] ${
        active || highlight
          ? 'border-[#90a24b] bg-[#90a24b]/60'
          : 'border-[#e6dfd0]/45 bg-[#16120e]/65'
      }`}
    >
      <span className="text-[11px]">{label}</span>
      {subLabel && (
        <span className="font-mono-num text-[9px] text-[#e8d9b5]/85">{subLabel}</span>
      )}
    </button>
  );
}
