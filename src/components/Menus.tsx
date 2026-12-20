import { useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { BERRIES, RECIPES, RESOURCE_LABELS } from '../game/constants';
import { GraphicsQuality, HudSnapshot, RecipeCategory, ResourceKey } from '../game/types';

interface OverlayProps {
  hud: HudSnapshot;
  onEnter: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onSetQuality: (q: GraphicsQuality) => void;
}

export function StartPauseOverlay({
  hud,
  onEnter,
  onRestart,
  onToggleMute,
  onSetQuality,
}: OverlayProps) {
  const show = !hud.locked && !hud.craftOpen && !hud.bagOpen && !hud.dead;
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#120e0a]/84 p-5">
      <div className="w-full max-w-lg border border-[#e6dfd0]/20 bg-[#17130f]/95 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-5xl font-semibold leading-none tracking-tight text-[#e6dfd0] sm:text-6xl">
              Недашки
            </h1>
            <p className="mt-2 text-base italic text-[#b4ab9a]">
              Поліський ліс. Осінь. Туман. Вони дивляться.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#e6dfd0]/25 text-[#e6dfd0] transition-colors hover:border-[#90a24b] hover:text-[#90a24b]"
            title={hud.muted ? 'Увімкнути звук' : 'Вимкнути звук'}
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 border-y border-[#e6dfd0]/15 py-4 text-sm text-[#d9d2c3]">
          {hud.isTouch ? (
            <>
              <span className="font-semibold text-[#9fb255]">Лівий палець</span>
              <span>Джойстик: ходьба</span>
              <span className="font-semibold text-[#9fb255]">Правий палець</span>
              <span>Свайп: оглядатись</span>
              <span className="font-semibold text-[#9fb255]">Кнопки справа</span>
              <span>Удар/постріл, стрибок, біг, присідання</span>
              <span className="font-semibold text-[#9fb255]">Вгорі справа</span>
              <span>Крафт, дія, рюкзак, ліхтар, факел, зброя</span>
            </>
          ) : (
            <>
              <span className="font-semibold text-[#9fb255]">WASD · Shift · Пробіл</span>
              <span>Ходьба, біг, стрибок</span>
              <span className="font-semibold text-[#9fb255]">Ctrl / Z</span>
              <span>Присісти (менше помітності)</span>
              <span className="font-semibold text-[#9fb255]">ЛКМ</span>
              <span>Удар, постріл, натяг лука, кидок Молотова</span>
              <span className="font-semibold text-[#9fb255]">E</span>
              <span>Дія: схованки, ягоди, колодязь, багаття, спалити труп, сон</span>
              <span className="font-semibold text-[#9fb255]">Tab / C · G</span>
              <span>Крафт · Рюкзак</span>
              <span className="font-semibold text-[#9fb255]">F · T · V / 1–0</span>
              <span>Ліхтарик · Факел · Зміна зброї</span>
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#a59d8d]">Графіка:</span>
            <button
              type="button"
              onClick={() => onSetQuality('low')}
              className={`px-2.5 py-1 transition-colors ${
                hud.quality === 'low'
                  ? 'bg-[#e6dfd0] text-[#17130f]'
                  : 'border border-[#e6dfd0]/20 text-[#d8d0c0] hover:border-[#e6dfd0]/50'
              }`}
            >
              Низька
            </button>
            <button
              type="button"
              onClick={() => onSetQuality('medium')}
              className={`px-2.5 py-1 transition-colors ${
                hud.quality === 'medium'
                  ? 'bg-[#e6dfd0] text-[#17130f]'
                  : 'border border-[#e6dfd0]/20 text-[#d8d0c0] hover:border-[#e6dfd0]/50'
              }`}
            >
              Середня
            </button>
            <button
              type="button"
              onClick={() => onSetQuality('high')}
              className={`px-2.5 py-1 transition-colors ${
                hud.quality === 'high'
                  ? 'bg-[#e6dfd0] text-[#17130f]'
                  : 'border border-[#e6dfd0]/20 text-[#d8d0c0] hover:border-[#e6dfd0]/50'
              }`}
            >
              Висока
            </button>
          </div>

          {hud.started && (
            <button
              type="button"
              onClick={onRestart}
              className="text-xs text-[#c77063] underline-offset-4 hover:underline"
            >
              Почати спочатку
            </button>
          )}
        </div>

        <div className="mt-6 flex items-center gap-4">
          <button
            type="button"
            onClick={onEnter}
            className="flex-1 bg-[#90a24b] px-5 py-3 text-base font-semibold text-[#12100b] transition-colors hover:bg-[#a2b558]"
          >
            {hud.started ? 'Продовжити виживання' : hud.hasSave ? 'Продовжити зі збереження' : 'Увійти в ліс'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface CraftModalProps {
  hud: HudSnapshot;
  onCraft: (id: string) => void;
  onClose: () => void;
  onResume: () => void;
}

const TABS: { id: RecipeCategory; label: string }[] = [
  { id: 'build', label: 'Споруди' },
  { id: 'weapon', label: 'Зброя' },
  { id: 'armor', label: 'Броня' },
  { id: 'survival', label: 'Виживання' },
];

export function CraftModal({ hud, onCraft, onClose, onResume }: CraftModalProps) {
  const [tab, setTab] = useState<RecipeCategory>('build');
  if (!hud.craftOpen) return null;

  const list = RECIPES.filter((r) => r.category === tab);

  const canAfford = (cost: Partial<Record<ResourceKey, number>>) =>
    Object.entries(cost).every(([k, v]) => (hud.inv[k as ResourceKey] || 0) >= (v || 0));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-md border border-[#e6dfd0]/25 bg-[#16120e]/96 p-5">
        <div className="flex items-center justify-between border-b border-[#e6dfd0]/15 pb-3">
          <h2 className="text-2xl font-semibold text-[#e6dfd0]">Крафт</h2>
          <button
            type="button"
            onClick={() => {
              onClose();
              onResume();
            }}
            className="flex h-8 w-8 items-center justify-center text-[#b4ab9a] hover:text-[#e6dfd0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category segmented tabs */}
        <div className="mt-3 grid grid-cols-4 gap-1 bg-black/35 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`whitespace-nowrap px-2 py-1.5 text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'bg-[#e6dfd0] text-[#17130f]'
                  : 'text-[#bfb7a6] hover:text-[#e6dfd0]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Recipe list */}
        <div className="scroll-thin mt-3 max-h-[52vh] divide-y divide-[#e6dfd0]/12 overflow-y-auto pr-1">
          {list.map((rec) => {
            const ok = canAfford(rec.cost);
            const costText = Object.entries(rec.cost)
              .map(([k, v]) => `${RESOURCE_LABELS[k as ResourceKey]} ×${v}`)
              .join(' · ');
            return (
              <button
                key={rec.id}
                type="button"
                onClick={() => onCraft(rec.id)}
                className={`flex w-full flex-col gap-0.5 py-2.5 text-left transition-colors ${
                  ok ? 'hover:bg-[#e6dfd0]/5' : 'opacity-45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-medium text-[#e6dfd0]">
                    {rec.name}
                  </span>
                  <span
                    className={`font-mono-num text-[11px] ${
                      ok ? 'text-[#9fb255]' : 'text-[#b5a995]'
                    }`}
                  >
                    {costText}
                  </span>
                </div>
                <span className="text-xs text-[#a8a090]">{rec.desc}</span>
              </button>
            );
          })}
        </div>

        {/* Quick resource readout */}
        <div className="font-mono-num mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-[#e6dfd0]/15 pt-2.5 text-[11px] text-[#c4bcae]">
          <span>Дрова {hud.inv.w}</span>
          <span>Камінь {hud.inv.s}</span>
          <span>Кістки {hud.inv.bn}</span>
          <span>Черепи {hud.inv.sk}</span>
          <span>Шкура мут. {hud.inv.ms}</span>
          <span>Тканина {hud.inv.cl}</span>
          <span>Спирт {hud.inv.al}</span>
          <span>Листя {hud.inv.lf}</span>
          <span>Мотузка {hud.inv.rp}</span>
          <span>Пір’я {hud.inv.ft}</span>
          <span>М’ясо {hud.inv.rm}</span>
          <span>Батар. {hud.inv.bat}</span>
        </div>
      </div>
    </div>
  );
}

interface BagModalProps {
  hud: HudSnapshot;
  onUse: (id: string) => void;
  onClose: () => void;
  onResume: () => void;
}

export function BagModal({ hud, onUse, onClose, onResume }: BagModalProps) {
  if (!hud.bagOpen) return null;

  const rows: { id: string; label: string; count: number; desc: string }[] = [];
  if (hud.inv.f > 0) rows.push({ id: 'food', label: 'Консерва', count: hud.inv.f, desc: '+36 ситості' });
  if (hud.inv.cm > 0) rows.push({ id: 'cmeat', label: 'Печене м’ясо', count: hud.inv.cm, desc: '+48 ситості, +12 HP' });
  if (hud.inv.rm > 0) rows.push({ id: 'rmeat', label: 'Сире м’ясо', count: hud.inv.rm, desc: '+18 ситості (ризик отруєння)' });
  if (hud.inv.med > 0) rows.push({ id: 'med', label: 'Аптечка', count: hud.inv.med, desc: '+55 здоров’я, знімає отруту' });
  if (hud.inv.hb > 0) rows.push({ id: 'hb', label: 'Цілюща мазь', count: hud.inv.hb, desc: '+35 здоров’я, знімає отруту' });
  if (hud.inv.bat > 0) rows.push({ id: 'bat', label: 'Батарейка', count: hud.inv.bat, desc: `+100% заряду ліхтарика (зараз ${Math.ceil(hud.batteryPct)}%)` });

  BERRIES.forEach((b, idx) => {
    const cnt = hud.inv.b[idx];
    if (cnt > 0) {
      const known = !!hud.knownBerries[idx];
      rows.push({
        id: `berry_${idx}`,
        label: known ? `${b.realName}${b.edible ? '' : ' (отрута)'}` : b.name,
        count: cnt,
        desc: known
          ? b.edible
            ? `+${b.hunger} ситості, +${b.thirst} води`
            : 'Отруйні ягоди'
          : 'Невідомо, чи безпечні',
      });
    }
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-md border border-[#e6dfd0]/25 bg-[#16120e]/96 p-5">
        <div className="flex items-center justify-between border-b border-[#e6dfd0]/15 pb-3">
          <h2 className="text-2xl font-semibold text-[#e6dfd0]">Рюкзак</h2>
          <button
            type="button"
            onClick={() => {
              onClose();
              onResume();
            }}
            className="flex h-8 w-8 items-center justify-center text-[#b4ab9a] hover:text-[#e6dfd0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="scroll-thin mt-3 max-h-[45vh] divide-y divide-[#e6dfd0]/12 overflow-y-auto">
          {rows.length === 0 ? (
            <p className="py-4 text-sm italic text-[#9e9686]">Їжі та ліків поки немає.</p>
          ) : (
            rows.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onUse(r.id)}
                className="flex w-full items-center justify-between gap-2 py-2.5 text-left transition-colors hover:bg-[#e6dfd0]/5"
              >
                <div>
                  <div className="text-base font-medium text-[#e6dfd0]">
                    {r.label} <span className="font-mono-num text-sm text-[#d4a353]">×{r.count}</span>
                  </div>
                  <div className="text-xs text-[#a8a090]">{r.desc}</div>
                </div>
                <span className="text-xs text-[#9fb255]">Вжити</span>
              </button>
            ))
          )}
        </div>

        <div className="mt-4 border-t border-[#e6dfd0]/15 pt-3 text-xs text-[#b5ac9b]">
          <div className="font-mono-num flex flex-wrap gap-x-3 gap-y-1">
            <span>Сира вода {hud.inv.rw}</span>
            <span>Патрони 9 мм: {hud.inv.am.p}</span>
            <span>Дробові: {hud.inv.am.s}</span>
            <span>Гвинтівкові: {hud.inv.am.r}</span>
            <span>Стріли: {hud.inv.am.a}</span>
            <span>Сигнальні: {hud.inv.am.fl}</span>
          </div>
          <div className="font-mono-num mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[#dfd3ba]">
            <span>Канібалів: {hud.kills}</span>
            <span>Мутантів: {hud.mutantKills}</span>
            <span>Звірів: {hud.animalsHunted}</span>
            <span>Спалено: {hud.bonesBurned}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeathOverlay({
  hud,
  onRestart,
}: {
  hud: HudSnapshot;
  onRestart: () => void;
}) {
  if (!hud.dead) return null;

  return (
    <div
      onClick={onRestart}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[#0d0202]/90 p-6 text-center"
    >
      <h1 className="text-5xl font-semibold tracking-wide text-[#c44535] sm:text-6xl">
        Тебе з’їли
      </h1>
      <div className="font-mono-num mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-[#d8cfc0]/85">
        <span>Днів: {hud.day}</span>
        <span>·</span>
        <span>Канібалів: {hud.kills}</span>
        <span>·</span>
        <span>Мутантів: {hud.mutantKills}</span>
        <span>·</span>
        <span>Звірів: {hud.animalsHunted}</span>
        <span>·</span>
        <span>Локацій: {hud.discoveredCount}/{hud.totalLocations}</span>
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="mt-7 border-b border-[#e6dfd0] pb-0.5 text-base text-[#e6dfd0] hover:text-[#d4a353]"
      >
        Почати знову
      </button>
    </div>
  );
}
