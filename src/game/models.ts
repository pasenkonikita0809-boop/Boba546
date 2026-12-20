import * as THREE from 'three';
import { TextureSet } from './textures';

export interface MaterialLib {
  wood: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  birch: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  slate: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  darkRock: THREE.MeshStandardMaterial;
  rust: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  cloth: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  blood: THREE.MeshStandardMaterial;
  glassAmber: THREE.MeshStandardMaterial;
  flareOrange: THREE.MeshStandardMaterial;
  canvasTent: THREE.MeshStandardMaterial;
  canvasBlue: THREE.MeshStandardMaterial;
  windowDark: THREE.MeshBasicMaterial;
  eyeGlow: THREE.MeshBasicMaterial;
  eyeRed: THREE.MeshBasicMaterial;
  fireOuter: THREE.MeshBasicMaterial;
  fireInner: THREE.MeshBasicMaterial;
  ghost: THREE.MeshBasicMaterial;
}

export function createMaterials(tex: TextureSet): MaterialLib {
  return {
    wood: new THREE.MeshStandardMaterial({ map: tex.woodPlank, color: 0xb39470, roughness: 0.88, metalness: 0.02 }),
    darkWood: new THREE.MeshStandardMaterial({ map: tex.woodPlank, color: 0x5c442c, roughness: 0.92, metalness: 0.02 }),
    bark: new THREE.MeshStandardMaterial({ map: tex.pineBark, color: 0x82654c, roughness: 0.95, metalness: 0 }),
    birch: new THREE.MeshStandardMaterial({ map: tex.birchBark, color: 0xebe6d9, roughness: 0.88, metalness: 0 }),
    plaster: new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xdfd5be, roughness: 0.92, metalness: 0 }),
    concrete: new THREE.MeshStandardMaterial({ map: tex.concrete, color: 0x9fa299, roughness: 0.94, metalness: 0.04 }),
    slate: new THREE.MeshStandardMaterial({ map: tex.slateRoof, color: 0x82878a, roughness: 0.82, metalness: 0.12 }),
    rock: new THREE.MeshStandardMaterial({ map: tex.rock, color: 0x8a8981, roughness: 0.94, metalness: 0.03 }),
    darkRock: new THREE.MeshStandardMaterial({ map: tex.rock, color: 0x454440, roughness: 0.97, metalness: 0.02 }),
    rust: new THREE.MeshStandardMaterial({ map: tex.rustMetal, color: 0x947964, roughness: 0.72, metalness: 0.45 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc2c8cc, roughness: 0.3, metalness: 0.84 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x282a2c, roughness: 0.38, metalness: 0.82 }),
    bone: new THREE.MeshStandardMaterial({ map: tex.bone, color: 0xe3d8be, roughness: 0.76, metalness: 0.03 }),
    cloth: new THREE.MeshStandardMaterial({ map: tex.cloth, color: 0x9c8e75, roughness: 0.94, metalness: 0 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x3b2a1b, roughness: 0.82, metalness: 0.04 }),
    blood: new THREE.MeshStandardMaterial({ color: 0x611311, roughness: 0.54, metalness: 0.04 }),
    glassAmber: new THREE.MeshStandardMaterial({ color: 0xa66220, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.82 }),
    flareOrange: new THREE.MeshStandardMaterial({ color: 0xd9481c, roughness: 0.42, metalness: 0.18 }),
    canvasTent: new THREE.MeshStandardMaterial({ map: tex.cloth, color: 0x6e7844, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
    canvasBlue: new THREE.MeshStandardMaterial({ map: tex.cloth, color: 0x3f5e73, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
    windowDark: new THREE.MeshBasicMaterial({ color: 0x050607 }),
    eyeGlow: new THREE.MeshBasicMaterial({ color: 0xeff5b0, fog: false }),
    eyeRed: new THREE.MeshBasicMaterial({ color: 0xff5a2e, fog: false }),
    fireOuter: new THREE.MeshBasicMaterial({ color: 0xff7b1a, transparent: true, opacity: 0.92 }),
    fireInner: new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.96 }),
    ghost: new THREE.MeshBasicMaterial({ color: 0x86e086, transparent: true, opacity: 0.42, depthWrite: false }),
  };
}

export function addMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  parent: THREE.Object3D,
  castShadow = false
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addSkull(
  mat: MaterialLib,
  x: number,
  y: number,
  z: number,
  parent: THREE.Object3D,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const cranium = addMesh(new THREE.SphereGeometry(0.16, 8, 6), mat.bone, 0, 0.04, 0, g);
  cranium.scale.set(0.88, 1.05, 1.02);
  addMesh(new THREE.BoxGeometry(0.13, 0.1, 0.12), mat.bone, 0, -0.07, 0.06, g);
  for (const s of [-1, 1]) {
    addMesh(new THREE.SphereGeometry(0.045, 5, 4), mat.windowDark, s * 0.062, 0.03, 0.125, g);
  }
  addMesh(new THREE.ConeGeometry(0.025, 0.05, 3), mat.windowDark, 0, -0.02, 0.145, g);
  parent.add(g);
  return g;
}

export interface CannibalRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Mesh;
  armL: THREE.Group;
  foreL: THREE.Group;
  armR: THREE.Group;
  foreR: THREE.Group;
  legL: THREE.Group;
  shinL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  eyes: THREE.Mesh[];
  skinMat: THREE.MeshStandardMaterial;
  burnGroup: THREE.Group;
  burnLight: THREE.PointLight;
  burnFlames: THREE.Mesh[];
  variant: 'scout' | 'crawler' | 'chief';
}

export function createCannibalModel(
  mats: MaterialLib,
  tex: TextureSet,
  variant: 'scout' | 'crawler' | 'chief',
  scaleMul = 1
): CannibalRig {
  const skinColor =
    variant === 'crawler' ? 0xb4afa4 : variant === 'chief' ? 0x736350 : 0x8f806b;

  const skinMat = new THREE.MeshStandardMaterial({
    map: tex.cannibalSkin,
    color: skinColor,
    roughness: variant === 'crawler' ? 0.68 : 0.85,
    metalness: 0.02,
    emissive: new THREE.Color(0x000000),
  });

  const root = new THREE.Group();
  root.rotation.order = 'YXZ';

  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);
  addMesh(new THREE.BoxGeometry(0.38, 0.18, 0.24), skinMat, 0, 0, 0, hips, true);
  addMesh(new THREE.BoxGeometry(0.42, 0.26, 0.27), variant === 'chief' ? mats.leather : mats.cloth, 0, -0.08, 0, hips, true);
  addMesh(new THREE.BoxGeometry(0.24, 0.28, 0.04), mats.cloth, 0, -0.22, 0.12, hips);
  addMesh(new THREE.BoxGeometry(0.24, 0.26, 0.04), mats.cloth, 0, -0.2, -0.12, hips);

  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  hips.add(spine);

  const belly = addMesh(new THREE.CylinderGeometry(0.18, 0.15, 0.34, 7), skinMat, 0, 0.18, 0, spine, true);
  belly.scale.set(1.1, 1, 0.78);
  const chest = addMesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 8), skinMat, 0, 0.52, 0.02, spine, true);
  chest.scale.set(1.15, 1, 0.78);

  for (const s of [-1, 1]) {
    addMesh(new THREE.SphereGeometry(0.12, 7, 5), skinMat, s * 0.26, 0.67, 0.01, spine, true);
  }
  for (let i = 0; i < 3; i++) {
    const rib = addMesh(new THREE.BoxGeometry(0.36 - i * 0.04, 0.032, 0.04), mats.bone, 0, 0.34 + i * 0.11, 0.155, spine);
    rib.rotation.z = (i - 1) * 0.08;
  }
  addMesh(new THREE.BoxGeometry(0.22, 0.26, 0.025), mats.blood, 0.07, 0.48, 0.165, spine);

  if (variant === 'chief') {
    for (const s of [-1, 1]) {
      const p = addMesh(new THREE.CylinderGeometry(0.02, 0.05, 0.42, 5), mats.bone, s * 0.34, 0.85, -0.05, spine);
      p.rotation.z = -s * 0.55;
      p.rotation.x = -0.25;
      addSkull(mats, s * 0.27, 0.76, 0.08, spine, 0.52);
    }
    for (let i = 0; i < 3; i++) {
      const rod = addMesh(new THREE.CylinderGeometry(0.018, 0.025, 0.72, 4), mats.bone, (i - 1) * 0.16, 0.92, -0.18, spine);
      rod.rotation.z = (i - 1) * 0.35;
      rod.rotation.x = -0.22;
    }
  }

  addMesh(new THREE.CylinderGeometry(0.08, 0.1, 0.18, 6), skinMat, 0, 0.76, 0.04, spine, true);
  const head = new THREE.Group();
  head.position.set(0, 0.93, 0.09);
  spine.add(head);

  const cranium = addMesh(new THREE.SphereGeometry(0.185, 8, 7), variant === 'chief' ? mats.bone : skinMat, 0, 0.02, 0, head, true);
  cranium.scale.set(0.86, 1.08, 1.02);
  addMesh(new THREE.BoxGeometry(0.24, 0.06, 0.12), variant === 'chief' ? mats.bone : skinMat, 0, 0.08, 0.12, head);
  const jaw = addMesh(new THREE.BoxGeometry(0.14, 0.1, 0.13), variant === 'chief' ? mats.bone : skinMat, 0, -0.11, 0.08, head);
  for (let i = -2; i <= 2; i++) {
    addMesh(new THREE.BoxGeometry(0.018, 0.04, 0.018), mats.bone, i * 0.026, -0.06, 0.145, head);
  }
  const eyes: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    addMesh(new THREE.SphereGeometry(0.056, 6, 4), mats.windowDark, s * 0.066, 0.03, 0.145, head);
    const eye = addMesh(
      new THREE.SphereGeometry(0.025, 5, 4),
      variant === 'chief' ? mats.eyeRed : mats.eyeGlow,
      s * 0.066,
      0.03,
      0.185,
      head
    );
    eyes.push(eye);
  }

  if (variant === 'chief') {
    for (const s of [-1, 1]) {
      const horn1 = addMesh(new THREE.CylinderGeometry(0.015, 0.036, 0.44, 5), mats.bone, s * 0.14, 0.25, -0.02, head);
      horn1.rotation.z = -s * 0.55;
      horn1.rotation.x = 0.25;
      const horn2 = addMesh(new THREE.CylinderGeometry(0.008, 0.018, 0.26, 4), mats.bone, s * 0.28, 0.42, 0.06, head);
      horn2.rotation.z = -s * 0.15;
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      const h = addMesh(new THREE.BoxGeometry(0.06, 0.2, 0.12), mats.leather, i * 0.05, 0.12, -0.1, head);
      h.rotation.x = 0.5;
    }
  }

  function buildArm(side: number): [THREE.Group, THREE.Group] {
    const upper = new THREE.Group();
    upper.position.set(side * 0.29, 0.65, 0.01);
    spine.add(upper);
    addMesh(new THREE.CylinderGeometry(0.058, 0.048, 0.42, 6), skinMat, 0, -0.21, 0, upper, true);
    addMesh(new THREE.SphereGeometry(0.052, 6, 5), skinMat, 0, -0.43, 0, upper);
    const fore = new THREE.Group();
    fore.position.set(0, -0.43, 0);
    upper.add(fore);
    addMesh(new THREE.CylinderGeometry(0.046, 0.036, 0.42, 6), skinMat, 0, -0.21, 0, fore, true);
    addMesh(new THREE.SphereGeometry(0.048, 5, 4), skinMat, 0, -0.44, 0, fore);
    for (let j = -1; j <= 1; j++) {
      const cl = addMesh(new THREE.ConeGeometry(0.013, 0.13, 4), mats.bone, j * 0.022, -0.51, 0.02, fore);
      cl.rotation.x = Math.PI - 0.25;
    }
    return [upper, fore];
  }
  const [armL, foreL] = buildArm(-1);
  const [armR, foreR] = buildArm(1);

  if (variant === 'chief') {
    const mace = new THREE.Group();
    mace.position.set(0, -0.44, 0.08);
    mace.rotation.x = -Math.PI * 0.45;
    addMesh(new THREE.CylinderGeometry(0.03, 0.04, 0.95, 6), mats.darkWood, 0, 0.28, 0, mace, true);
    addSkull(mats, 0, 0.78, 0, mace, 0.85);
    foreR.add(mace);
  } else {
    const club = addMesh(new THREE.CylinderGeometry(0.055, 0.025, 0.68, 5), mats.bone, 0, -0.46, 0.12, foreR, true);
    club.rotation.x = -Math.PI * 0.38;
  }

  function buildLeg(side: number): [THREE.Group, THREE.Group] {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.13, -0.02, 0);
    hips.add(thigh);
    addMesh(new THREE.CylinderGeometry(0.082, 0.064, 0.48, 6), skinMat, 0, -0.24, 0, thigh, true);
    addMesh(new THREE.SphereGeometry(0.064, 6, 5), skinMat, 0, -0.48, 0.01, thigh);
    const shin = new THREE.Group();
    shin.position.set(0, -0.48, 0);
    thigh.add(shin);
    addMesh(new THREE.CylinderGeometry(0.062, 0.045, 0.46, 6), skinMat, 0, -0.23, 0, shin, true);
    const foot = addMesh(new THREE.BoxGeometry(0.09, 0.07, 0.22), skinMat, 0, -0.46, 0.06, shin, true);
    foot.rotation.x = 0.05;
    return [thigh, shin];
  }
  const [legL, shinL] = buildLeg(-1);
  const [legR, shinR] = buildLeg(1);

  const burnGroup = new THREE.Group();
  burnGroup.visible = false;
  const burnFlames: THREE.Mesh[] = [];
  const fCoords: [number, number, number, number][] = [
    [0, 0.7, 0, 0.42],
    [-0.18, 1.05, 0.05, 0.28],
    [0.2, 1.0, -0.05, 0.3],
    [0, 1.35, 0, 0.36],
  ];
  fCoords.forEach(([x, y, z, r], idx) => {
    burnFlames.push(addMesh(new THREE.ConeGeometry(r, r * 2.4, 6), idx % 2 === 0 ? mats.fireOuter : mats.fireInner, x, y, z, burnGroup));
  });
  const burnLight = new THREE.PointLight(0xff7718, 0, 16);
  burnLight.position.set(0, 1.2, 0);
  burnGroup.add(burnLight);
  root.add(burnGroup);

  const baseScale = variant === 'chief' ? 1.2 : variant === 'crawler' ? 0.98 : 1.06;
  root.scale.setScalar(baseScale * scaleMul);

  return { root, hips, spine, head, jaw, armL, foreL, armR, foreR, legL, shinL, legR, shinR, eyes, skinMat, burnGroup, burnLight, burnFlames, variant };
}

// ============================================================
// CAVE MUTANTS (The Forest inspired!) — Armsy, Virginia, Brute
// ============================================================
export type MutantKind = 'armsy' | 'virginia' | 'brute';

export interface MutantRig {
  root: THREE.Group;
  body: THREE.Group;
  limbs: THREE.Group[];
  eyes: THREE.Mesh[];
  skinMat: THREE.MeshStandardMaterial;
  burnGroup: THREE.Group;
  burnLight: THREE.PointLight;
  burnFlames: THREE.Mesh[];
  kind: MutantKind;
}

export function createMutantModel(
  mats: MaterialLib,
  tex: TextureSet,
  kind: MutantKind
): MutantRig {
  const skinMat = new THREE.MeshStandardMaterial({
    map: tex.cannibalSkin,
    color: kind === 'virginia' ? 0xc6beb5 : kind === 'armsy' ? 0x9b7e76 : 0x7d6d68,
    roughness: 0.56,
    metalness: 0.04,
    emissive: new THREE.Color(0x000000),
  });

  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const body = new THREE.Group();
  root.add(body);
  const limbs: THREE.Group[] = [];
  const eyes: THREE.Mesh[] = [];

  if (kind === 'armsy') {
    // Towering multi-armed grotesque horror!
    body.position.y = 1.65;
    addMesh(new THREE.IcosahedronGeometry(0.62, 1), skinMat, 0, 0.35, 0, body, true).scale.set(1.15, 1.35, 0.9);
    addMesh(new THREE.SphereGeometry(0.45, 8, 6), skinMat, 0, -0.35, -0.05, body, true).scale.set(1.1, 0.9, 0.95);
    addMesh(new THREE.BoxGeometry(0.55, 0.45, 0.12), mats.blood, 0.05, 0.2, 0.48, body);
    // 6 thick writhing arms fanning out!
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      const arm = new THREE.Group();
      arm.position.set(side * (0.55 + tier * 0.06), 0.72 - tier * 0.28, 0.15 - tier * 0.08);
      addMesh(new THREE.CylinderGeometry(0.11, 0.09, 0.95, 7), skinMat, side * 0.22, -0.32, 0.25, arm, true).rotation.set(0.65, 0, -side * 0.45);
      addMesh(new THREE.CylinderGeometry(0.085, 0.05, 0.95, 6), skinMat, side * 0.4, -0.82, 0.62, arm, true).rotation.set(1.1, 0, -side * 0.2);
      addMesh(new THREE.ConeGeometry(0.045, 0.25, 4), mats.bone, side * 0.42, -0.95, 1.15, arm).rotation.x = Math.PI / 2;
      body.add(arm);
      limbs.push(arm);
    }
    // 3 heavy stomping legs
    for (const [lx, lz] of [[-0.4, 0.15], [0.4, 0.15], [0, -0.38]]) {
      const leg = new THREE.Group();
      leg.position.set(lx, 1.25, lz);
      addMesh(new THREE.CylinderGeometry(0.16, 0.11, 1.25, 7), skinMat, 0, -0.62, 0, leg, true);
      addMesh(new THREE.BoxGeometry(0.24, 0.12, 0.36), skinMat, 0, -1.2, 0.08, leg);
      root.add(leg);
      limbs.push(leg);
    }
    // Small glowing sunken eyes on torso mass
    for (const s of [-0.18, 0, 0.18]) {
      eyes.push(addMesh(new THREE.SphereGeometry(0.05, 6, 4), mats.eyeRed, s, 0.78, 0.52, body));
    }
  } else if (kind === 'virginia') {
    // Pale spider-like multi-legged mutant!
    body.position.y = 1.2;
    addMesh(new THREE.SphereGeometry(0.55, 9, 7), skinMat, 0, 0.15, 0, body, true).scale.set(0.95, 0.72, 1.35);
    addMesh(new THREE.SphereGeometry(0.32, 8, 6), skinMat, 0, 0.48, 0.45, body, true);
    addMesh(new THREE.BoxGeometry(0.4, 0.24, 0.12), mats.blood, 0, 0.08, 0.62, body);
    // 6 arched spider legs!
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2) - 1;
      const leg = new THREE.Group();
      leg.position.set(side * 0.48, 0.15, row * 0.42);
      const upper = addMesh(new THREE.CylinderGeometry(0.085, 0.07, 1.15, 6), skinMat, side * 0.48, 0.32, 0, leg, true);
      upper.rotation.z = side * -1.0;
      const lower = addMesh(new THREE.CylinderGeometry(0.068, 0.032, 1.65, 6), skinMat, side * 1.05, -0.45, 0, leg, true);
      lower.rotation.z = side * 0.2;
      body.add(leg);
      limbs.push(leg);
    }
    for (const s of [-0.14, 0.14]) {
      eyes.push(addMesh(new THREE.SphereGeometry(0.048, 6, 4), mats.eyeRed, s, 0.56, 0.72, body));
    }
  } else {
    // Brute / Bloated charger mutant
    body.position.y = 1.18;
    addMesh(new THREE.IcosahedronGeometry(0.78, 1), skinMat, 0, 0.32, 0, body, true).scale.set(1.12, 1.08, 1.12);
    addMesh(new THREE.SphereGeometry(0.32, 8, 6), skinMat, 0, 0.98, 0.38, body, true);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(s * 0.85, 0.55, 0.1);
      addMesh(new THREE.CylinderGeometry(0.18, 0.12, 1.1, 7), skinMat, 0, -0.5, 0.15, arm, true).rotation.x = -0.35;
      body.add(arm);
      limbs.push(arm);
      const leg = new THREE.Group();
      leg.position.set(s * 0.42, 1.0, 0);
      addMesh(new THREE.CylinderGeometry(0.22, 0.15, 1.0, 7), skinMat, 0, -0.5, 0, leg, true);
      root.add(leg);
      limbs.push(leg);
    }
    for (const s of [-0.12, 0.12]) {
      eyes.push(addMesh(new THREE.SphereGeometry(0.05, 6, 4), mats.eyeRed, s, 1.04, 0.68, body));
    }
  }

  const burnGroup = new THREE.Group();
  burnGroup.visible = false;
  const burnFlames: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const fl = addMesh(new THREE.ConeGeometry(0.45, 1.3, 6), i % 2 === 0 ? mats.fireOuter : mats.fireInner, (i - 1.5) * 0.35, 1.2 + (i % 2) * 0.5, 0, burnGroup);
    burnFlames.push(fl);
  }
  const burnLight = new THREE.PointLight(0xff7718, 0, 18);
  burnLight.position.set(0, 1.5, 0);
  burnGroup.add(burnLight);
  root.add(burnGroup);

  return { root, body, limbs, eyes, skinMat, burnGroup, burnLight, burnFlames, kind };
}

// ============================================================
// WILDLIFE ANIMALS (Rabbit, Boar, Deer, Frog)
// ============================================================
export type AnimalKind = 'rabbit' | 'boar' | 'deer' | 'frog';

export interface AnimalRig {
  root: THREE.Group;
  body: THREE.Group;
  legs: THREE.Object3D[];
  head: THREE.Group;
  kind: AnimalKind;
}

export function createAnimalModel(mats: MaterialLib, kind: AnimalKind): AnimalRig {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const body = new THREE.Group();
  root.add(body);
  const head = new THREE.Group();
  const legs: THREE.Object3D[] = [];

  if (kind === 'rabbit') {
    const fur = new THREE.MeshStandardMaterial({ color: 0x9c8b76, roughness: 0.94 });
    const white = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.95 });
    body.position.y = 0.22;
    addMesh(new THREE.SphereGeometry(0.18, 8, 6), fur, 0, 0, 0, body, true).scale.set(0.85, 0.85, 1.25);
    addMesh(new THREE.SphereGeometry(0.08, 6, 5), white, 0, 0.02, -0.22, body); // fluffy tail
    head.position.set(0, 0.12, 0.19);
    addMesh(new THREE.SphereGeometry(0.11, 7, 6), fur, 0, 0, 0, head);
    for (const s of [-0.045, 0.045]) {
      const ear = addMesh(new THREE.BoxGeometry(0.035, 0.22, 0.04), fur, s, 0.15, -0.02, head);
      ear.rotation.x = -0.15;
    }
    body.add(head);
    for (const [lx, lz] of [[-0.1, 0.1], [0.1, 0.1], [-0.11, -0.1], [0.11, -0.1]]) {
      const l = addMesh(new THREE.BoxGeometry(0.06, 0.18, 0.08), fur, lx, -0.12, lz, body);
      legs.push(l);
    }
  } else if (kind === 'boar') {
    const fur = new THREE.MeshStandardMaterial({ color: 0x3b3129, roughness: 0.94 });
    body.position.y = 0.56;
    addMesh(new THREE.BoxGeometry(0.62, 0.54, 1.15), fur, 0, 0.02, 0, body, true);
    addMesh(new THREE.BoxGeometry(0.14, 0.16, 0.9), mats.leather, 0, 0.3, 0, body); // bristle ridge
    head.position.set(0, 0.04, 0.65);
    addMesh(new THREE.BoxGeometry(0.42, 0.36, 0.48), fur, 0, 0, 0, head, true);
    addMesh(new THREE.CylinderGeometry(0.12, 0.14, 0.14, 7), new THREE.MeshStandardMaterial({ color: 0x7a5c52, roughness: 0.8 }), 0, -0.06, 0.28, head).rotation.x = Math.PI / 2;
    for (const s of [-0.16, 0.16]) {
      const tusk = addMesh(new THREE.ConeGeometry(0.03, 0.22, 4), mats.bone, s, -0.06, 0.24, head);
      tusk.rotation.x = -0.8;
      tusk.rotation.z = s * -1.4;
    }
    body.add(head);
    for (const [lx, lz] of [[-0.22, 0.38], [0.22, 0.38], [-0.22, -0.38], [0.22, -0.38]]) {
      const l = addMesh(new THREE.CylinderGeometry(0.075, 0.055, 0.46, 6), fur, lx, -0.32, lz, body, true);
      legs.push(l);
    }
  } else if (kind === 'deer') {
    const coat = new THREE.MeshStandardMaterial({ color: 0x8a613c, roughness: 0.9 });
    body.position.y = 1.08;
    addMesh(new THREE.CylinderGeometry(0.28, 0.31, 1.38, 8), coat, 0, 0, 0, body, true).rotation.x = Math.PI / 2;
    addMesh(new THREE.CylinderGeometry(0.11, 0.17, 0.62, 7), coat, 0, 0.35, 0.68, body, true).rotation.x = 0.45;
    head.position.set(0, 0.64, 0.92);
    addMesh(new THREE.BoxGeometry(0.24, 0.24, 0.44), coat, 0, 0, 0.1, head, true);
    for (const s of [-0.1, 0.1]) {
      const ant = addMesh(new THREE.CylinderGeometry(0.014, 0.028, 0.56, 5), mats.bone, s * 1.4, 0.32, -0.02, head);
      ant.rotation.z = -s * 4.5;
      ant.rotation.x = -0.2;
      const twig = addMesh(new THREE.CylinderGeometry(0.01, 0.018, 0.26, 4), mats.bone, s * 2.2, 0.44, 0.08, head);
      twig.rotation.x = 0.7;
    }
    body.add(head);
    for (const [lx, lz] of [[-0.18, 0.48], [0.18, 0.48], [-0.18, -0.48], [0.18, -0.48]]) {
      const l = addMesh(new THREE.CylinderGeometry(0.06, 0.04, 0.95, 6), coat, lx, -0.58, lz, body, true);
      legs.push(l);
    }
  } else {
    // Forest Frog
    const skin = new THREE.MeshStandardMaterial({ color: 0x4f7d32, roughness: 0.45 });
    body.position.y = 0.1;
    addMesh(new THREE.SphereGeometry(0.12, 7, 5), skin, 0, 0, 0, body).scale.set(1.1, 0.65, 1.25);
    head.position.set(0, 0.04, 0.12);
    for (const s of [-0.06, 0.06]) {
      addMesh(new THREE.SphereGeometry(0.032, 5, 4), new THREE.MeshBasicMaterial({ color: 0x111111 }), s, 0.04, 0.04, head);
    }
    body.add(head);
    for (const [lx, lz] of [[-0.11, -0.08], [0.11, -0.08]]) {
      const l = addMesh(new THREE.BoxGeometry(0.07, 0.05, 0.16), skin, lx, -0.02, lz, body);
      legs.push(l);
    }
  }

  return { root, body, legs, head, kind };
}

export function buildStructureModel(
  k: number,
  mats: MaterialLib,
  isGhost: boolean
): THREE.Group {
  const g = new THREE.Group();

  if (k === 0) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      addMesh(new THREE.DodecahedronGeometry(0.16, 0), mats.rock, Math.cos(a) * 0.68, 0.1, Math.sin(a) * 0.68, g, !isGhost);
    }
    for (let i = 0; i < 4; i++) {
      const log = addMesh(new THREE.CylinderGeometry(0.065, 0.075, 0.98, 6), mats.darkWood, 0, 0.22, 0, g, !isGhost);
      log.rotation.order = 'YXZ';
      log.rotation.set(0, i * 1.57, 1.15);
    }
    if (!isGhost) {
      const fl = addMesh(new THREE.ConeGeometry(0.32, 1.0, 6), mats.fireOuter, 0, 0.68, 0, g);
      const fl2 = addMesh(new THREE.ConeGeometry(0.18, 0.62, 6), mats.fireInner, 0, 0.52, 0, g);
      const li = new THREE.PointLight(0xff8a2b, 3.2, 26, 1.4);
      li.position.y = 1.4;
      g.add(li);
      g.userData = { fl, fl2, li, rad: 10.5, burnSpeed: 1 };
    }
  } else if (k === 1) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addMesh(new THREE.DodecahedronGeometry(0.22, 0), mats.darkRock, Math.cos(a) * 1.12, 0.14, Math.sin(a) * 1.12, g, !isGhost);
    }
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < 5; i++) {
        const l = addMesh(new THREE.CylinderGeometry(0.08, 0.1, 1.65, 6), mats.darkWood, 0, 0.35 + layer * 0.28, 0, g, !isGhost);
        l.rotation.order = 'YXZ';
        l.rotation.set(0, i * 1.25 + layer * 0.6, 1.05);
      }
    }
    if (!isGhost) {
      const fl = addMesh(new THREE.ConeGeometry(0.62, 1.9, 7), mats.fireOuter, 0, 1.15, 0, g);
      const fl2 = addMesh(new THREE.ConeGeometry(0.36, 1.25, 7), mats.fireInner, 0, 0.9, 0, g);
      const li = new THREE.PointLight(0xff7d1e, 4.8, 42, 1.3);
      li.position.y = 2.1;
      g.add(li);
      g.userData = { fl, fl2, li, rad: 15, burnSpeed: 2.2 };
    }
  } else if (k === 2) {
    for (let i = -3; i <= 3; i++) {
      const h = 2.05 + (Math.abs(i) % 2) * 0.14;
      addMesh(new THREE.CylinderGeometry(0.095, 0.115, h, 6), mats.bark, i * 0.45, h / 2, 0, g, !isGhost);
      addMesh(new THREE.ConeGeometry(0.105, 0.38, 6), mats.wood, i * 0.45, h + 0.19, 0, g, !isGhost);
    }
    for (const y of [0.58, 1.45]) addMesh(new THREE.BoxGeometry(3.25, 0.12, 0.08), mats.darkWood, 0, y, 0.11, g, !isGhost);
  } else if (k === 3) {
    for (const s of [-1, 1]) {
      const roof = addMesh(new THREE.BoxGeometry(1.75, 0.12, 3.1), mats.bark, s * 0.72, 1.02, 0, g, !isGhost);
      roof.rotation.z = -s * 0.92;
    }
    addMesh(new THREE.BoxGeometry(2.3, 0.06, 2.9), mats.cloth, 0, 0.03, 0, g);
    addMesh(new THREE.BoxGeometry(1.9, 1.35, 0.14), mats.darkWood, 0, 0.67, -1.45, g, !isGhost);
    addMesh(new THREE.BoxGeometry(0.12, 1.95, 0.12), mats.wood, 0, 0.97, 1.42, g, !isGhost);
    addMesh(new THREE.BoxGeometry(0.12, 1.95, 0.12), mats.wood, 0, 0.97, -1.42, g, !isGhost);
    addMesh(new THREE.BoxGeometry(1.2, 0.12, 0.8), mats.leather, 0, 0.09, -0.7, g);
  } else if (k === 4) {
    addMesh(new THREE.BoxGeometry(2.4, 0.12, 0.35), mats.darkWood, 0, 0.06, 0, g, !isGhost);
    for (let i = -3; i <= 3; i++) {
      const s = addMesh(new THREE.CylinderGeometry(0.035, 0.055, 1.25, 5), mats.wood, i * 0.35, 0.56, 0, g, !isGhost);
      s.rotation.x = 0.32;
      addMesh(new THREE.ConeGeometry(0.045, 0.25, 5), mats.blood, i * 0.35, 1.2, 0.21, g).rotation.x = 0.32;
    }
    for (const s of [-1, 1]) addMesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), mats.bark, s * 1.18, 0.45, -0.25, g, !isGhost);
  } else if (k === 5) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.785;
      addMesh(new THREE.CylinderGeometry(0.05, 0.06, 1.25, 5), mats.wood, Math.cos(a) * 0.72, 0.62, Math.sin(a) * 0.72, g, !isGhost);
    }
    const tarp = addMesh(new THREE.ConeGeometry(0.95, 0.45, 6, 1, true), mats.canvasBlue, 0, 1.18, 0, g);
    tarp.rotation.x = Math.PI;
    addMesh(new THREE.CylinderGeometry(0.28, 0.24, 0.38, 8), mats.rust, 0, 0.2, 0, g, !isGhost);
    addMesh(new THREE.CircleGeometry(0.24, 8), new THREE.MeshStandardMaterial({ color: 0x3b6e82, roughness: 0.1, metalness: 0.2 }), 0, 0.38, 0, g).rotation.x = -Math.PI / 2;
  } else if (k === 7) {
    addMesh(new THREE.CylinderGeometry(0.09, 0.13, 3.6, 6), mats.darkWood, 0, 1.8, 0, g, !isGhost);
    addMesh(new THREE.CylinderGeometry(0.03, 0.035, 1.6, 5), mats.bone, 0, 2.8, 0.1, g).rotation.z = Math.PI / 2;
    addSkull(mats, 0, 3.68, 0.05, g, 1.15);
    addSkull(mats, -0.68, 2.86, 0.14, g, 0.85);
    addSkull(mats, 0.68, 2.86, 0.14, g, 0.85);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      addMesh(new THREE.DodecahedronGeometry(0.2, 0), mats.rock, Math.cos(a) * 0.45, 0.12, Math.sin(a) * 0.45, g);
    }
    if (!isGhost) {
      const fl = addMesh(new THREE.ConeGeometry(0.14, 0.42, 5), mats.fireOuter, 0, 3.92, 0.05, g);
      const li = new THREE.PointLight(0xff5218, 2.0, 18, 1.4);
      li.position.y = 3.9;
      g.add(li);
      g.userData = { fl, fl2: fl, li, rad: 14, effigy: true };
    }
  }

  if (isGhost) {
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) (obj as THREE.Mesh).material = mats.ghost;
    });
  }
  return g;
}

export interface ViewWeaponRig {
  axe: THREE.Group;
  axeSteelEdge: THREE.Mesh;
  spear: THREE.Group;
  spearBoneHead: THREE.Mesh;
  spearStoneHead: THREE.Mesh;
  machete: THREE.Group;
  club: THREE.Group;
  bow: THREE.Group;
  bowArrow: THREE.Group;
  molotov: THREE.Group;
  molotovFlame: THREE.Mesh;
  gun: THREE.Group;
  gunBarrel: THREE.Mesh;
  gunBarrel2: THREE.Mesh;
  gunStock: THREE.Mesh;
  gunBody: THREE.Mesh;
  flare: THREE.Group;
  muzzleLight: THREE.PointLight;
  torch: THREE.Group;
  torchFlame: THREE.Mesh;
  torchLight: THREE.PointLight;
  flashlight: THREE.SpotLight;
}

export function createViewWeapons(camera: THREE.PerspectiveCamera, mats: MaterialLib): ViewWeaponRig {
  // Axe
  const axe = new THREE.Group();
  addMesh(new THREE.CylinderGeometry(0.025, 0.032, 0.78, 7), mats.wood, 0, 0.06, 0, axe);
  addMesh(new THREE.BoxGeometry(0.045, 0.16, 0.28), mats.darkMetal, 0, 0.36, -0.09, axe);
  const axeSteelEdge = addMesh(new THREE.BoxGeometry(0.026, 0.22, 0.065), mats.steel, 0, 0.36, -0.25, axe);
  axe.position.set(0.42, -0.46, -0.72);
  camera.add(axe);

  // Spear
  const spear = new THREE.Group();
  addMesh(new THREE.CylinderGeometry(0.022, 0.026, 1.85, 6), mats.wood, 0, 0, 0, spear);
  const spearStoneHead = addMesh(new THREE.ConeGeometry(0.055, 0.24, 4), mats.rock, 0, 1.0, 0, spear);
  const spearBoneHead = addMesh(new THREE.ConeGeometry(0.05, 0.34, 5), mats.bone, 0, 1.06, 0, spear);
  spearBoneHead.visible = false;
  spear.visible = false;
  camera.add(spear);

  // Fixed sleek Machete silhouette (ExtrudeGeometry single solid blade!)
  const machete = new THREE.Group();
  addMesh(new THREE.BoxGeometry(0.038, 0.22, 0.056), mats.leather, 0, -0.08, 0, machete);
  addMesh(new THREE.BoxGeometry(0.048, 0.028, 0.12), mats.darkMetal, 0, 0.035, -0.015, machete);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.022, 0);
  bladeShape.lineTo(0.032, 0);
  bladeShape.lineTo(0.052, 0.56);
  bladeShape.lineTo(-0.01, 0.72);
  bladeShape.lineTo(-0.026, 0.58);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.012, bevelEnabled: false });
  bladeGeo.center();
  const bladeMesh = addMesh(bladeGeo, mats.steel, 0, 0.39, -0.01, machete);
  bladeMesh.rotation.y = Math.PI / 2;
  machete.visible = false;
  camera.add(machete);

  // Bone Club
  const club = new THREE.Group();
  addMesh(new THREE.CylinderGeometry(0.035, 0.028, 0.85, 6), mats.bone, 0, 0.12, 0, club);
  addSkull(mats, 0, 0.56, 0, club, 0.78);
  club.visible = false;
  camera.add(club);

  // Bow
  const bow = new THREE.Group();
  const bowBody = addMesh(new THREE.TorusGeometry(0.45, 0.02, 6, 16, Math.PI * 0.92), mats.wood, 0, 0, 0.12, bow);
  bowBody.rotation.y = Math.PI / 2;
  bowBody.rotation.z = -Math.PI * 0.46;
  addMesh(new THREE.CylinderGeometry(0.004, 0.004, 0.86, 4), mats.cloth, 0, 0, 0.22, bow).rotation.x = 0.05;
  const bowArrow = new THREE.Group();
  addMesh(new THREE.CylinderGeometry(0.01, 0.01, 0.82, 5), mats.wood, 0, 0, 0, bowArrow).rotation.x = Math.PI / 2;
  addMesh(new THREE.ConeGeometry(0.024, 0.09, 4), mats.bone, 0, 0, -0.44, bowArrow).rotation.x = -Math.PI / 2;
  bowArrow.position.set(0.02, 0, -0.08);
  bow.add(bowArrow);
  bow.position.set(-0.24, -0.18, -0.62);
  bow.rotation.set(0.04, 0.12, 0.15);
  bow.visible = false;
  camera.add(bow);

  // Molotov
  const molotov = new THREE.Group();
  addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8), mats.glassAmber, 0, 0, 0, molotov);
  addMesh(new THREE.CylinderGeometry(0.024, 0.05, 0.12, 8), mats.glassAmber, 0, 0.16, 0, molotov);
  addMesh(new THREE.BoxGeometry(0.045, 0.12, 0.045), mats.cloth, 0, 0.25, 0, molotov);
  const molotovFlame = addMesh(new THREE.ConeGeometry(0.06, 0.18, 6), mats.fireOuter, 0, 0.34, 0, molotov);
  molotov.position.set(0.36, -0.34, -0.6);
  molotov.visible = false;
  camera.add(molotov);

  // Firearms
  const gun = new THREE.Group();
  addMesh(new THREE.BoxGeometry(0.055, 0.16, 0.075), mats.leather, 0, -0.11, 0.08, gun);
  const gunBody = addMesh(new THREE.BoxGeometry(0.068, 0.095, 0.44), mats.darkMetal, 0, 0, -0.05, gun);
  const gunBarrel = addMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), mats.darkMetal, 0, 0.015, -0.35, gun);
  gunBarrel.rotation.x = Math.PI / 2;
  const gunBarrel2 = addMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), mats.darkMetal, 0.036, 0.015, -0.35, gun);
  gunBarrel2.rotation.x = Math.PI / 2;
  gunBarrel2.visible = false;
  const gunStock = addMesh(new THREE.BoxGeometry(0.06, 0.13, 0.44), mats.wood, 0, -0.035, 0.32, gun);
  gun.visible = false;
  camera.add(gun);

  // Flare Gun
  const flare = new THREE.Group();
  addMesh(new THREE.BoxGeometry(0.055, 0.15, 0.07), mats.darkMetal, 0, -0.1, 0.06, flare);
  addMesh(new THREE.BoxGeometry(0.07, 0.09, 0.24), mats.flareOrange, 0, 0, -0.04, flare);
  addMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.22, 8), mats.flareOrange, 0, 0.015, -0.22, flare).rotation.x = Math.PI / 2;
  flare.visible = false;
  camera.add(flare);

  const muzzleLight = new THREE.PointLight(0xffcf78, 0, 18);
  muzzleLight.position.set(0.26, -0.16, -1.2);
  camera.add(muzzleLight);

  // Torch
  const torch = new THREE.Group();
  addMesh(new THREE.CylinderGeometry(0.034, 0.042, 0.78, 6), mats.wood, 0, 0, 0, torch);
  addMesh(new THREE.SphereGeometry(0.075, 6, 5), mats.cloth, 0, 0.38, 0, torch);
  const torchFlame = addMesh(new THREE.ConeGeometry(0.11, 0.32, 6), mats.fireOuter, 0, 0.54, 0, torch);
  const torchLight = new THREE.PointLight(0xff9438, 0, 32, 0.75);
  torchLight.position.set(0, 0.62, 0);
  torch.add(torchLight);
  torch.position.set(-0.42, -0.36, -0.68);
  torch.rotation.x = -0.24;
  torch.visible = false;
  camera.add(torch);

  // Strong, clear directional flashlight beam (runs on batteries!)
  const flashlight = new THREE.SpotLight(0xfff1d6, 0, 88, 0.56, 0.5, 0.65);
  flashlight.position.set(0.18, -0.06, 0);
  flashlight.target.position.set(0, -0.04, -18);
  camera.add(flashlight);
  camera.add(flashlight.target);

  return {
    axe,
    axeSteelEdge,
    spear,
    spearBoneHead,
    spearStoneHead,
    machete,
    club,
    bow,
    bowArrow,
    molotov,
    molotovFlame,
    gun,
    gunBarrel,
    gunBarrel2,
    gunStock,
    gunBody,
    flare,
    muzzleLight,
    torch,
    torchFlame,
    torchLight,
    flashlight,
  };
}
