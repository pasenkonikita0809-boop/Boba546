export type WeaponId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
// 0: Axe / Steel Axe
// 1: Spear / Bone Spear
// 2: Machete
// 3: Bone Club
// 4: Bow
// 5: Molotov
// 6: Pistol
// 7: Shotgun
// 8: Rifle
// 9: Flare Gun

export type AmmoType = 'p' | 's' | 'r' | 'a' | 'fl';

export type RecipeCategory = 'build' | 'weapon' | 'armor' | 'survival';

export type ResourceKey =
  | 'w' // wood logs
  | 's' // stone
  | 'bn' // bones
  | 'sk' // skulls
  | 'ms' // mutant skin (creepy armor!)
  | 'cl' // cloth
  | 'al' // alcohol
  | 'lf' // leaves
  | 'bat' // flashlight battery
  | 'rp' // rope
  | 'ft' // feathers
  | 't' // torches
  | 'rw' // raw water
  | 'f' // canned food
  | 'rm' // raw meat
  | 'cm' // cooked meat
  | 'med' // medkit
  | 'hb'; // herbal salve

export type ArmorType = 'none' | 'leaf' | 'bone' | 'tactical' | 'creepy';

export interface Inventory {
  w: number;
  s: number;
  bn: number;
  sk: number;
  ms: number;
  cl: number;
  al: number;
  lf: number;
  bat: number;
  rp: number;
  ft: number;
  t: number;
  rw: number;
  f: number;
  rm: number;
  cm: number;
  med: number;
  hb: number;
  mol: number;
  sa: number;
  bsp: number;
  armorType: ArmorType;
  armorHp: number;
  armorMax: number;
  am: Record<AmmoType, number>;
  b: number[];
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  kind: 'melee' | 'bow' | 'throw' | 'gun' | 'flare';
  reach: number;
  cone: number;
  dmg: number;
  cd: number;
  stamina: number;
  ammo?: AmmoType;
  pellets?: number;
  spread?: number;
  range?: number;
  ignite?: boolean;
  chopPower?: number;
}

export interface RecipeSpec {
  id: string;
  category: RecipeCategory;
  name: string;
  desc: string;
  cost: Partial<Record<ResourceKey, number>>;
  structKind?: number;
  radius?: number;
  action: 'place' | 'craft';
}

export interface BerrySpec {
  name: string;
  realName: string;
  color: number;
  bushColor: number;
  scale: [number, number, number];
  edible: boolean;
  poisonDmg: number;
  poisonDur: number;
  hunger: number;
  thirst: number;
  single?: boolean;
}

export interface LocationDef {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  kind:
    | 'village'
    | 'cabin'
    | 'bunker'
    | 'ruins'
    | 'tower'
    | 'wreck'
    | 'cave'
    | 'sawmill'
    | 'camp'
    | 'cemetery'
    | 'cannibal'
    | 'plane';
  smoke?: boolean;
  caveId?: number;
}

export interface CompassMark {
  id: string;
  name: string;
  angle: number;
  dist: number;
  kind: LocationDef['kind'];
  discovered: boolean;
}

export type GraphicsQuality = 'high' | 'medium' | 'low';

export interface HudSnapshot {
  locked: boolean;
  started: boolean;
  dead: boolean;
  isTouch: boolean;
  sleeping: boolean;
  inCave: boolean;
  caveName: string | null;
  crouching: boolean;
  carryingCorpse: boolean;
  placing: boolean;
  placeValid: boolean;
  craftOpen: boolean;
  bagOpen: boolean;
  pauseOpen: boolean;
  muted: boolean;
  quality: GraphicsQuality;
  day: number;
  timeText: string;
  nightFactor: number;
  hp: number;
  st: number;
  hu: number;
  th: number;
  tired: boolean;
  armorType: ArmorType;
  armorHp: number;
  armorMax: number;
  poisoned: boolean;
  stealthFactor: number;
  weaponId: WeaponId;
  weaponName: string;
  weaponKind: WeaponSpec['kind'];
  ammoText: string;
  spearUses: number;
  flashOn: boolean;
  batteryPct: number;
  torchOn: boolean;
  torchPct: number;
  inv: Inventory;
  ownedWeapons: number[];
  knownBerries: Record<number, boolean>;
  prompt: string | null;
  hint: string | null;
  locationToast: { title: string; subtitle: string } | null;
  hurtOpacity: number;
  bowCharge: number;
  kills: number;
  mutantKills: number;
  bonesBurned: number;
  animalsHunted: number;
  discoveredCount: number;
  totalLocations: number;
  compass: CompassMark[];
  headingDeg: number;
  hitMarker: number;
  hasSave: boolean;
}

export interface SaveState {
  version: number;
  inv: Inventory;
  tod: number;
  day: number;
  hp: number;
  hu: number;
  th: number;
  x: number;
  z: number;
  yaw: number;
  inCaveId: number; // -1 surface, 0..2 cave index
  batteryPct?: number;
  spearUses: number;
  owned: number[];
  weapon: WeaponId;
  chests: number[];
  bushes: number[];
  knownBerries: Record<number, boolean>;
  discovered: string[];
  built: { k: number; x: number; z: number; rot: number }[];
  felled: string[];
  kills: number;
  mutantKills: number;
  bonesBurned: number;
  animalsHunted: number;
}
