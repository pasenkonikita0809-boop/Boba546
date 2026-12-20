import * as THREE from 'three';
import { addMesh, addSkull, MaterialLib, MutantKind } from './models';
import { getTerrainHeight } from './constants';

export interface CaveCollider {
  x: number;
  z: number;
  r: number;
  wall?: boolean;
}

export interface CaveLootEntry {
  kind: 'own' | 'ammo' | 'inv' | 'flag' | 'armor';
  key: string | number;
  amount?: number;
}

export interface CaveChestSpawn {
  x: number;
  z: number;
  rot: number;
  tier: 1 | 2 | 3;
  loot: CaveLootEntry[];
}

export interface CaveItemSpawn {
  kind: 'w' | 's' | 'f' | 'm' | 'bn' | 'sk' | 'cl' | 'al' | 'lf' | 'bat' | 'rp' | 'ft' | 'rm' | 'med';
  x: number;
  z: number;
}

export interface CaveEnemySpawn {
  x: number;
  z: number;
  variant: 'crawler' | 'chief';
  count: number;
}

export interface CaveMutantSpawn {
  x: number;
  z: number;
  kind: MutantKind;
}

export interface CaveDef {
  id: number;
  name: string;
  subtitle: string;
  originX: number;
  originZ: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  exitX: number;
  exitZ: number;
  surfaceX: number;
  surfaceZ: number;
  surfaceOutX: number;
  surfaceOutZ: number;
  group: THREE.Group;
  chests: CaveChestSpawn[];
  items: CaveItemSpawn[];
  enemies: CaveEnemySpawn[];
  mutants: CaveMutantSpawn[];
  lights: { light: THREE.PointLight; base: number; phase: number }[];
}

interface RoomDef {
  x: number; // local x
  z: number; // local z
  rx: number; // radius x
  rz: number; // radius z
  ceil: number; // ceiling height
  pool?: boolean;
  camp?: boolean;
  bonePit?: boolean;
  altar?: boolean;
  lantern?: boolean;
}

interface TunnelDef {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  ceil: number;
}

interface CaveBlueprint {
  id: number;
  name: string;
  subtitle: string;
  rooms: RoomDef[];
  tunnels: TunnelDef[];
  spawnRoom: number;
  chests: { room: number; ox: number; oz: number; rot: number; tier: 1 | 2 | 3; loot: CaveLootEntry[] }[];
  items: { room: number; ox: number; oz: number; kind: CaveItemSpawn['kind'] }[];
  enemies: { room: number; ox: number; oz: number; variant: 'crawler' | 'chief'; count: number }[];
  mutants: { room: number; ox: number; oz: number; kind: MutantKind }[];
}

const CAVE_BLUEPRINTS: CaveBlueprint[] = [
  // Cave 0: Східні штольні — winding mine-cave with flooded pool, Machete, Shotgun, Flare Gun, Armsy
  {
    id: 0,
    name: 'Східні штольні',
    subtitle: 'Вологі ходи, підземне озеро і лігво Рукача',
    spawnRoom: 0,
    rooms: [
      { x: 0, z: 0, rx: 9, rz: 9, ceil: 6.2, lantern: true }, // Entrance chamber
      { x: -24, z: -26, rx: 12, rz: 10, ceil: 6.6, camp: true, lantern: true }, // Explorer camp
      { x: 24, z: -30, rx: 13, rz: 12, ceil: 7.4, pool: true }, // Subterranean pool
      { x: 6, z: -64, rx: 14, rz: 13, ceil: 8.2, bonePit: true, lantern: true }, // Deep mutant chamber
    ],
    tunnels: [
      { x1: 0, z1: -5, x2: -20, z2: -20, width: 5.4, ceil: 4.4 },
      { x1: 3, z1: -5, x2: 20, z2: -24, width: 5.2, ceil: 4.5 },
      { x1: -16, z1: -32, x2: 14, z2: -32, width: 4.8, ceil: 4.1 },
      { x1: -18, z1: -33, x2: -2, z2: -56, width: 5.0, ceil: 4.6 },
      { x1: 22, z1: -38, x2: 12, z2: -56, width: 5.2, ceil: 4.8 },
    ],
    chests: [
      {
        room: 1,
        ox: -4,
        oz: -3,
        rot: 0.4,
        tier: 2,
        loot: [
          { kind: 'own', key: 2 }, // Machete!
          { kind: 'inv', key: 'cl', amount: 4 },
          { kind: 'inv', key: 'al', amount: 2 },
          { kind: 'inv', key: 'med', amount: 1 },
        ],
      },
      {
        room: 2,
        ox: 7,
        oz: -5,
        rot: -0.9,
        tier: 2,
        loot: [
          { kind: 'own', key: 9 }, // Flare Gun!
          { kind: 'ammo', key: 'fl', amount: 6 },
          { kind: 'inv', key: 'rp', amount: 2 },
          { kind: 'inv', key: 'f', amount: 2 },
        ],
      },
      {
        room: 3,
        ox: 0,
        oz: -7,
        rot: 0,
        tier: 3,
        loot: [
          { kind: 'own', key: 7 }, // Shotgun!
          { kind: 'ammo', key: 's', amount: 14 },
          { kind: 'inv', key: 'med', amount: 2 },
          { kind: 'inv', key: 'al', amount: 2 },
        ],
      },
    ],
    items: [
      { room: 0, ox: -3, oz: -4, kind: 'cl' },
      { room: 0, ox: 3, oz: -3, kind: 'w' },
      { room: 1, ox: 0, oz: -4, kind: 'bat' },
      { room: 1, ox: 3, oz: 2, kind: 'al' },
      { room: 1, ox: -2, oz: 4, kind: 'rp' },
      { room: 2, ox: -5, oz: 3, kind: 'bn' },
      { room: 2, ox: 4, oz: 4, kind: 'sk' },
      { room: 3, ox: -6, oz: -2, kind: 'bn' },
      { room: 3, ox: 6, oz: -1, kind: 'sk' },
      { room: 3, ox: -4, oz: 4, kind: 'med' },
    ],
    enemies: [
      { room: 1, ox: 4, oz: -2, variant: 'crawler', count: 2 },
      { room: 2, ox: -2, oz: 1, variant: 'crawler', count: 2 },
    ],
    mutants: [
      { room: 3, ox: 0, oz: 0, kind: 'armsy' },
    ],
  },

  // Cave 1: Північна безодня — huge pale cavern with Virginia & Armsy, Rifle + Tactical Armor
  {
    id: 1,
    name: 'Північна безодня',
    subtitle: 'Павутина кісток і глибокий склеп мутантів',
    spawnRoom: 0,
    rooms: [
      { x: 0, z: 0, rx: 9, rz: 9, ceil: 6.4, lantern: true }, // Entry
      { x: 2, z: -30, rx: 12, rz: 11, ceil: 6.8, bonePit: true }, // Upper junction
      { x: -32, z: -48, rx: 13, rz: 12, ceil: 7.4, pool: true, lantern: true }, // West cistern
      { x: 34, z: -52, rx: 12, rz: 11, ceil: 7.2, camp: true, lantern: true }, // East dead camp
      { x: 0, z: -84, rx: 16, rz: 15, ceil: 9.0, altar: true, lantern: true }, // Deep Vault
    ],
    tunnels: [
      { x1: 0, z1: -6, x2: 2, z2: -22, width: 5.2, ceil: 4.5 },
      { x1: -6, z1: -32, x2: -24, z2: -44, width: 5.0, ceil: 4.4 },
      { x1: 10, z1: -32, x2: 26, z2: -47, width: 5.0, ceil: 4.4 },
      { x1: -24, z1: -56, x2: -8, z2: -76, width: 5.4, ceil: 4.8 },
      { x1: 26, z1: -59, x2: 8, z2: -76, width: 5.4, ceil: 4.8 },
      { x1: 2, z1: -38, x2: 0, z2: -72, width: 4.8, ceil: 4.3 },
    ],
    chests: [
      {
        room: 2,
        ox: -5,
        oz: -4,
        rot: 0.6,
        tier: 2,
        loot: [
          { kind: 'inv', key: 'med', amount: 2 },
          { kind: 'ammo', key: 'r', amount: 10 },
          { kind: 'ammo', key: 'p', amount: 12 },
          { kind: 'inv', key: 'al', amount: 2 },
        ],
      },
      {
        room: 3,
        ox: 4,
        oz: -3,
        rot: -0.5,
        tier: 3,
        loot: [
          { kind: 'armor', key: 'tactical' },
          { kind: 'inv', key: 'rp', amount: 3 },
          { kind: 'inv', key: 'cl', amount: 5 },
          { kind: 'ammo', key: 's', amount: 8 },
        ],
      },
      {
        room: 4,
        ox: 0,
        oz: -8,
        rot: 0,
        tier: 3,
        loot: [
          { kind: 'own', key: 8 }, // Rifle!
          { kind: 'ammo', key: 'r', amount: 16 },
          { kind: 'inv', key: 'med', amount: 2 },
          { kind: 'ammo', key: 'fl', amount: 5 },
        ],
      },
    ],
    items: [
      { room: 0, ox: 2, oz: -4, kind: 'cl' },
      { room: 2, ox: -2, oz: 3, kind: 'bat' },
      { room: 1, ox: -5, oz: 2, kind: 'bn' },
      { room: 1, ox: 5, oz: -3, kind: 'sk' },
      { room: 2, ox: 4, oz: 4, kind: 'al' },
      { room: 3, ox: -4, oz: 3, kind: 'f' },
      { room: 4, ox: -8, oz: -2, kind: 'bn' },
      { room: 4, ox: 8, oz: 1, kind: 'sk' },
      { room: 4, ox: 0, oz: 6, kind: 'med' },
    ],
    enemies: [
      { room: 1, ox: 0, oz: 0, variant: 'crawler', count: 2 },
      { room: 3, ox: -2, oz: -2, variant: 'chief', count: 1 },
      { room: 3, ox: 3, oz: 2, variant: 'crawler', count: 1 },
    ],
    mutants: [
      { room: 2, ox: 2, oz: -2, kind: 'armsy' },
      { room: 4, ox: 0, oz: -1, kind: 'virginia' },
    ],
  },

  // Cave 2: Кістяний лабіринт — deepest, scariest cave with Brute, Virginia & Armsy, Steel Axe + high ammo
  {
    id: 2,
    name: 'Кістяний лабіринт',
    subtitle: 'Найглибше лігво тварюк під селом',
    spawnRoom: 0,
    rooms: [
      { x: 0, z: 0, rx: 9, rz: 9, ceil: 6.2, lantern: true }, // Entry
      { x: -26, z: -20, rx: 11, rz: 10, ceil: 6.5, bonePit: true }, // West gallery
      { x: -22, z: -56, rx: 13, rz: 12, ceil: 7.4, camp: true, lantern: true }, // Lost expedition
      { x: 24, z: -38, rx: 14, rz: 12, ceil: 7.8, pool: true }, // Dark lake
      { x: 4, z: -92, rx: 17, rz: 16, ceil: 9.4, altar: true, bonePit: true, lantern: true }, // Heart of Darkness
    ],
    tunnels: [
      { x1: -5, z1: -5, x2: -21, z2: -15, width: 5.0, ceil: 4.3 },
      { x1: -26, z1: -27, x2: -23, z2: -48, width: 5.2, ceil: 4.4 },
      { x1: 5, z1: -4, x2: 19, z2: -31, width: 5.0, ceil: 4.4 },
      { x1: -14, z1: -56, x2: 14, z2: -42, width: 4.8, ceil: 4.2 },
      { x1: -16, z1: -64, x2: -4, z2: -82, width: 5.4, ceil: 4.8 },
      { x1: 20, z1: -48, x2: 12, z2: -82, width: 5.4, ceil: 4.8 },
    ],
    chests: [
      {
        room: 2,
        ox: -5,
        oz: -3,
        rot: 0.3,
        tier: 3,
        loot: [
          { kind: 'flag', key: 'sa' }, // Steel Axe!
          { kind: 'inv', key: 'med', amount: 2 },
          { kind: 'ammo', key: 's', amount: 12 },
          { kind: 'inv', key: 'al', amount: 2 },
        ],
      },
      {
        room: 3,
        ox: 7,
        oz: -4,
        rot: -0.7,
        tier: 2,
        loot: [
          { kind: 'ammo', key: 'r', amount: 14 },
          { kind: 'ammo', key: 'fl', amount: 6 },
          { kind: 'inv', key: 'cl', amount: 5 },
          { kind: 'inv', key: 'rp', amount: 2 },
        ],
      },
      {
        room: 4,
        ox: 0,
        oz: -9,
        rot: 0,
        tier: 3,
        loot: [
          { kind: 'own', key: 7 }, // Shotgun backup
          { kind: 'own', key: 8 }, // Rifle backup
          { kind: 'armor', key: 'tactical' },
          { kind: 'ammo', key: 'r', amount: 12 },
          { kind: 'ammo', key: 's', amount: 10 },
          { kind: 'inv', key: 'med', amount: 3 },
        ],
      },
    ],
    items: [
      { room: 0, ox: -3, oz: -3, kind: 'bn' },
      { room: 2, ox: -3, oz: -2, kind: 'bat' },
      { room: 1, ox: 2, oz: 3, kind: 'sk' },
      { room: 1, ox: -4, oz: -2, kind: 'bn' },
      { room: 2, ox: 4, oz: 2, kind: 'al' },
      { room: 3, ox: -6, oz: 1, kind: 'rp' },
      { room: 4, ox: -9, oz: 0, kind: 'sk' },
      { room: 4, ox: 9, oz: 0, kind: 'bn' },
      { room: 4, ox: -5, oz: -6, kind: 'med' },
    ],
    enemies: [
      { room: 1, ox: 0, oz: 0, variant: 'crawler', count: 2 },
      { room: 2, ox: 3, oz: -2, variant: 'chief', count: 1 },
    ],
    mutants: [
      { room: 3, ox: 0, oz: 0, kind: 'virginia' },
      { room: 4, ox: -4, oz: -2, kind: 'brute' },
      { room: 4, ox: 5, oz: 1, kind: 'armsy' },
    ],
  },
];

function distToSegment(x: number, z: number, t: TunnelDef): number {
  const vx = t.x2 - t.x1;
  const vz = t.z2 - t.z1;
  const len2 = vx * vx + vz * vz;
  if (len2 <= 0.0001) return Math.hypot(x - t.x1, z - t.z1);
  let u = ((x - t.x1) * vx + (z - t.z1) * vz) / len2;
  u = Math.max(0, Math.min(1, u));
  return Math.hypot(x - (t.x1 + vx * u), z - (t.z1 + vz * u));
}

function pointInsideAnyCarved(x: number, z: number, rooms: RoomDef[], tunnels: TunnelDef[], pad = 0): boolean {
  for (const r of rooms) {
    const rx = Math.max(0.5, r.rx - pad);
    const rz = Math.max(0.5, r.rz - pad);
    const dx = (x - r.x) / rx;
    const dz = (z - r.z) / rz;
    if (dx * dx + dz * dz <= 1) return true;
  }
  for (const t of tunnels) {
    if (distToSegment(x, z, t) <= t.width * 0.5 - pad) return true;
  }
  return false;
}

function pointNearAnyTunnel(x: number, z: number, tunnels: TunnelDef[], margin: number, ignore?: TunnelDef): boolean {
  for (const t of tunnels) {
    if (ignore && t === ignore) continue;
    if (distToSegment(x, z, t) < t.width * 0.5 + margin) return true;
  }
  return false;
}

/**
 * Carves clean arch openings out of a room's BackSide dome mesh wherever a
 * tunnel exits the room, preventing one-way invisible walls across doorways.
 */
function buildCarvedRoomDome(r: RoomDef, tunnels: TunnelDef[], mat: THREE.Material): THREE.Mesh {
  const domeGeo = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.54);
  domeGeo.scale(r.rx + 2.6, r.ceil, r.rz + 2.6);

  const pos = domeGeo.getAttribute('position') as THREE.BufferAttribute;
  const idx = domeGeo.getIndex();
  if (idx) {
    const oldIdx = idx.array;
    const kept: number[] = [];
    for (let i = 0; i < oldIdx.length; i += 3) {
      const a = oldIdx[i];
      const b = oldIdx[i + 1];
      const c = oldIdx[i + 2];
      const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3 + r.x;
      const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3 + r.z;

      let cut = false;
      for (const t of tunnels) {
        if (cy <= t.ceil + 0.25 && distToSegment(cx, cz, t) <= t.width * 0.5 + 1.45) {
          cut = true;
          break;
        }
      }
      if (!cut) kept.push(a, b, c);
    }
    domeGeo.setIndex(kept);
  }

  const domeMat = mat.clone() as THREE.MeshStandardMaterial;
  domeMat.side = THREE.BackSide;
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.set(r.x, 0, r.z);
  return dome;
}

export function buildAllCaves(
  scene: THREE.Scene,
  mats: MaterialLib,
  surfaceEntrances: { caveId: number; x: number; z: number }[],
  rng: () => number
): { caves: CaveDef[]; caveColliders: CaveCollider[] } {
  const caves: CaveDef[] = [];
  const caveColliders: CaveCollider[] = [];
  const rnd = (a: number, b: number) => a + rng() * (b - a);

  const rockMatDark = new THREE.MeshStandardMaterial({
    color: 0x262422,
    roughness: 0.96,
    metalness: 0.04,
    flatShading: true,
  });
  const rockMatWall = new THREE.MeshStandardMaterial({
    color: 0x35312c,
    roughness: 0.94,
    metalness: 0.03,
    flatShading: true,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x2e2a25,
    roughness: 0.96,
    metalness: 0.02,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0b1f29,
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.88,
  });

  for (const bp of CAVE_BLUEPRINTS) {
    const surface = surfaceEntrances.find((s) => s.caveId === bp.id) || { caveId: bp.id, x: 0, z: 0 };
    const outAngle = Math.atan2(-surface.x, -surface.z);
    const surfaceOutX = surface.x + Math.sin(outAngle) * 7.8;
    const surfaceOutZ = surface.z + Math.cos(outAngle) * 7.8;

    const originX = 1400 + bp.id * 380;
    const originZ = 1400;
    const g = new THREE.Group();
    g.position.set(originX, 0, originZ);
    g.visible = false; // Hidden while on surface or in another cave!
    scene.add(g);

    const lights: { light: THREE.PointLight; base: number; phase: number }[] = [];

    // 1. Build rooms (floor, enclosing ceiling, rock perimeter walls, props)
    for (let ri = 0; ri < bp.rooms.length; ri++) {
      const r = bp.rooms[ri];

      // Floor disc
      const flGeo = new THREE.CylinderGeometry(1, 1, 0.4, 18);
      flGeo.scale(r.rx + 2.2, 1, r.rz + 2.2);
      addMesh(flGeo, floorMat, r.x, -0.2, r.z, g);

      // Dome ceiling with carved openings where tunnels exit (no one-way wall blocking passages!)
      const dome = buildCarvedRoomDome(r, bp.tunnels, rockMatDark);
      g.add(dome);

      // Hanging stalactites near upper ceiling edges
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + rnd(-0.2, 0.2);
        const rad = rnd(0.35, 0.72);
        const sx = r.x + Math.cos(a) * r.rx * rad;
        const sz = r.z + Math.sin(a) * r.rz * rad;
        const sh = rnd(1.4, 2.6);
        const stal = addMesh(new THREE.ConeGeometry(rnd(0.28, 0.55), sh, 5), rockMatWall, sx, r.ceil * 0.8 - sh * 0.35, sz, g);
        stal.rotation.x = Math.PI;
      }

      // Perimeter rock walls & colliders (keep boulders strictly clear of every tunnel corridor)
      const segs = Math.max(24, Math.round((r.rx + r.rz) * 1.9));
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const br = rnd(1.85, 2.75);
        const lx = r.x + Math.cos(a) * (r.rx + br * 0.52);
        const lz = r.z + Math.sin(a) * (r.rz + br * 0.52);
        if (pointNearAnyTunnel(lx, lz, bp.tunnels, br * 0.92)) continue;
        const m = addMesh(new THREE.IcosahedronGeometry(br, 0), i % 2 === 0 ? rockMatWall : rockMatDark, lx, r.ceil * 0.38, lz, g);
        m.scale.set(1.0, r.ceil * 0.42, 1.0);
        m.rotation.set(rnd(0, 3), rnd(0, 3), 0);
        caveColliders.push({ x: originX + lx, z: originZ + lz, r: br * 0.9, wall: true });
      }

      // Special room dressing
      if (r.pool) {
        const pg = new THREE.CircleGeometry(Math.min(r.rx, r.rz) * 0.56, 16);
        pg.rotateX(-Math.PI / 2);
        addMesh(pg, waterMat, r.x, 0.05, r.z, g);
      }

      if (r.camp) {
        const tent = new THREE.Group();
        tent.position.set(r.x + 2.8, 0, r.z + 2.2);
        tent.rotation.y = 0.7;
        const body = addMesh(new THREE.ConeGeometry(1.6, 1.8, 4), mats.canvasBlue, 0, 0.9, 0, tent);
        body.rotation.y = Math.PI / 4;
        body.scale.set(1.1, 1, 1.3);
        g.add(tent);
        caveColliders.push({ x: originX + r.x + 2.8, z: originZ + r.z + 2.2, r: 1.2, wall: true });
        // Dim dying campfire
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          addMesh(new THREE.DodecahedronGeometry(0.16, 0), mats.darkRock, r.x + Math.cos(a) * 0.6, 0.1, r.z + Math.sin(a) * 0.6, g);
        }
        const ember = new THREE.PointLight(0xff6b22, 1.2, 12, 1.4);
        ember.position.set(r.x, 0.8, r.z);
        g.add(ember);
        lights.push({ light: ember, base: 1.2, phase: rnd(0, 6.28) });
      }

      if (r.bonePit) {
        for (let i = 0; i < 16; i++) {
          const bx = r.x + rnd(-r.rx * 0.55, r.rx * 0.55);
          const bz = r.z + rnd(-r.rz * 0.55, r.rz * 0.55);
          const bone = addMesh(new THREE.CylinderGeometry(0.04, 0.05, rnd(0.55, 1.1), 5), mats.bone, bx, 0.1, bz, g);
          bone.rotation.set(1.52, rnd(0, 3.14), 0);
        }
        for (let i = 0; i < 7; i++) {
          addSkull(mats, r.x + rnd(-r.rx * 0.5, r.rx * 0.5), 0.14, r.z + rnd(-r.rz * 0.5, r.rz * 0.5), g, rnd(0.8, 1.15));
        }
      }

      if (r.altar) {
        addMesh(new THREE.BoxGeometry(3.2, 0.9, 2.0), rockMatWall, r.x, 0.45, r.z - 5.5, g);
        for (const sx of [-1.2, 1.2]) {
          addSkull(mats, r.x + sx, 1.05, r.z - 5.5, g, 1.0);
        }
      }

      if (r.lantern) {
        const lx = r.x + (ri === 0 ? 0 : rnd(-2, 2));
        const lz = r.z + (ri === 0 ? 2.5 : rnd(-2, 2));
        addMesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 4), mats.darkWood, lx, r.ceil * 0.72, lz, g);
        addSkull(mats, lx, r.ceil * 0.72 - 1.15, lz, g, 1.1);
        const fl = addMesh(new THREE.ConeGeometry(0.14, 0.36, 5), mats.fireOuter, lx, r.ceil * 0.72 - 0.9, lz, g);
        fl.visible = true;
        const li = new THREE.PointLight(0xff7728, ri === 0 ? 2.1 : 1.5, ri === 0 ? 18 : 16, 1.35);
        li.position.set(lx, r.ceil * 0.72 - 0.85, lz);
        g.add(li);
        lights.push({ light: li, base: ri === 0 ? 2.1 : 1.5, phase: rnd(0, 6.28) });
      }
    }

    // 2. Build winding connecting tunnels (floor + side rocks + roof)
    for (const t of bp.tunnels) {
      const dx = t.x2 - t.x1;
      const dz = t.z2 - t.z1;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const nx = -dz / len;
      const nz = dx / len;

      // Floor strip
      const fGeo = new THREE.PlaneGeometry(t.width + 2.5, len + 4.0);
      fGeo.rotateX(-Math.PI / 2);
      const fm = addMesh(fGeo, floorMat, (t.x1 + t.x2) / 2, 0.01, (t.z1 + t.z2) / 2, g);
      fm.rotation.y = ang;

      // Ceiling arch slab
      const cGeo = new THREE.BoxGeometry(t.width + 4.8, 1.8, len + 4.5);
      const cm = addMesh(cGeo, rockMatDark, (t.x1 + t.x2) / 2, t.ceil + 0.4, (t.z1 + t.z2) / 2, g);
      cm.rotation.y = ang;

      const steps = Math.max(5, Math.ceil(len / 2.6));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const mx = t.x1 + dx * u;
        const mz = t.z1 + dz * u;
        for (const side of [-1, 1]) {
          const br = rnd(1.5, 2.15);
          const wx = mx + nx * side * (t.width * 0.5 + br * 0.88);
          const wz = mz + nz * side * (t.width * 0.5 + br * 0.88);
          // Skip boulders sticking into any room OR blocking any intersecting tunnel!
          if (pointInsideAnyCarved(wx, wz, bp.rooms, [], -br * 0.45)) continue;
          if (pointNearAnyTunnel(wx, wz, bp.tunnels, br * 0.82, t)) continue;
          const bm = addMesh(new THREE.IcosahedronGeometry(br, 0), i % 2 === 0 ? rockMatWall : rockMatDark, wx, t.ceil * 0.46, wz, g);
          bm.scale.set(0.95, t.ceil * 0.5, 0.95);
          bm.rotation.set(rnd(0, 3), rnd(0, 3), 0);
          caveColliders.push({ x: originX + wx, z: originZ + wz, r: br * 0.92, wall: true });
        }
      }
    }

    // 3. Build glowing exit rope climbing back to daylight at entrance room
    const exitRoom = bp.rooms[bp.spawnRoom];
    const exitLocalX = exitRoom.x;
    const exitLocalZ = exitRoom.z + 5.6;
    const ropeGroup = new THREE.Group();
    ropeGroup.position.set(exitLocalX, 0, exitLocalZ);
    addMesh(new THREE.CylinderGeometry(0.055, 0.055, exitRoom.ceil + 1.2, 6), mats.cloth, 0, (exitRoom.ceil + 1.2) / 2, 0, ropeGroup);
    for (let k = 0; k < 6; k++) {
      addMesh(new THREE.BoxGeometry(0.65, 0.07, 0.07), mats.wood, 0, 0.8 + k * 0.75, 0, ropeGroup);
    }
    const dayGlow = new THREE.PointLight(0xaec4d9, 2.6, 14, 1.3);
    dayGlow.position.set(0, 4.4, -0.4);
    ropeGroup.add(dayGlow);
    // Faint sky opening disc overhead
    const hole = addMesh(new THREE.CircleGeometry(1.15, 10), new THREE.MeshBasicMaterial({ color: 0x3b4852, fog: false }), 0, exitRoom.ceil * 0.84, 0, ropeGroup);
    hole.rotation.x = Math.PI / 2;
    g.add(ropeGroup);

    const chests: CaveChestSpawn[] = bp.chests.map((c) => {
      const rm = bp.rooms[c.room];
      return { x: originX + rm.x + c.ox, z: originZ + rm.z + c.oz, rot: c.rot, tier: c.tier, loot: c.loot };
    });

    const items: CaveItemSpawn[] = bp.items.map((it) => {
      const rm = bp.rooms[it.room];
      return { kind: it.kind, x: originX + rm.x + it.ox, z: originZ + rm.z + it.oz };
    });

    const enemies: CaveEnemySpawn[] = bp.enemies.map((e) => {
      const rm = bp.rooms[e.room];
      return { x: originX + rm.x + e.ox, z: originZ + rm.z + e.oz, variant: e.variant, count: e.count };
    });

    const mutants: CaveMutantSpawn[] = bp.mutants.map((m) => {
      const rm = bp.rooms[m.room];
      return { x: originX + rm.x + m.ox, z: originZ + rm.z + m.oz, kind: m.kind };
    });

    caves.push({
      id: bp.id,
      name: bp.name,
      subtitle: bp.subtitle,
      originX,
      originZ,
      spawnX: originX + exitRoom.x,
      spawnZ: originZ + exitRoom.z + 2.0,
      spawnYaw: 0, // facing -Z straight down into the cave!
      exitX: originX + exitLocalX,
      exitZ: originZ + exitLocalZ,
      surfaceX: surface.x,
      surfaceZ: surface.z,
      surfaceOutX,
      surfaceOutZ,
      group: g,
      chests,
      items,
      enemies,
      mutants,
      lights,
    });
  }

  return { caves, caveColliders };
}

export function buildSurfaceCaveEntrance(
  scene: THREE.Scene,
  mats: MaterialLib,
  x: number,
  z: number,
  colliders: CaveCollider[],
  rng: () => number
) {
  const rnd = (a: number, b: number) => a + rng() * (b - a);
  const rot = Math.atan2(-x, -z);
  const g = new THREE.Group();
  g.position.set(x, getTerrainHeight(x, z), z);
  g.rotation.y = rot;

  // Dramatic dark rocky cliff mound arching over a deep black entrance hole
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cs = Math.cos(a);
    if (cs > 0.68) continue;
    const r = rnd(2.2, 3.2);
    const lx = Math.sin(a) * 5.2;
    const lz = cs * 4.8;
    const m = addMesh(new THREE.IcosahedronGeometry(r, 0), i % 2 ? mats.rock : mats.darkRock, lx, r * 0.65, lz, g, true);
    m.scale.set(1.1, rnd(1.3, 1.9), 1.1);
    m.rotation.set(rnd(0, 3), rnd(0, 3), 0);
  }
  const archTop = addMesh(new THREE.IcosahedronGeometry(4.4, 0), mats.darkRock, 0, 5.2, -0.4, g, true);
  archTop.scale.set(1.25, 0.65, 1.1);

  // Pitch-black abyss backing inside the arch
  const hole = addMesh(new THREE.CircleGeometry(3.2, 12), mats.windowDark, 0, 2.0, 1.4, g);
  hole.position.z = 0.6;

  // Hanging warning skulls on wooden stakes at mouth with emissive flame (0 light cost!)
  for (const s of [-2.4, 2.4]) {
    addMesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 5), mats.darkWood, s, 1.3, 4.2, g);
    addSkull(mats, s, 2.65, 4.2, g, 0.9);
    addMesh(new THREE.ConeGeometry(0.14, 0.34, 5), mats.fireOuter, s, 2.95, 4.2, g);
  }

  scene.add(g);
  colliders.push({ x, z, r: 2.3, wall: true });
}
