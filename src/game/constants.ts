import { BerrySpec, Inventory, LocationDef, RecipeSpec, ResourceKey, WeaponSpec } from './types';

// Expanded 800x800m wilderness (>3x larger surface area!)
export const WORLD_HALF = 400;
export const CYCLE_SECONDS = 600;
export const SAVE_KEY = 'nedashky_v3';

export function createRng(initialSeed = 1337) {
  let seed = initialSeed;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export const LOCATIONS: LocationDef[] = [
  { id: 'village', name: 'Село Недашки', subtitle: 'Покинуті хати, колодязь, трактор', x: -72, z: 86, kind: 'village', smoke: true },
  { id: 'camp', name: 'Табір туристів', subtitle: 'Намети, припаси, тканина', x: 68, z: -56, kind: 'camp', smoke: true },
  { id: 'plane', name: 'Уламки літака', subtitle: 'Місце аварії серед сосен', x: 145, z: -135, kind: 'plane', smoke: true },
  { id: 'cabin', name: 'Хатина мисливця', subtitle: 'Старий зруб на півдні', x: 62, z: 220, kind: 'cabin' },
  { id: 'bunker', name: 'Бункер РЛС', subtitle: 'Бетонне укриття в глухомані', x: -255, z: 82, kind: 'bunker' },
  { id: 'ruins', name: 'Руїни церкви', subtitle: 'Обвалені мури на пагорбі', x: 185, z: 245, kind: 'ruins' },
  { id: 'tower', name: 'Сторожова вишка', subtitle: 'Оглядова вежа лісника', x: -48, z: -248, kind: 'tower' },
  { id: 'wreck', name: 'Закинута вантажівка', subtitle: 'Іржавий УАЗ у заростях', x: 278, z: 148, kind: 'wreck' },
  { id: 'sawmill', name: 'Стара лісопилка', subtitle: 'Склад колод та верстат', x: -215, z: -48, kind: 'sawmill' },
  { id: 'cemetery', name: 'Лісовий цвинтар', subtitle: 'Занедбані хрести та кістки', x: 118, z: -225, kind: 'cemetery' },
  { id: 'cannibal_east', name: 'Капище племені', subtitle: 'Халабуди з кісток і черепів', x: 215, z: 36, kind: 'cannibal', smoke: true },
  { id: 'cannibal_west', name: 'Чорне поселення', subtitle: 'Табір вождя у північних хащах', x: -195, z: 210, kind: 'cannibal', smoke: true },
  { id: 'cave_east', name: 'Печера 1: Східні штольні', subtitle: 'Глибокий вхід у підземелля', x: 245, z: -85, kind: 'cave', caveId: 0 },
  { id: 'cave_nw', name: 'Печера 2: Північна безодня', subtitle: 'Склеп мутантів під скелями', x: -228, z: -232, kind: 'cave', caveId: 1 },
  { id: 'cave_south', name: 'Печера 3: Кістяний лабіринт', subtitle: 'Найглибше лігво тварюк', x: -64, z: 292, kind: 'cave', caveId: 2 },
];

// Organic dirt paths across the wilderness
const TRAIL_SEGMENTS: [number, number, number, number][] = [
  [0, 0, -72, 86],
  [0, 0, 68, -56],
  [-72, 86, 62, 220],
  [-72, 86, -255, 82],
  [68, -56, 145, -135],
  [68, -56, 215, 36],
  [0, 0, -48, -248],
  [62, 220, 185, 245],
  [-72, 86, -215, -48],
  [215, 36, 245, -85],
];

export function trailFactor(x: number, z: number): number {
  let minD = 999;
  for (let i = 0; i < TRAIL_SEGMENTS.length; i++) {
    const [x1, z1, x2, z2] = TRAIL_SEGMENTS[i];
    const vx = x2 - x1;
    const vz = z2 - z1;
    const len2 = vx * vx + vz * vz;
    let t = ((x - x1) * vx + (z - z1) * vz) / len2;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (x1 + vx * t), z - (z1 + vz * t));
    if (d < minD) minD = d;
  }
  if (minD > 4.6) return 0;
  return Math.max(0, 1 - minD / 4.6);
}

export function getTerrainHeight(x: number, z: number): number {
  let h =
    Math.sin(x * 0.015) * Math.cos(z * 0.014) * 5.2 +
    Math.sin(x * 0.042 + z * 0.025) * 1.65 +
    Math.cos(z * 0.075) * 0.65;

  // Natural perimeter ridge framing the huge valley
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge > WORLD_HALF - 40) {
    const t = Math.min(1, (edge - (WORLD_HALF - 40)) / 42);
    h += t * t * 18;
  }

  for (let i = 0; i < LOCATIONS.length; i++) {
    const loc = LOCATIONS[i];
    const r = loc.kind === 'village' ? 28 : loc.kind === 'cave' ? 14 : 15;
    const d = Math.hypot(x - loc.x, z - loc.z);
    if (d < r) {
      const baseH =
        Math.sin(loc.x * 0.015) * Math.cos(loc.z * 0.014) * 5.2 +
        Math.sin(loc.x * 0.042 + loc.z * 0.025) * 1.65 +
        Math.cos(loc.z * 0.075) * 0.65;
      const w = 1 - d / r;
      const smooth = w * w * (3 - 2 * w);
      h = h * (1 - smooth * 0.85) + baseH * (smooth * 0.85);
    }
  }

  const sd = Math.hypot(x, z);
  if (sd < 12) {
    const w = 1 - sd / 12;
    h *= 1 - w * w * 0.75;
  }
  return h;
}

// Leaner, harder starter inventory
export function createInitialInventory(): Inventory {
  return {
    w: 1,
    s: 0,
    bn: 0,
    sk: 0,
    ms: 0,
    cl: 1,
    al: 0,
    lf: 2,
    bat: 1,
    rp: 0,
    ft: 1,
    t: 1,
    rw: 0,
    f: 0,
    rm: 0,
    cm: 0,
    med: 0,
    hb: 0,
    mol: 0,
    sa: 0,
    bsp: 0,
    armorType: 'none',
    armorHp: 0,
    armorMax: 0,
    am: { p: 0, s: 0, r: 0, a: 0, fl: 0 },
    b: [0, 0, 0, 0, 0, 0],
  };
}

export const RESOURCE_LABELS: Record<ResourceKey, string> = {
  w: 'Дрова',
  s: 'Камінь',
  bn: 'Кістки',
  sk: 'Череп',
  ms: 'Шкура мутанта',
  cl: 'Тканина',
  al: 'Спирт',
  lf: 'Листя',
  bat: 'Батарейка',
  rp: 'Мотузка',
  ft: 'Пір’я',
  t: 'Факели',
  rw: 'Сира вода',
  f: 'Консерва',
  rm: 'Сире м’ясо',
  cm: 'Печене м’ясо',
  med: 'Аптечка',
  hb: 'Мазь',
};

export const AMMO_LABELS: Record<string, string> = {
  p: 'Патрони 9 мм',
  s: 'Дробові набої',
  r: 'Гвинтівкові набої',
  a: 'Стріли',
  fl: 'Сигнальні набої',
};

export const WEAPONS: WeaponSpec[] = [
  { id: 0, name: 'Сокира', shortName: 'Сокира', kind: 'melee', reach: 3.1, cone: 0.45, dmg: 1.0, cd: 0.56, stamina: 14, chopPower: 1 },
  { id: 1, name: 'Спис', shortName: 'Спис', kind: 'melee', reach: 4.5, cone: 0.65, dmg: 1.8, cd: 0.58, stamina: 15 },
  { id: 2, name: 'Мачете', shortName: 'Мачете', kind: 'melee', reach: 3.2, cone: 0.42, dmg: 2.1, cd: 0.36, stamina: 10, chopPower: 0.5 },
  { id: 3, name: 'Кістяна дубина', shortName: 'Дубина', kind: 'melee', reach: 3.4, cone: 0.42, dmg: 2.8, cd: 0.66, stamina: 18, chopPower: 0.6 },
  { id: 4, name: 'Мисливський лук', shortName: 'Лук', kind: 'bow', reach: 0, cone: 0, dmg: 3.2, cd: 0.5, stamina: 12, ammo: 'a', range: 105 },
  { id: 5, name: 'Коктейль Молотова', shortName: 'Молотов', kind: 'throw', reach: 0, cone: 0, dmg: 1.5, cd: 0.8, stamina: 10, ignite: true },
  { id: 6, name: 'Пістолет ПМ', shortName: 'Пістолет', kind: 'gun', reach: 0, cone: 0, dmg: 2.5, cd: 0.34, stamina: 0, ammo: 'p', pellets: 1, spread: 0.014, range: 70 },
  { id: 7, name: 'Дробовик ТОЗ', shortName: 'Дробовик', kind: 'gun', reach: 0, cone: 0, dmg: 2.0, cd: 1.0, stamina: 0, ammo: 's', pellets: 6, spread: 0.08, range: 32 },
  { id: 8, name: 'Гвинтівка', shortName: 'Гвинтівка', kind: 'gun', reach: 0, cone: 0, dmg: 4.8, cd: 0.92, stamina: 0, ammo: 'r', pellets: 1, spread: 0.004, range: 150 },
  { id: 9, name: 'Ракетниця', shortName: 'Ракетниця', kind: 'flare', reach: 0, cone: 0, dmg: 2.2, cd: 1.2, stamina: 0, ammo: 'fl', range: 80, ignite: true },
];

// Harder survival: edible berries give barely anything (+2 hunger, +2 thirst!) so hunting is mandatory!
export const BERRIES: BerrySpec[] = [
  { name: 'Дрібні сині ягоди', realName: 'Чорниця', color: 0x2c3f99, bushColor: 0x3b592c, scale: [1.0, 0.72, 1.0], edible: true, poisonDmg: 0, poisonDur: 0, hunger: 2, thirst: 2 },
  { name: 'Червоні грона', realName: 'Малина', color: 0xc92638, bushColor: 0x4c6b2d, scale: [0.85, 1.32, 0.85], edible: true, poisonDmg: 0, poisonDur: 0, hunger: 2, thirst: 2 },
  { name: 'Темні колючі ягоди', realName: 'Ожина', color: 0x2b1236, bushColor: 0x304c24, scale: [1.3, 0.85, 1.3], edible: true, poisonDmg: 0, poisonDur: 0, hunger: 2, thirst: 3 },
  { name: 'Червоні ягоди на стеблі', realName: 'Вовче лико', color: 0xe63622, bushColor: 0x675833, scale: [0.68, 0.62, 0.68], edible: false, poisonDmg: 2.5, poisonDur: 14, hunger: 0, thirst: 0 },
  { name: 'Одинока чорна ягода', realName: 'Вороняче око', color: 0x101018, bushColor: 0x396b34, scale: [0.9, 0.34, 0.9], edible: false, poisonDmg: 3.4, poisonDur: 16, hunger: 0, thirst: 0, single: true },
  { name: 'Червоні овальні ягоди', realName: 'Паслін солодко-гіркий', color: 0xd94e2f, bushColor: 0x484d37, scale: [0.92, 0.92, 0.92], edible: false, poisonDmg: 1.8, poisonDur: 12, hunger: 0, thirst: 0 },
];

export const RECIPES: RecipeSpec[] = [
  // Будівництво
  { id: 'campfire', category: 'build', name: 'Багаття', desc: 'Гріє, смажить м’ясо, кип’ятить воду та палить трупи.', cost: { w: 4, s: 2 }, structKind: 0, radius: 1.4, action: 'place' },
  { id: 'bonfire', category: 'build', name: 'Велике вогнище', desc: 'Яскравіше світло, швидко спалює тіла на кістки.', cost: { w: 8, s: 3, lf: 4 }, structKind: 1, radius: 2.0, action: 'place' },
  { id: 'palisade', category: 'build', name: 'Частокіл', desc: 'Захисна стіна з загострених колод.', cost: { w: 4 }, structKind: 2, radius: 1.8, action: 'place' },
  { id: 'shelter', category: 'build', name: 'Притулок', desc: 'Дозволяє спати вночі та зберігати гру.', cost: { w: 8, lf: 4 }, structKind: 3, radius: 2.4, action: 'place' },
  { id: 'spike_trap', category: 'build', name: 'Пастка з кілками', desc: 'Завдає сильного урону канібалам і мутантам.', cost: { w: 5, s: 2, rp: 1 }, structKind: 4, radius: 1.7, action: 'place' },
  { id: 'rain_collector', category: 'build', name: 'Збірник води', desc: 'Накопичує чисту питну воду.', cost: { w: 3, s: 2, cl: 2 }, structKind: 5, radius: 1.4, action: 'place' },
  { id: 'skull_totem', category: 'build', name: 'Тотем з черепів', desc: 'Відлякує патрулі канібалів біля табору.', cost: { w: 2, bn: 4, sk: 1 }, structKind: 7, radius: 1.1, action: 'place' },

  // Зброя
  { id: 'torch', category: 'weapon', name: 'Факел', desc: 'Безкінечне м’яке світло навколо тебе (T) та підпал трупів.', cost: { w: 1, cl: 1 }, action: 'craft' },
  { id: 'spear', category: 'weapon', name: 'Саморобний спис', desc: 'Зручний для полювання на звірів і бою.', cost: { w: 2, s: 1 }, action: 'craft' },
  { id: 'bone_spear', category: 'weapon', name: 'Кістяний спис', desc: 'Посилений спис із високим уроном і міцністю.', cost: { w: 2, bn: 4, cl: 2 }, action: 'craft' },
  { id: 'bone_club', category: 'weapon', name: 'Кістяна дубина', desc: 'Важка зброя з черепом, сильно відкидає ворогів.', cost: { w: 1, bn: 5, sk: 1, rp: 1 }, action: 'craft' },
  { id: 'bow', category: 'weapon', name: 'Мисливський лук', desc: 'Тихе полювання на зайців, оленів і кабанів.', cost: { w: 2, cl: 1, rp: 1 }, action: 'craft' },
  { id: 'arrows', category: 'weapon', name: 'Стріли ×5', desc: 'Боєприпаси для лука.', cost: { w: 1, ft: 2 }, action: 'craft' },
  { id: 'molotov', category: 'weapon', name: 'Коктейль Молотова', desc: 'Ефективний проти мутантів і для спалення трупів.', cost: { al: 1, cl: 1 }, action: 'craft' },

  // Броня
  { id: 'leaf_armor', category: 'armor', name: 'Листяна броня', desc: 'Маскування в лісі: зменшує помітність (+30 захисту).', cost: { lf: 6, cl: 2 }, action: 'craft' },
  { id: 'bone_armor', category: 'armor', name: 'Кістяна броня', desc: 'З кісток спалених канібалів (+85 захисту).', cost: { bn: 6, cl: 3 }, action: 'craft' },
  { id: 'creepy_armor', category: 'armor', name: 'Моторошна броня', desc: 'Зі шкури печерних мутантів (+140 захисту, як у The Forest).', cost: { ms: 1, cl: 2 }, action: 'craft' },

  // Виживання
  { id: 'rope', category: 'survival', name: 'Мотузка', desc: 'Скручується з тканини.', cost: { cl: 3 }, action: 'craft' },
  { id: 'herbal', category: 'survival', name: 'Цілюща мазь', desc: 'Зупиняє отруту і відновлює +35 здоров’я.', cost: { lf: 3, cl: 1 }, action: 'craft' },
  { id: 'cook_meat', category: 'survival', name: 'Посмажити м’ясо', desc: 'Готує сире м’ясо на багатті (+46 ситості).', cost: { rm: 1 }, action: 'craft' },
];
