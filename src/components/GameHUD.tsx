import { HudSnapshot } from '../game/types';

interface Props {
  hud: HudSnapshot;
}

const CARDINALS: { label: string; deg: number }[] = [
  { label: 'Пн', deg: 0 },
  { label: 'Сх', deg: 90 },
  { label: 'Пд', deg: 180 },
  { label: 'Зх', deg: 270 },
];

export function GameHUD({ hud }: Props) {
  const showHud = hud.started && !hud.dead;
  if (!showHud) return null;

  const armorLabel =
    hud.armorType === 'creepy'
      ? 'Моторошна броня'
      : hud.armorType === 'bone'
        ? 'Кістяна броня'
        : hud.armorType === 'leaf'
          ? 'Листяна броня'
          : hud.armorType === 'tactical'
            ? 'Бронежилет'
            : null;

  const armorColor =
    hud.armorType === 'creepy'
      ? '#b87c6e'
      : hud.armorType === 'bone'
        ? '#dfd3ba'
        : hud.armorType === 'leaf'
          ? '#7f9c4b'
          : '#738c99';

  return (
    <>
      {/* Subtle atmospheric vignette */}
      <div
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 58%, rgba(8, 6, 4, 0.56) 100%)',
        }}
      />

      {/* Hurt flash */}
      <div
        className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-100"
        style={{
          opacity: hud.hurtOpacity,
          background:
            'radial-gradient(ellipse at center, transparent 36%, rgba(145, 16, 14, 0.85) 100%)',
        }}
      />

      {/* Sleep fade */}
      <div
        className="pointer-events-none fixed inset-0 z-50 bg-black transition-opacity duration-700"
        style={{ opacity: hud.sleeping ? 1 : 0 }}
      />

      {/* Crosshair + hit marker + bow charge */}
      {!hud.craftOpen && !hud.bagOpen && !hud.pauseOpen && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <div className="relative h-6 w-6 flex items-center justify-center">
            <div className="h-1 w-1 rounded-full bg-[#e6dfd0]/75" />
            {hud.bowCharge > 0.05 && (
              <div
                className="absolute inset-0 rounded-full border border-[#c78f3c]/85 transition-transform duration-75"
                style={{ transform: `scale(${1.6 - hud.bowCharge * 0.95})` }}
              />
            )}
            {hud.hitMarker > 0.05 && (
              <svg
                className="absolute h-5 w-5"
                style={{ opacity: hud.hitMarker }}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#f2b8a2"
                strokeWidth="2"
              >
                <line x1="4" y1="4" x2="9" y2="9" />
                <line x1="20" y1="4" x2="15" y2="9" />
                <line x1="4" y1="20" x2="9" y2="15" />
                <line x1="20" y1="20" x2="15" y2="15" />
              </svg>
            )}
          </div>
        </div>
      )}

      {/* Top Compass & Clock & Resources */}
      <div className="pointer-events-none fixed left-1/2 top-2.5 z-20 flex -translate-x-1/2 flex-col items-center gap-1">
        {/* Minimalist compass ribbon */}
        <div className="relative h-6 w-[min(19rem,56vw)] overflow-hidden border-b border-[#e6dfd0]/20 bg-[#120e0a]/60">
          {CARDINALS.map((c) => {
            let rel = ((c.deg - hud.headingDeg + 540) % 360) - 180;
            if (Math.abs(rel) > 85) return null;
            const left = 50 + (rel / 85) * 48;
            return (
              <span
                key={c.label}
                className="font-mono-num absolute top-1 -translate-x-1/2 text-[10px] font-medium tracking-wide text-[#e6dfd0]/75"
                style={{ left: `${left}%` }}
              >
                {c.label}
              </span>
            );
          })}
          {hud.compass.map((m) => {
            const deg = (-m.angle * 180) / Math.PI;
            if (Math.abs(deg) > 80) return null;
            const left = 50 + (deg / 80) * 48;
            const dotColor =
              m.kind === 'cave'
                ? '#d96f4a'
                : m.kind === 'cannibal'
                  ? '#b83226'
                  : m.kind === 'bunker'
                    ? '#8ca8b8'
                    : m.discovered
                      ? '#a5bd60'
                      : '#d6a44a';
            return (
              <span
                key={m.id}
                className="absolute bottom-0.5 -translate-x-1/2"
                style={{ left: `${left}%` }}
                title={m.name}
              >
                <span
                  className="block h-1.5 w-1.5 rotate-45"
                  style={{ background: dotColor }}
                />
              </span>
            );
          })}
          <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[#c78f3c]/60" />
        </div>

        {/* Clean unboxed metadata strip */}
        <div
          className="font-mono-num flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#e6dfd0]/85"
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
        >
          <span>День {hud.day}</span>
          <span className="opacity-40">·</span>
          <span>{hud.timeText}</span>
          <span className="opacity-40">·</span>
          {hud.inCave && hud.caveName ? (
            <span className="text-[#d96f4a]">{hud.caveName}</span>
          ) : (
            <span>Локації {hud.discoveredCount}/{hud.totalLocations}</span>
          )}
        </div>

        {/* Compact key materials bar (desktop & tablet) */}
        {!hud.isTouch && (
          <div
            className="flex items-center gap-3 text-xs text-[#e6dfd0]/85"
            style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
          >
            <span>Дрова <strong className="font-mono-num text-[#d4a353]">{hud.inv.w}</strong></span>
            <span>Камінь <strong className="font-mono-num text-[#d4a353]">{hud.inv.s}</strong></span>
            <span>Кістки <strong className="font-mono-num text-[#e6dfd0]">{hud.inv.bn}</strong></span>
            <span>Тканина <strong className="font-mono-num text-[#d4a353]">{hud.inv.cl}</strong></span>
            <span>Батарейки <strong className="font-mono-num text-[#e0aa2b]">{hud.inv.bat}</strong></span>
            {hud.inv.sk > 0 && (
              <span>Черепи <strong className="font-mono-num text-[#e6dfd0]">{hud.inv.sk}</strong></span>
            )}
            {hud.inv.ms > 0 && (
              <span>Шкура <strong className="font-mono-num text-[#d99e8f]">{hud.inv.ms}</strong></span>
            )}
          </div>
        )}
      </div>

      {/* Location discovery banner */}
      {hud.locationToast && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-30 -translate-x-1/2 border border-[#e6dfd0]/25 bg-[#120e0a]/85 px-5 py-2.5 text-center">
          <div className="text-lg font-semibold tracking-wide text-[#e6dfd0]">
            {hud.locationToast.title}
          </div>
          <div className="text-xs italic text-[#b6ad9b]">
            {hud.locationToast.subtitle}
          </div>
        </div>
      )}

      {/* Vitals Bars */}
      <div
        className={`pointer-events-none fixed z-20 grid gap-1.5 ${
          hud.isTouch
            ? 'left-3 top-3 w-40'
            : 'bottom-5 left-5 w-56'
        }`}
        style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
      >
        {armorLabel && (
          <div className="grid grid-cols-[5.2rem_1fr] items-center text-[11px]">
            <span className="truncate text-[#e6dfd0]/90">{armorLabel}</span>
            <div className="h-1.5 border border-[#e6dfd0]/25 bg-black/60">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${hud.armorMax ? (hud.armorHp / hud.armorMax) * 100 : 0}%`,
                  background: armorColor,
                }}
              />
            </div>
          </div>
        )}

        <VitalRow label="Здоров’я" value={hud.hp} color="var(--rust)" />
        <VitalRow
          label="Витривалість"
          value={hud.st}
          color="var(--moss)"
          dim={hud.tired}
        />
        <VitalRow label="Ситість" value={hud.hu} color="var(--amber)" />
        <VitalRow label="Спрага" value={hud.th} color="var(--water)" />

        {(hud.poisoned || hud.crouching || hud.carryingCorpse) && (
          <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-[11px] font-medium">
            {hud.poisoned && <span className="text-[#d96c4f]">Отруєння</span>}
            {hud.crouching && <span className="text-[#9cb55c]">Непомітність</span>}
            {hud.carryingCorpse && <span className="text-[#e0c482]">Несеш труп</span>}
          </div>
        )}
      </div>

      {/* Contextual Action Prompt */}
      {hud.prompt && !hud.craftOpen && !hud.bagOpen && (
        <div className="pointer-events-none fixed bottom-[28%] left-1/2 z-20 -translate-x-1/2 border border-[#90a24b]/60 bg-[#120e0a]/85 px-3.5 py-1.5 text-center text-sm text-[#e6dfd0]">
          {hud.isTouch ? `Дія: ${hud.prompt}` : `E — ${hud.prompt}`}
        </div>
      )}

      {/* Hint message */}
      {hud.hint && !hud.craftOpen && !hud.bagOpen && (
        <div className="pointer-events-none fixed bottom-[20%] left-1/2 z-20 max-w-[82vw] -translate-x-1/2 bg-[#120e0a]/78 px-3.5 py-1.5 text-center text-xs text-[#e6dfd0]/95 sm:text-sm">
          {hud.hint}
        </div>
      )}

      {/* Active Weapon Readout */}
      {!hud.isTouch && (
        <div
          className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-baseline gap-2.5 text-sm text-[#e6dfd0]"
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
        >
          <span className="font-semibold tracking-wide">{hud.weaponName}</span>
          {hud.ammoText && (
            <span className="font-mono-num text-xs text-[#d4a353]">
              {hud.ammoText}
            </span>
          )}
          {hud.torchOn && (
            <span className="text-xs text-[#e6923f]">
              · Факел
            </span>
          )}
          {hud.flashOn && (
            <span className="font-mono-num text-xs text-[#e8d9b5]">
              · Ліхтар {Math.ceil(hud.batteryPct)}%
            </span>
          )}
        </div>
      )}
    </>
  );
}

function VitalRow({
  label,
  value,
  color,
  dim,
}: {
  label: string;
  value: number;
  color: string;
  dim?: boolean;
}) {
  return (
    <div className="grid grid-cols-[5.2rem_1fr] items-center text-[11px]">
      <span className="text-[#e6dfd0]/88">{label}</span>
      <div className="h-1.5 border border-[#e6dfd0]/25 bg-black/60">
        <div
          className="h-full transition-all duration-150"
          style={{
            width: `${Math.max(0, Math.min(100, value))}%`,
            background: color,
            opacity: dim ? 0.45 : 1,
          }}
        />
      </div>
    </div>
  );
}
