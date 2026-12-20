import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AMMO_LABELS,
  BERRIES,
  CYCLE_SECONDS,
  LOCATIONS,
  RECIPES,
  RESOURCE_LABELS,
  SAVE_KEY,
  WEAPONS,
  WORLD_HALF,
  createInitialInventory,
  createRng,
  getTerrainHeight,
  trailFactor,
} from './constants';
import { GameAudio } from './audio';
import { CaveCollider, CaveDef, CaveLootEntry, buildAllCaves, buildSurfaceCaveEntrance } from './caves';
import {
  AnimalKind,
  AnimalRig,
  CannibalRig,
  MaterialLib,
  MutantKind,
  MutantRig,
  ViewWeaponRig,
  addMesh,
  addSkull,
  buildStructureModel,
  createAnimalModel,
  createCannibalModel,
  createMaterials,
  createMutantModel,
  createViewWeapons,
} from './models';
import { TextureSet, createProceduralTextures, disposeTextures } from './textures';
import {
  AmmoType,
  CompassMark,
  GraphicsQuality,
  HudSnapshot,
  Inventory,
  RecipeSpec,
  ResourceKey,
  SaveState,
  WeaponId,
} from './types';

interface Collider {
  x: number;
  z: number;
  r: number;
  dead?: boolean;
  wall?: boolean;
  treeType?: number;
  instIdx?: number;
  hp?: number;
  scale?: number;
}

interface FallingTree {
  g: THREE.Group;
  t: number;
  axis: THREE.Vector3;
  dx: number;
  dz: number;
  col: Collider;
}

interface WorldItem {
  mesh: THREE.Group;
  kind: 'w' | 's' | 'f' | 'm' | 'bn' | 'sk' | 'cl' | 'al' | 'lf' | 'rp' | 'ft' | 'rm' | 'med' | 'bat';
  x: number;
  z: number;
  bobPhase: number;
  inCaveId: number;
}

interface FireObj {
  x: number;
  z: number;
  rad: number;
  burnSpeed: number;
  torch?: boolean;
  effigy?: boolean;
  light: THREE.PointLight;
  fl: THREE.Mesh;
  fl2?: THREE.Mesh;
}

interface TrapObj {
  x: number;
  z: number;
  cd: number;
}

interface RainCollectorObj {
  x: number;
  z: number;
  water: number;
}

interface ChestObj {
  x: number;
  z: number;
  lid: THREE.Group;
  open: boolean;
  inCaveId: number;
  loot: CaveLootEntry[];
}

interface BerryBushObj {
  x: number;
  z: number;
  type: number;
  idx: number;
  left: boolean;
  regrowAt: number;
}

interface CannibalEntity extends CannibalRig {
  x: number;
  z: number;
  hx: number;
  hz: number;
  gi: number;
  inCaveId: number;
  state: 0 | 1 | 2 | 9;
  hp: number;
  maxHp: number;
  cd: number;
  stun: number;
  delay: number;
  wt: number;
  wp: [number, number] | null;
  tree: Collider | null;
  ph: number;
  mv: number;
  fx: number;
  fz: number;
  face: number;
  side: number;
  fall: number;
  afraid: boolean;
  watch: number;
  hop: number;
  chase: number;
  wind: number;
  burning: number;
  corpseBurn: number;
  corpseIgnited: boolean;
  carried: boolean;
  burnedOut: boolean;
  burnDelay: number;
}

interface MutantEntity extends MutantRig {
  x: number;
  z: number;
  hx: number;
  hz: number;
  inCaveId: number;
  state: 0 | 2 | 9;
  hp: number;
  maxHp: number;
  dmg: number;
  speed: number;
  cd: number;
  stun: number;
  ph: number;
  roarCd: number;
  fall: number;
  burning: number;
  skinned: boolean;
  wind: number;
}

interface AnimalEntity extends AnimalRig {
  x: number;
  z: number;
  yaw: number;
  hp: number;
  alive: boolean;
  fleeT: number;
  chargeT: number;
  wanderT: number;
  targetX: number;
  targetZ: number;
  ph: number;
  hitCd: number;
  respawnAt: number;
}

interface ProjectileObj {
  mesh: THREE.Object3D;
  kind: 'arrow' | 'molotov' | 'flare';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  dmg: number;
  light?: THREE.PointLight;
}

interface FirePoolObj {
  group: THREE.Group;
  x: number;
  z: number;
  rad: number;
  life: number;
  maxLife: number;
  light: THREE.PointLight;
  flames: THREE.Mesh[];
}

interface ParticleObj {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  scale0: number;
  grow: number;
}

interface SmokePlume {
  x: number;
  y: number;
  z: number;
  timer: number;
}

const _m4 = new THREE.Matrix4();
const _m4b = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _vec3 = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _col = new THREE.Color();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

const DAY_FOG = new THREE.Color(0x9aa39a);
const NIGHT_FOG = new THREE.Color(0x050810);
const CAVE_FOG = new THREE.Color(0x020204);
const DUSK_FOG = new THREE.Color(0x6e4635);
const HEMI_DAY = new THREE.Color(0xc8d0cf);
const HEMI_NIGHT = new THREE.Color(0x162238);
const SUN_DAY = new THREE.Color(0xf2e4c9);
const SUN_DUSK = new THREE.Color(0xe68242);
const TMP_COLOR = new THREE.Color();

export class NedashkyEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private isSoftwareGl: boolean;
  public isTouch: boolean;
  private quality: GraphicsQuality;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private skyDome: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private stars: THREE.Points;

  private tex: TextureSet;
  private mats: MaterialLib;
  private weaponsRig: ViewWeaponRig;
  private audio = new GameAudio();

  private rng = createRng(1337);
  private colliders: Collider[] = [];
  private caveColliders: CaveCollider[] = [];
  private caves: CaveDef[] = [];
  private pineMeshes: THREE.InstancedMesh[] = [];
  private birchMeshes: THREE.InstancedMesh[] = [];
  private berryMesh: THREE.InstancedMesh | null = null;
  private berryBases: THREE.Matrix4[] = [];
  private fallingTrees: FallingTree[] = [];
  private items: WorldItem[] = [];
  private fires: FireObj[] = [];
  private traps: TrapObj[] = [];
  private rainCollectors: RainCollectorObj[] = [];
  private shelters: { x: number; z: number }[] = [];
  private chests: ChestObj[] = [];
  private bushes: BerryBushObj[] = [];
  private cannibals: CannibalEntity[] = [];
  private mutants: MutantEntity[] = [];
  private animals: AnimalEntity[] = [];
  private projectiles: ProjectileObj[] = [];
  private firePools: FirePoolObj[] = [];
  private particles: ParticleObj[] = [];
  private smokePlumes: SmokePlume[] = [];
  private built: { k: number; x: number; z: number; rot: number }[] = [];
  private felled: string[] = [];
  private discovered = new Set<string>();
  private knownBerries: Record<number, boolean> = {};

  private leafPoints: THREE.Points;
  private leafPos: Float32Array;
  private fireflyPoints: THREE.Points;
  private fireflyPos: Float32Array;

  private torchFireObj: FireObj;
  private wellPos = { x: -65, z: 94 };

  // Cave transition state
  private inCaveId = -1;
  private caveFadeT = 0;

  // Player state
  private player = {
    x: 0,
    z: 0,
    y: getTerrainHeight(0, 0) + 1.7,
    vy: 0,
    vx: 0,
    vz: 0,
    yaw: Math.PI * 0.72,
    pitch: 0,
    ground: true,
    hp: 100,
    st: 100,
    hu: 100,
    th: 100,
    stDelay: 0,
    tired: false,
    stepT: 0,
    bob: 0,
    running: false,
    crouching: false,
    eyeH: 1.7,
  };

  private inv: Inventory = createInitialInventory();
  private ownedWeapons: number[] = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  private weapon: WeaponId = 0;
  private spearUses = 0;
  private flashOn = false;
  private torchOn = false;
  private torchPct = 100;
  private batteryPct = 100;
  private carriedCorpse: CannibalEntity | null = null;

  // Game flow state
  private locked = false;
  private started = false;
  private dead = false;
  private sleeping = false;
  private craftOpen = false;
  private bagOpen = false;
  private pauseOpen = false;
  private tod = 0.14;
  private day = 1;
  private night = 0;
  private duskNotified = false;
  private elapsed = 0;
  private regenTimer = 18;
  private patrolDay = 1;
  private kills = 0;
  private mutantKills = 0;
  private bonesBurned = 0;
  private animalsHunted = 0;

  // Combat / placement
  private swing = -1;
  private hitDone = false;
  private recoil = 0;
  private shotCd = 0;
  private muzzleT = 0;
  private bowCharging = false;
  private bowCharge = 0;
  private shake = 0;
  private hurtT = 0;
  private hitMarker = 0;
  private poisonT = 0;
  private poisonDmg = 0;
  private hbT = 0;
  private howlT = 18;
  private place: { k: number; rot: number; ok: boolean; x: number; z: number; radius: number } | null = null;
  private ghostMesh: THREE.Group | null = null;
  private hintText: string | null = null;
  private hintTimer = 0;
  private locationToast: { title: string; subtitle: string } | null = null;
  private locToastTimer = 0;
  private hasSave = false;

  // Shared particle geometries & materials
  private pSmokeGeo = new THREE.IcosahedronGeometry(0.28, 0);
  private pSmokeMat = new THREE.MeshBasicMaterial({ color: 0x3b3833, transparent: true, opacity: 0.42, depthWrite: false });
  private pEmberMat = new THREE.MeshBasicMaterial({ color: 0xffaa38 });
  private pChipMat = new THREE.MeshStandardMaterial({ color: 0x705030, roughness: 0.9 });
  private pBloodMat = new THREE.MeshBasicMaterial({ color: 0x8f1a16 });

  // Input state
  private keys: Record<string, boolean> = {};
  private joy = { x: 0, y: 0 };
  private runBtn = false;
  private hudTimer = 0;
  private frameId = 0;
  private disposed = false;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundResize: () => void;
  private boundPointerLock: () => void;
  private boundContextLost: (e: Event) => void;

  constructor(container: HTMLElement, onHud: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.isTouch =
      window.matchMedia('(pointer:coarse)').matches ||
      ('ontouchstart' in window && window.innerWidth < 1100);
    this.quality = this.isTouch ? 'medium' : 'high';

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isTouch,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    const initDpr = this.isSoftwareGl
      ? 1
      : this.quality === 'high'
        ? Math.min(window.devicePixelRatio, this.isTouch ? 1.25 : 2)
        : 1;
    this.renderer.setPixelRatio(initDpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.quality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = DAY_FOG.clone();
    this.scene.fog = new THREE.FogExp2(DAY_FOG.getHex(), 0.017);

    // Procedural reflections — dynamically scaled on High, disabled on Medium/Low for massive mobile FPS gain
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = this.quality === 'high' ? 0.28 : 0;
    pmrem.dispose();

    // Far plane tuned to fog limit so sky dome never clips while avoiding wasted distant rasterization
    const initFar = this.quality === 'high' ? 260 : 195;
    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, initFar);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.hemiLight = new THREE.HemisphereLight(HEMI_DAY, 0x3b3220, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(SUN_DAY, 1.05);
    this.sunLight.position.set(-45, 68, 35);
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
    this.sunLight.castShadow = !this.isSoftwareGl && this.quality === 'high';
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const sc = this.sunLight.shadow.camera;
    sc.left = -58;
    sc.right = 58;
    sc.top = 58;
    sc.bottom = -58;
    sc.near = 1;
    sc.far = 175;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.02;

    // Sky dome locked just inside the far clip plane so it never clips into a dark circle on any quality
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthFunc: THREE.LessEqualDepth,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x5d7079) },
        uHorizon: { value: DAY_FOG.clone() },
        uSunDir: { value: new THREE.Vector3(-0.4, 0.5, 0.3).normalize() },
        uSunColor: { value: new THREE.Color(0xffe9c2) },
        uNight: { value: 0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vDir = normalize(position);
          vec4 p = projectionMatrix * viewMatrix * wp;
          gl_Position = p.xyww;
          gl_Position.z = p.w * 0.99999;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uNight;
        varying vec3 vDir;
        void main() {
          float h = clamp((vDir.y - 0.02) / 0.98, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, pow(h, 0.58));
          float sunDot = max(dot(normalize(vDir), uSunDir), 0.0);
          float glow = pow(sunDot, 12.0) * (0.45 - 0.4 * uNight);
          float disc = smoothstep(0.9965, 0.999, sunDot) * (1.0 - uNight * 0.75);
          col += uSunColor * (glow + disc * 1.1);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(120, 20, 12), this.skyMat);
    this.skyDome.frustumCulled = false;
    this.skyDome.renderOrder = -100;
    this.scene.add(this.skyDome);

    // Night stars tracking player position (inside far clip plane for all quality presets)
    const starCount = 260;
    const starArr = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.85 + 0.08);
      const r = 115;
      starArr[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starArr[i * 3 + 1] = Math.cos(phi) * r;
      starArr[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starArr, 3));
    this.stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xcad6f5, size: 1.0, transparent: true, opacity: 0, depthWrite: false, fog: false })
    );
    this.stars.frustumCulled = false;
    this.stars.renderOrder = -90;
    this.scene.add(this.stars);

    this.tex = createProceduralTextures(this.renderer);
    this.mats = createMaterials(this.tex);
    this.weaponsRig = createViewWeapons(this.camera, this.mats);
    this.torchFireObj = {
      x: 0,
      z: 0,
      rad: 8.5,
      burnSpeed: 0,
      torch: true,
      light: this.weaponsRig.torchLight,
      fl: this.weaponsRig.torchFlame,
    };

    // Build expanded surface world + deep multi-chamber caves + wildlife
    this.buildTerrain();
    this.buildForest();
    this.buildAllLocations();
    this.buildDeepCaves();
    this.buildVegetationAndBerries();
    this.buildGroundItems();
    this.buildCannibalPatrols();
    this.buildWildlife();

    // Falling autumn leaves (kept lean for smooth mobile FPS)
    const leafCount = 110;
    this.leafPos = new Float32Array(leafCount * 3);
    const leafCol = new Float32Array(leafCount * 3);
    const lPal = [
      [0.82, 0.44, 0.12],
      [0.92, 0.72, 0.16],
      [0.58, 0.28, 0.11],
      [0.68, 0.56, 0.18],
    ];
    for (let i = 0; i < leafCount; i++) {
      this.leafPos[i * 3] = this.rnd(-28, 28);
      this.leafPos[i * 3 + 1] = this.rnd(0, 14);
      this.leafPos[i * 3 + 2] = this.rnd(-28, 28);
      leafCol.set(lPal[i % lPal.length], i * 3);
    }
    const leafGeo = new THREE.BufferGeometry();
    leafGeo.setAttribute('position', new THREE.BufferAttribute(this.leafPos, 3));
    leafGeo.setAttribute('color', new THREE.BufferAttribute(leafCol, 3));
    this.leafPoints = new THREE.Points(
      leafGeo,
      new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0.85 })
    );
    this.leafPoints.frustumCulled = false;
    this.scene.add(this.leafPoints);

    // Night fireflies
    const ffCount = 60;
    this.fireflyPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      this.fireflyPos[i * 3] = this.rnd(-30, 30);
      this.fireflyPos[i * 3 + 1] = this.rnd(0.6, 3.8);
      this.fireflyPos[i * 3 + 2] = this.rnd(-30, 30);
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(this.fireflyPos, 3));
    this.fireflyPoints = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({ color: 0xe6f28a, size: 0.1, transparent: true, opacity: 0, fog: false })
    );
    this.fireflyPoints.frustumCulled = false;
    this.scene.add(this.fireflyPoints);

    this.hasSave = !!localStorage.getItem(SAVE_KEY);
    if (this.hasSave) {
      this.loadGame();
    }
    this.updateWeaponVisuals();

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundResize = this.handleResize.bind(this);
    this.boundPointerLock = this.handlePointerLockChange.bind(this);
    this.boundContextLost = (e) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    document.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('resize', this.boundResize);
    document.addEventListener('pointerlockchange', this.boundPointerLock);
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud();
    this.tick();
  }

  private getGroundY(x: number, z: number): number {
    return this.inCaveId >= 0 ? 0 : getTerrainHeight(x, z);
  }

  private rnd(a: number, b: number) {
    return a + this.rng() * (b - a);
  }

  private pickSpot(minDist: number, avoidTrail = false): [number, number] {
    for (let tries = 0; tries < 60; tries++) {
      const x = this.rnd(-WORLD_HALF + 20, WORLD_HALF - 20);
      const z = this.rnd(-WORLD_HALF + 20, WORLD_HALF - 20);
      if (Math.hypot(x, z) < minDist) continue;
      if (avoidTrail && trailFactor(x, z) > 0.35) continue;
      return [x, z];
    }
    return [this.rnd(30, 120), this.rnd(30, 120)];
  }

  private toWorld(ox: number, oz: number, rot: number, lx: number, lz: number): [number, number] {
    const cs = Math.cos(rot);
    const sn = Math.sin(rot);
    return [ox + lx * cs + lz * sn, oz - lx * sn + lz * cs];
  }

  private clearTrees(x: number, z: number, r: number) {
    for (const c of this.colliders) {
      if (!c.dead && c.treeType !== undefined && Math.hypot(c.x - x, c.z - z) < r) {
        this.hideTree(c);
      }
    }
  }

  private hideTree(c: Collider) {
    c.dead = true;
    c.r = -1;
    const arr = c.treeType === 1 ? this.birchMeshes : this.pineMeshes;
    arr.forEach((im) => {
      if (c.instIdx !== undefined) {
        im.setMatrixAt(c.instIdx, _zeroMat);
        im.instanceMatrix.needsUpdate = true;
      }
    });
  }

  private buildTerrain() {
    const segs = 112;
    const geo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors: number[] = [];

    const mossCol = new THREE.Color(0x4c582b);
    const needleCol = new THREE.Color(0x52452a);
    const leafCol = new THREE.Color(0x6e542a);
    const dirtCol = new THREE.Color(0x594a34);
    const rockCol = new THREE.Color(0x5a5850);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const n = Math.sin(x * 0.05) * Math.cos(z * 0.045) * 0.5 + 0.5;
      const tr = trailFactor(x, z);
      const base = n > 0.65 ? mossCol : n > 0.35 ? needleCol : leafCol;
      _col.copy(base).multiplyScalar(0.86 + this.rng() * 0.26);
      if (tr > 0.02) _col.lerp(dirtCol, tr * 0.78);
      if (y > 7.5) _col.lerp(rockCol, Math.min(0.65, (y - 7.5) / 11));
      colors.push(_col.r, _col.g, _col.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.tex.ground,
      roughness: 0.96,
      metalness: 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private addInstancedLayer(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    bases: THREE.Matrix4[],
    yOff: number,
    colors?: THREE.Color[],
    castShadow = false,
    targetList?: THREE.InstancedMesh[]
  ) {
    const im = new THREE.InstancedMesh(geo, mat, bases.length);
    const trans = new THREE.Matrix4().makeTranslation(0, yOff, 0);
    for (let i = 0; i < bases.length; i++) {
      im.setMatrixAt(i, _m4b.copy(bases[i]).multiply(trans));
      if (colors) im.setColorAt(i, colors[i]);
    }
    im.castShadow = castShadow;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    this.scene.add(im);
    if (targetList) targetList.push(im);
    return im;
  }

  private composeBase(x: number, y: number, z: number, ry: number, sx: number, sy = sx, sz = sx): THREE.Matrix4 {
    _quat.setFromEuler(_euler.set(0, ry, 0));
    return _m4.compose(_vec3.set(x, y, z), _quat, _scale.set(sx, sy, sz)).clone();
  }

  private buildForest() {
    const pines: THREE.Matrix4[] = [];
    const birches: THREE.Matrix4[] = [];
    const birchCols: THREE.Color[] = [];
    const bPal = [0xdba21c, 0xc9781f, 0xb8a32f, 0xe3bd3e, 0x99882a].map((c) => new THREE.Color(c));

    for (let i = 0; i < 680; i++) {
      const [x, z] = this.pickSpot(11, true);
      const s = this.rnd(0.85, 1.62);
      pines.push(this.composeBase(x, getTerrainHeight(x, z), z, this.rnd(0, 6.28), s));
      this.colliders.push({ x, z, r: 0.48 * s, treeType: 0, instIdx: i, hp: 4, scale: s });
    }
    for (let i = 0; i < 300; i++) {
      const [x, z] = this.pickSpot(11, true);
      const s = this.rnd(0.82, 1.42);
      birches.push(this.composeBase(x, getTerrainHeight(x, z), z, this.rnd(0, 6.28), s));
      birchCols.push(bPal[i % bPal.length].clone().multiplyScalar(this.rnd(0.88, 1.12)));
      this.colliders.push({ x, z, r: 0.34 * s, treeType: 1, instIdx: i, hp: 3, scale: s });
    }

    const leafMatWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const pineMat1 = new THREE.MeshStandardMaterial({ color: 0x1d3b26, roughness: 0.92, flatShading: true });
    const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x24472e, roughness: 0.9, flatShading: true });
    const pineMat3 = new THREE.MeshStandardMaterial({ color: 0x2b5234, roughness: 0.88, flatShading: true });

    this.addInstancedLayer(new THREE.CylinderGeometry(0.22, 0.34, 3.6, 7), this.mats.bark, pines, 1.8, undefined, true, this.pineMeshes);
    this.addInstancedLayer(new THREE.ConeGeometry(2.4, 4.2, 7), pineMat1, pines, 4.3, undefined, true, this.pineMeshes);
    this.addInstancedLayer(new THREE.ConeGeometry(1.85, 3.6, 7), pineMat2, pines, 6.3, undefined, true, this.pineMeshes);
    this.addInstancedLayer(new THREE.ConeGeometry(1.18, 3.1, 7), pineMat3, pines, 8.1, undefined, false, this.pineMeshes);

    this.addInstancedLayer(new THREE.CylinderGeometry(0.14, 0.22, 6.8, 7), this.mats.birch, birches, 3.4, undefined, true, this.birchMeshes);
    this.addInstancedLayer(new THREE.IcosahedronGeometry(1.6, 1), leafMatWhite, birches, 6.9, birchCols, true, this.birchMeshes);
    this.addInstancedLayer(
      new THREE.IcosahedronGeometry(1.12, 0),
      leafMatWhite,
      birches,
      5.7,
      birchCols.map((c) => c.clone().multiplyScalar(0.84)),
      false,
      this.birchMeshes
    );
  }

  private addChest(x: number, z: number, rot: number, loot: CaveLootEntry[], tier: 1 | 2 | 3, inCaveId = -1) {
    const g = new THREE.Group();
    const y = inCaveId >= 0 ? 0 : getTerrainHeight(x, z);
    g.position.set(x, y, z);
    g.rotation.y = rot;
    const bodyMat =
      tier === 3
        ? new THREE.MeshStandardMaterial({ color: 0x3b482e, roughness: 0.65, metalness: 0.28 })
        : tier === 2
          ? this.mats.rust
          : this.mats.wood;
    addMesh(new THREE.BoxGeometry(1.04, 0.56, 0.62), bodyMat, 0, 0.28, 0, g, inCaveId < 0);
    const lid = new THREE.Group();
    lid.position.set(0, 0.56, -0.31);
    addMesh(new THREE.BoxGeometry(1.06, 0.14, 0.64), bodyMat, 0, 0.07, 0.31, lid, inCaveId < 0);
    addMesh(new THREE.BoxGeometry(0.12, 0.08, 0.04), this.mats.darkMetal, 0, 0.02, 0.63, lid);
    g.add(lid);
    addMesh(new THREE.BoxGeometry(0.08, 0.58, 0.64), this.mats.darkMetal, -0.38, 0.29, 0, g);
    addMesh(new THREE.BoxGeometry(0.08, 0.58, 0.64), this.mats.darkMetal, 0.38, 0.29, 0, g);
    this.scene.add(g);

    if (inCaveId >= 0) this.caveColliders.push({ x, z, r: 0.58, wall: true });
    else this.colliders.push({ x, z, r: 0.58, wall: true });

    const bonusPool: CaveLootEntry[] = [
      { kind: 'inv', key: 'f', amount: 1 },
      { kind: 'inv', key: 'cl', amount: 2 },
      { kind: 'inv', key: 'al', amount: 1 },
      { kind: 'inv', key: 'rp', amount: 1 },
      { kind: 'ammo', key: 'p', amount: 5 },
      { kind: 'ammo', key: 's', amount: 3 },
      { kind: 'ammo', key: 'r', amount: 4 },
      { kind: 'inv', key: 'med', amount: 1 },
      { kind: 'inv', key: 'bat', amount: 1 },
    ];
    const extras: CaveLootEntry[] = [];
    for (let i = 0; i < (tier >= 2 ? 1 : 0); i++) {
      extras.push(bonusPool[Math.floor(this.rng() * bonusPool.length)]);
    }
    this.chests.push({ x, z, lid, open: false, inCaveId, loot: loot.concat(extras) });
  }

  private addWorldItem(kind: WorldItem['kind'], x: number, z: number, inCaveId = -1) {
    const g = new THREE.Group();
    const y = inCaveId >= 0 ? 0 : getTerrainHeight(x, z);
    g.position.set(x, y, z);
    if (kind === 'w') {
      addMesh(new THREE.CylinderGeometry(0.13, 0.16, 1.65, 6), this.mats.bark, 0, 0.15, 0, g, inCaveId < 0).rotation.z = Math.PI / 2;
      g.rotation.y = this.rnd(0, 6.28);
    } else if (kind === 's') {
      addMesh(new THREE.DodecahedronGeometry(0.24, 0), this.mats.rock, 0, 0.16, 0, g, inCaveId < 0);
    } else if (kind === 'f') {
      addMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.13, 8), this.mats.steel, 0, 0.07, 0, g);
    } else if (kind === 'm') {
      addMesh(new THREE.CylinderGeometry(0.03, 0.04, 0.16, 5), this.mats.bone, 0, 0.08, 0, g);
      addMesh(new THREE.SphereGeometry(0.15, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb5321e, roughness: 0.6 }), 0, 0.16, 0, g);
    } else if (kind === 'bn') {
      addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.56, 6), this.mats.bone, 0, 0.09, 0, g).rotation.z = Math.PI / 2;
      addMesh(new THREE.SphereGeometry(0.055, 6, 5), this.mats.bone, -0.28, 0.09, 0, g);
      addMesh(new THREE.SphereGeometry(0.055, 6, 5), this.mats.bone, 0.28, 0.09, 0, g);
      g.rotation.y = this.rnd(0, 6.28);
    } else if (kind === 'sk') {
      addSkull(this.mats, 0, 0.15, 0, g, 0.95);
    } else if (kind === 'cl') {
      addMesh(new THREE.BoxGeometry(0.36, 0.07, 0.28), this.mats.cloth, 0, 0.05, 0, g);
    } else if (kind === 'al') {
      addMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.26, 8), this.mats.glassAmber, 0, 0.13, 0, g);
    } else if (kind === 'rp') {
      addMesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12), this.mats.cloth, 0, 0.06, 0, g).rotation.x = Math.PI / 2;
    } else if (kind === 'ft') {
      addMesh(new THREE.BoxGeometry(0.08, 0.02, 0.28), this.mats.bone, 0, 0.06, 0, g);
    } else if (kind === 'rm') {
      addMesh(new THREE.BoxGeometry(0.28, 0.1, 0.2), this.mats.blood, 0, 0.06, 0, g);
    } else if (kind === 'med') {
      addMesh(new THREE.BoxGeometry(0.28, 0.12, 0.22), new THREE.MeshStandardMaterial({ color: 0xe6e6e0, roughness: 0.6 }), 0, 0.07, 0, g);
      addMesh(new THREE.BoxGeometry(0.14, 0.13, 0.04), this.mats.blood, 0, 0.07, 0, g);
    } else if (kind === 'bat') {
      const body = addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 10), this.mats.darkMetal, 0, 0.07, 0, g);
      body.rotation.z = Math.PI / 2;
      const band = addMesh(new THREE.CylinderGeometry(0.062, 0.062, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0xe0aa2b, roughness: 0.35, metalness: 0.3 }), 0.05, 0.07, 0, g);
      band.rotation.z = Math.PI / 2;
      const tip = addMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), this.mats.steel, 0.12, 0.07, 0, g);
      tip.rotation.z = Math.PI / 2;
      g.rotation.y = this.rnd(0, 6.28);
    } else {
      addMesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), this.mats.canvasTent, 0, 0.06, 0, g);
    }
    this.scene.add(g);
    this.items.push({ mesh: g, kind, x, z, bobPhase: this.rnd(0, 6.28), inCaveId });
  }

  private addItemDirect(kind: WorldItem['kind'], x: number, z: number, inCaveId = -1) {
    this.addWorldItem(kind, x, z, inCaveId);
  }

  private buildHouse(
    ox: number,
    oz: number,
    rot: number,
    opts: { w: number; l: number; h: number; wallMat: THREE.Material; roof?: 'gable' | 'flat'; ruin?: boolean; loot?: CaveLootEntry[]; tier?: 1 | 2 | 3 }
  ) {
    const g = new THREE.Group();
    g.position.set(ox, getTerrainHeight(ox, oz) - 0.12, oz);
    g.rotation.y = rot;
    const hw = opts.w / 2;
    const hl = opts.l / 2;
    const h = opts.h;
    const rh = () => (opts.ruin ? h * this.rnd(0.45, 0.98) : h);

    let hh = rh();
    addMesh(new THREE.BoxGeometry(0.32, hh, opts.l), opts.wallMat, -hw, hh / 2, 0, g, true);
    hh = rh();
    addMesh(new THREE.BoxGeometry(0.32, hh, opts.l), opts.wallMat, hw, hh / 2, 0, g, true);
    hh = rh();
    addMesh(new THREE.BoxGeometry(opts.w + 0.3, hh, 0.32), opts.wallMat, 0, hh / 2, -hl, g, true);
    const sw = (opts.w - 1.7) / 2;
    for (const s of [-1, 1]) {
      hh = rh();
      addMesh(new THREE.BoxGeometry(sw, hh, 0.32), opts.wallMat, s * (0.85 + sw / 2), hh / 2, hl, g, true);
    }
    if (!opts.ruin) addMesh(new THREE.BoxGeometry(1.75, 0.65, 0.32), opts.wallMat, 0, h - 0.32, hl, g, true);
    addMesh(new THREE.BoxGeometry(opts.w - 0.3, 0.12, opts.l - 0.3), this.mats.darkWood, 0, 0.06, 0, g);

    for (const s of [-1, 1]) {
      addMesh(new THREE.BoxGeometry(0.08, 0.92, 1.0), this.mats.windowDark, s * (hw + 0.17), 1.45, -0.6, g);
      addMesh(new THREE.BoxGeometry(0.14, 0.1, 1.15), this.mats.darkWood, s * (hw + 0.17), 0.96, -0.6, g);
    }

    if (opts.roof === 'gable') {
      const tilt = 0.52;
      const lp = (hw + 0.45) / Math.cos(tilt);
      for (const s of [-1, 1]) {
        const panel = addMesh(new THREE.BoxGeometry(lp, 0.15, opts.l + 0.7), this.mats.slate, s * lp * Math.cos(tilt) * 0.5, h + lp * Math.sin(tilt) * 0.5, 0, g, true);
        panel.rotation.z = -s * tilt;
      }
      const r = opts.w / 1.732;
      const sc = (hw * Math.tan(tilt)) / (1.5 * r);
      for (const s of [-1, 1]) {
        const gable = addMesh(new THREE.CylinderGeometry(r, r, 0.32, 3), opts.wallMat, 0, h + (r / 2) * sc, s * hl, g);
        gable.scale.set(1, 1, sc);
        gable.rotation.x = -Math.PI / 2;
      }
      addMesh(new THREE.BoxGeometry(0.55, 1.4, 0.55), this.mats.rock, hw * 0.45, h + 1.5, -hl * 0.35, g, true);
    } else if (opts.roof === 'flat') {
      addMesh(new THREE.BoxGeometry(opts.w + 0.5, 0.28, opts.l + 0.5), this.mats.concrete, 0, h + 0.14, 0, g, true);
    }
    this.scene.add(g);

    for (let z = -hl + 0.6; z <= hl - 0.5; z += 1.2) {
      for (const x of [-hw, hw]) {
        const [wx, wz] = this.toWorld(ox, oz, rot, x, z);
        this.colliders.push({ x: wx, z: wz, r: 0.66, wall: true });
      }
    }
    for (let x = -hw + 1; x <= hw - 0.9; x += 1.35) {
      const [wx, wz] = this.toWorld(ox, oz, rot, x, -hl);
      this.colliders.push({ x: wx, z: wz, r: 0.72, wall: true });
    }
    for (let x = 1.85; x < hw; x += 1.35) {
      for (const s of [-1, 1]) {
        const [wx, wz] = this.toWorld(ox, oz, rot, s * x, hl);
        this.colliders.push({ x: wx, z: wz, r: 0.72, wall: true });
      }
    }

    if (opts.loot) {
      const [cx, cz] = this.toWorld(ox, oz, rot, 0, -hl + 1.05);
      this.addChest(cx, cz, rot, opts.loot, opts.tier || 1);
    }
    this.clearTrees(ox, oz, Math.max(opts.w, opts.l) + 4.5);
  }

  private buildTotem(x: number, z: number, withLight = true) {
    const g = new THREE.Group();
    g.position.set(x, getTerrainHeight(x, z), z);
    addMesh(new THREE.CylinderGeometry(0.12, 0.17, 5.2, 6), this.mats.darkWood, 0, 2.6, 0, g, true);
    for (let i = 0; i < 4; i++) {
      const t = addMesh(new THREE.TorusGeometry(0.5, 0.18, 6, 10), this.mats.darkMetal, 0, 0.25 + i * 0.42, 0, g);
      t.rotation.x = Math.PI / 2;
      t.rotation.z = this.rnd(-0.15, 0.15);
    }
    for (let i = 0; i < 4; i++) {
      addSkull(this.mats, this.rnd(-0.14, 0.14), 2.7 + i * 0.56, 0.2, g, 0.92);
    }
    addMesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 5), this.mats.bone, 0, 4.1, 0.05, g).rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 3.1;
      const pz = Math.sin(a) * 3.1;
      addMesh(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 5), this.mats.darkWood, px, 1.15, pz, g);
      addSkull(this.mats, px, 2.42, pz, g, 0.85);
    }
    if (withLight) {
      // Emissive warning flame avoids expensive per-pixel PointLight cost on totems
      addMesh(new THREE.ConeGeometry(0.16, 0.42, 5), this.mats.fireOuter, 0, 4.35, 0.05, g);
    }
    this.scene.add(g);
    this.colliders.push({ x, z, r: 0.45, wall: true });
  }

  private buildCannibalCamp(cx: number, cz: number, gi: number, withChief = true) {
    this.clearTrees(cx, cz, 19);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const hx = cx + Math.cos(a) * 8.0;
      const hz = cz + Math.sin(a) * 8.0;
      const hut = new THREE.Group();
      hut.position.set(hx, getTerrainHeight(hx, hz), hz);
      hut.rotation.y = -a + Math.PI / 2;
      for (let j = 0; j < 7; j++) {
        const pa = (j / 7) * Math.PI * 2;
        const p = addMesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 5), this.mats.darkWood, Math.cos(pa) * 1.15, 1.6, Math.sin(pa) * 1.15, hut, true);
        p.rotation.z = Math.cos(pa) * 0.36;
        p.rotation.x = -Math.sin(pa) * 0.36;
      }
      addMesh(new THREE.ConeGeometry(1.9, 3.0, 7), this.mats.cloth, 0, 1.5, 0, hut, true);
      addSkull(this.mats, 0, 3.15, 0, hut, 1.2);
      this.scene.add(hut);
      this.colliders.push({ x: hx, z: hz, r: 1.5, wall: true });
    }
    const cf = buildStructureModel(1, this.mats, false);
    cf.position.set(cx, getTerrainHeight(cx, cz), cz);
    this.scene.add(cf);
    this.fires.push({ x: cx, z: cz, rad: 15, burnSpeed: 2.2, light: cf.userData.li, fl: cf.userData.fl, fl2: cf.userData.fl2 });
    this.smokePlumes.push({ x: cx, y: getTerrainHeight(cx, cz) + 2.4, z: cz, timer: 0 });
    this.buildTotem(cx + 5.2, cz - 5.2, true);
    this.addChest(cx - 2.6, cz + 2.4, 0.9, [
      { kind: 'inv', key: 'bn', amount: 4 },
      { kind: 'inv', key: 'sk', amount: 2 },
      { kind: 'inv', key: 'al', amount: 2 },
      { kind: 'inv', key: 'cl', amount: 3 },
      { kind: 'ammo', key: 'p', amount: 6 },
    ], 2);
    this.spawnCannibalGroup(cx, cz, 3, gi, 'scout');
    if (withChief) this.spawnCannibalGroup(cx + 3, cz - 2, 1, gi + 1, 'chief');
  }

  private buildAllLocations() {
    const locById = (id: string) => LOCATIONS.find((l) => l.id === id)!;

    // 1. Village Nedashky (-72, 86)
    const V = locById('village');
    this.clearTrees(V.x, V.z, 30);
    this.buildHouse(V.x, V.z, 0.2, { w: 5.4, l: 6.8, h: 2.5, wallMat: this.mats.plaster, roof: 'gable', loot: [{ kind: 'inv', key: 'f', amount: 2 }, { kind: 'inv', key: 'cl', amount: 2 }], tier: 1 });
    this.buildHouse(V.x + 15, V.z - 7, 1.75, { w: 5.2, l: 6.4, h: 2.5, wallMat: this.mats.plaster, roof: 'gable', loot: [{ kind: 'inv', key: 'al', amount: 1 }, { kind: 'inv', key: 'cl', amount: 3 }], tier: 1 });
    this.buildHouse(V.x - 13, V.z - 15, -0.5, { w: 5.6, l: 7.2, h: 2.5, wallMat: this.mats.wood, roof: 'gable', loot: [{ kind: 'inv', key: 'rp', amount: 2 }, { kind: 'inv', key: 'w', amount: 4 }], tier: 1 });

    // Village well
    this.wellPos = { x: V.x + 7, z: V.z + 8 };
    {
      const g = new THREE.Group();
      g.position.set(this.wellPos.x, getTerrainHeight(this.wellPos.x, this.wellPos.z), this.wellPos.z);
      addMesh(new THREE.CylinderGeometry(0.78, 0.84, 0.92, 10), this.mats.rock, 0, 0.46, 0, g, true);
      addMesh(new THREE.CylinderGeometry(0.56, 0.56, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0x0b1c24, roughness: 0.1, metalness: 0.3 }), 0, 0.88, 0, g);
      for (const s of [-0.72, 0.72]) addMesh(new THREE.BoxGeometry(0.12, 2.05, 0.12), this.mats.darkWood, s, 1.5, 0, g, true);
      addMesh(new THREE.BoxGeometry(1.95, 0.12, 1.35), this.mats.slate, 0, 2.55, 0, g, true).rotation.z = 0.08;
      addMesh(new THREE.CylinderGeometry(0.14, 0.12, 0.22, 6), this.mats.wood, 0, 1.32, 0, g);
      this.scene.add(g);
      this.colliders.push({ x: this.wellPos.x, z: this.wellPos.z, r: 1.0, wall: true });
    }

    // Old tractor
    {
      const tx = V.x - 21;
      const tz = V.z - 2;
      const g = new THREE.Group();
      g.position.set(tx, getTerrainHeight(tx, tz), tz);
      g.rotation.y = 0.8;
      addMesh(new THREE.BoxGeometry(1.45, 1.0, 2.65), this.mats.rust, 0, 1.1, 0.3, g, true);
      addMesh(new THREE.BoxGeometry(1.52, 1.4, 1.3), this.mats.rust, 0, 2.0, -0.6, g, true);
      addMesh(new THREE.BoxGeometry(1.72, 0.12, 1.5), this.mats.darkMetal, 0, 2.75, -0.6, g);
      addMesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 6), this.mats.darkMetal, 0.4, 1.9, 1.1, g);
      const wheels: [number, number, number, number][] = [[-0.95, 0.8, -0.7, 0.8], [0.95, 0.8, -0.7, 0.8], [-0.75, 0.45, 1.4, 0.45], [0.75, 0.45, 1.4, 0.45]];
      wheels.forEach(([wx, wy, wz, r]) => addMesh(new THREE.CylinderGeometry(r, r, 0.42, 10), this.mats.darkMetal, wx, wy, wz, g, true).rotation.z = Math.PI / 2);
      this.scene.add(g);
      this.colliders.push({ x: tx, z: tz, r: 1.5, wall: true });
    }

    // Bus stop
    {
      const bx = V.x + 20;
      const bz = V.z + 16;
      const g = new THREE.Group();
      g.position.set(bx, getTerrainHeight(bx, bz), bz);
      g.rotation.y = 0.3;
      for (const px of [-1.3, 1.3]) for (const pz of [-0.5, 0.5]) addMesh(new THREE.CylinderGeometry(0.05, 0.05, 2.35, 5), this.mats.darkMetal, px, 1.17, pz, g);
      addMesh(new THREE.BoxGeometry(3.1, 0.12, 1.4), this.mats.rust, 0, 2.38, 0, g, true).rotation.z = 0.1;
      addMesh(new THREE.BoxGeometry(2.05, 0.12, 0.42), this.mats.wood, 0, 0.52, -0.4, g);
      addMesh(new THREE.BoxGeometry(2.85, 1.45, 0.06), this.mats.slate, 0, 1.32, -0.52, g);
      this.scene.add(g);
      this.colliders.push({ x: bx, z: bz, r: 1.1, wall: true });
    }
    this.buildTotem(V.x - 28, V.z + 18);
    this.smokePlumes.push({ x: V.x, y: getTerrainHeight(V.x, V.z) + 5.2, z: V.z, timer: 0 });

    // 2. Tourist Camp (68, -56)
    {
      const C = locById('camp');
      this.clearTrees(C.x, C.z, 13);
      for (let i = 0; i < 2; i++) {
        const tx = C.x + (i === 0 ? -3.4 : 3.2);
        const tz = C.z + (i === 0 ? -1.8 : 2.1);
        const tent = new THREE.Group();
        tent.position.set(tx, getTerrainHeight(tx, tz), tz);
        tent.rotation.y = i === 0 ? 0.55 : -1.1;
        const body = addMesh(new THREE.ConeGeometry(1.6, 1.85, 4), i === 0 ? this.mats.canvasTent : this.mats.canvasBlue, 0, 0.92, 0, tent, true);
        body.rotation.y = Math.PI / 4;
        body.scale.set(1.1, 1, 1.35);
        this.scene.add(tent);
        this.colliders.push({ x: tx, z: tz, r: 1.25, wall: true });
      }
      const cf = buildStructureModel(0, this.mats, false);
      cf.position.set(C.x, getTerrainHeight(C.x, C.z), C.z);
      this.scene.add(cf);
      this.fires.push({ x: C.x, z: C.z, rad: 10, burnSpeed: 1, light: cf.userData.li, fl: cf.userData.fl, fl2: cf.userData.fl2 });
      this.smokePlumes.push({ x: C.x, y: getTerrainHeight(C.x, C.z) + 1.8, z: C.z, timer: 0 });
      this.addChest(C.x + 1.4, C.z - 3.2, 0.4, [
        { kind: 'inv', key: 'cl', amount: 3 },
        { kind: 'inv', key: 'al', amount: 1 },
        { kind: 'inv', key: 'rp', amount: 1 },
        { kind: 'inv', key: 'f', amount: 2 },
      ], 1);
      this.addItemDirect('w', C.x - 1.8, C.z + 2.5);
      this.addItemDirect('ft', C.x + 2.4, C.z - 0.5);
    }

    // 3. Plane Crash Site (145, -135) — iconic The Forest starter wreck!
    {
      const P = locById('plane');
      this.clearTrees(P.x, P.z, 22);
      const g = new THREE.Group();
      g.position.set(P.x, getTerrainHeight(P.x, P.z), P.z);
      g.rotation.y = 0.72;
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xbec2c4, roughness: 0.45, metalness: 0.42 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0x8f2e24, roughness: 0.6, metalness: 0.2 });
      // Broken fuselage shell
      const fuse = addMesh(new THREE.CylinderGeometry(1.9, 1.9, 12.5, 12, 1, true), bodyMat, 0, 1.65, 0, g, true);
      fuse.rotation.x = Math.PI / 2;
      fuse.rotation.z = 0.14;
      fuse.material = bodyMat.clone();
      (fuse.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      // Red airline stripe
      addMesh(new THREE.BoxGeometry(3.86, 0.42, 12.0), stripeMat, 0, 1.8, 0, g);
      // Torn wings
      addMesh(new THREE.BoxGeometry(10.5, 0.28, 2.8), bodyMat, 6.2, 1.1, -1.2, g, true).rotation.set(0.08, 0.18, -0.14);
      addMesh(new THREE.BoxGeometry(7.2, 0.26, 2.4), bodyMat, -5.8, 0.85, 2.8, g, true).rotation.set(-0.08, -0.42, 0.18);
      // Tail fin
      addMesh(new THREE.BoxGeometry(0.32, 3.8, 2.6), stripeMat, 0, 3.4, -5.8, g, true).rotation.x = -0.25;
      // Scattered suitcases
      for (let i = 0; i < 6; i++) {
        addMesh(new THREE.BoxGeometry(0.68, 0.28, 0.48), i % 2 ? this.mats.leather : this.mats.canvasBlue, this.rnd(-7, 7), 0.16, this.rnd(-8, 9), g, true).rotation.y = this.rnd(0, 3.14);
      }
      this.scene.add(g);
      for (let z = -5; z <= 5; z += 2.5) {
        for (const s of [-1.8, 1.8]) {
          const [wx, wz] = this.toWorld(P.x, P.z, 0.72, s, z);
          this.colliders.push({ x: wx, z: wz, r: 0.72, wall: true });
        }
      }
      this.smokePlumes.push({ x: P.x, y: getTerrainHeight(P.x, P.z) + 2.8, z: P.z, timer: 0 });
      this.addChest(P.x + 2.2, P.z + 5.2, 0.5, [
        { kind: 'inv', key: 'med', amount: 1 },
        { kind: 'inv', key: 'al', amount: 2 },
        { kind: 'inv', key: 'cl', amount: 4 },
        { kind: 'inv', key: 'f', amount: 2 },
      ], 2);
      this.addItemDirect('cl', P.x - 3.2, P.z + 6.0);
      this.addItemDirect('al', P.x + 4.4, P.z + 2.2);
    }

    // 4. Hunter's Cabin (62, 220) — survival & bow ammo
    {
      const H = locById('cabin');
      this.buildHouse(H.x, H.z, 3.0, {
        w: 4.9,
        l: 5.8,
        h: 2.45,
        wallMat: this.mats.darkWood,
        roof: 'gable',
        tier: 2,
        loot: [
          { kind: 'ammo', key: 'a', amount: 10 },
          { kind: 'ammo', key: 's', amount: 6 },
          { kind: 'inv', key: 'rm', amount: 2 },
          { kind: 'inv', key: 'f', amount: 2 },
        ],
      });
    }

    // 5. Concrete Bunker (-255, 82) — armor & ammo (best weapons moved deep inside caves!)
    {
      const B = locById('bunker');
      this.buildHouse(B.x, B.z, 1.2, {
        w: 6.4,
        l: 8.4,
        h: 3.0,
        wallMat: this.mats.concrete,
        roof: 'flat',
        tier: 3,
        loot: [
          { kind: 'ammo', key: 'r', amount: 10 },
          { kind: 'ammo', key: 'p', amount: 10 },
          { kind: 'inv', key: 'med', amount: 2 },
          { kind: 'inv', key: 'al', amount: 2 },
        ],
      });
      const mast = new THREE.Group();
      mast.position.set(B.x - 1.2, getTerrainHeight(B.x, B.z) + 3.0, B.z + 1.1);
      addMesh(new THREE.CylinderGeometry(0.06, 0.14, 7.5, 6), this.mats.darkMetal, 0, 3.75, 0, mast);
      addMesh(new THREE.SphereGeometry(0.22, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff2820, fog: false }), 0, 7.6, 0, mast);
      this.scene.add(mast);
    }

    // 6. Ruined Church (185, 245)
    {
      const R = locById('ruins');
      this.buildHouse(R.x, R.z, 2.2, {
        w: 6.4,
        l: 11.4,
        h: 4.6,
        wallMat: this.mats.plaster,
        ruin: true,
        tier: 2,
        loot: [
          { kind: 'inv', key: 'med', amount: 2 },
          { kind: 'inv', key: 'sk', amount: 2 },
          { kind: 'ammo', key: 'p', amount: 8 },
          { kind: 'inv', key: 'al', amount: 2 },
        ],
      });
    }

    // 7. Lookout Watchtower (-48, -248) — Pistol!
    {
      const T = locById('tower');
      const g = new THREE.Group();
      g.position.set(T.x, getTerrainHeight(T.x, T.z), T.z);
      for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
        addMesh(new THREE.CylinderGeometry(0.14, 0.19, 9.6, 6), this.mats.darkWood, a, 4.8, b, g, true);
        this.colliders.push({ x: T.x + a, z: T.z + b, r: 0.42, wall: true });
      }
      for (const y of [3.0, 6.5]) {
        for (const [a, b, r] of [[0, -1.6, 0], [0, 1.6, 0], [-1.6, 0, Math.PI / 2], [1.6, 0, Math.PI / 2]]) {
          const brace = addMesh(new THREE.BoxGeometry(3.6, 0.1, 0.1), this.mats.wood, a, y, b, g);
          brace.rotation.y = r;
          brace.rotation.z = 0.58;
        }
      }
      addMesh(new THREE.BoxGeometry(4.0, 0.22, 4.0), this.mats.wood, 0, 9.6, 0, g, true);
      addMesh(new THREE.ConeGeometry(3.2, 1.9, 4), this.mats.slate, 0, 11.7, 0, g, true).rotation.y = Math.PI / 4;
      this.scene.add(g);
      this.addChest(T.x + 0.5, T.z, 0, [
        { kind: 'own', key: 6 }, // Pistol PM on surface!
        { kind: 'ammo', key: 'p', amount: 12 },
        { kind: 'inv', key: 'f', amount: 2 },
      ], 2);
      this.clearTrees(T.x, T.z, 11);
    }

    // 8. Abandoned UAZ Truck (278, 148)
    {
      const W = locById('wreck');
      const rot = 0.6;
      const g = new THREE.Group();
      g.position.set(W.x, getTerrainHeight(W.x, W.z), W.z);
      g.rotation.set(0, rot, 0.08, 'YXZ');
      addMesh(new THREE.BoxGeometry(2.0, 0.95, 4.4), this.mats.rust, 0, 0.92, 0, g, true);
      addMesh(new THREE.BoxGeometry(1.9, 0.95, 2.3), this.mats.rust, 0, 1.85, 0.3, g, true);
      addMesh(new THREE.BoxGeometry(1.65, 0.52, 0.06), this.mats.windowDark, 0, 1.9, -0.86, g);
      for (const [a, b] of [[-1.02, 1.35], [1.02, 1.35], [-1.02, -1.35]]) {
        addMesh(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 10), this.mats.darkMetal, a, 0.46, b, g).rotation.z = Math.PI / 2;
      }
      this.scene.add(g);
      for (const d of [-1.4, 0, 1.4]) {
        const [cx, cz] = this.toWorld(W.x, W.z, rot, 0, d);
        this.colliders.push({ x: cx, z: cz, r: 1.15, wall: true });
      }
      const [lx, lz] = this.toWorld(W.x, W.z, rot, 2.7, 0);
      this.addChest(lx, lz, rot, [
        { kind: 'inv', key: 'med', amount: 1 },
        { kind: 'inv', key: 'rp', amount: 2 },
        { kind: 'inv', key: 'al', amount: 2 },
        { kind: 'ammo', key: 's', amount: 6 },
      ], 2);
      this.clearTrees(W.x, W.z, 9);
    }

    // 9. Old Sawmill (-215, -48)
    {
      const S = locById('sawmill');
      this.clearTrees(S.x, S.z, 17);
      const shed = new THREE.Group();
      shed.position.set(S.x, getTerrainHeight(S.x, S.z), S.z);
      shed.rotation.y = 0.4;
      for (const px of [-3.6, 3.6]) for (const pz of [-2.4, 2.4]) {
        addMesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 6), this.mats.darkWood, px, 1.6, pz, shed, true);
      }
      addMesh(new THREE.BoxGeometry(8.2, 0.18, 5.8), this.mats.slate, 0, 3.3, 0, shed, true).rotation.z = 0.14;
      for (let row = 0; row < 3; row++) {
        for (let k = 0; k < 4 - row; k++) {
          addMesh(new THREE.CylinderGeometry(0.22, 0.24, 4.0, 6), this.mats.bark, -1.5, 0.25 + row * 0.36, -1.1 + k * 0.48 + row * 0.24, shed, true).rotation.z = Math.PI / 2;
        }
      }
      addMesh(new THREE.BoxGeometry(2.2, 0.9, 1.1), this.mats.wood, 1.8, 0.45, 0.5, shed, true);
      addMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 12), this.mats.steel, 1.8, 0.95, 0.5, shed).rotation.x = Math.PI / 2;
      this.scene.add(shed);
      this.colliders.push({ x: S.x - 1.4, z: S.z, r: 1.7, wall: true });
      this.addChest(S.x + 2.8, S.z + 2.2, 0.4, [
        { kind: 'inv', key: 'w', amount: 8 },
        { kind: 'inv', key: 'rp', amount: 3 },
        { kind: 'inv', key: 'cl', amount: 4 },
      ], 1);
    }

    // 10. Forest Cemetery (118, -225)
    {
      const Cem = locById('cemetery');
      this.clearTrees(Cem.x, Cem.z, 16);
      for (let i = 0; i < 12; i++) {
        const gx = Cem.x + ((i % 4) - 1.5) * 3.8 + this.rnd(-0.4, 0.4);
        const gz = Cem.z + (Math.floor(i / 4) - 1) * 4.4 + this.rnd(-0.4, 0.4);
        const cross = new THREE.Group();
        cross.position.set(gx, getTerrainHeight(gx, gz), gz);
        cross.rotation.set(this.rnd(-0.14, 0.14), this.rnd(-0.3, 0.3), this.rnd(-0.12, 0.12));
        addMesh(new THREE.BoxGeometry(0.12, 1.65, 0.08), this.mats.darkWood, 0, 0.82, 0, cross, true);
        addMesh(new THREE.BoxGeometry(0.76, 0.11, 0.08), this.mats.darkWood, 0, 1.24, 0, cross, true);
        this.scene.add(cross);
      }
      this.addChest(Cem.x, Cem.z - 6.8, 0, [
        { kind: 'inv', key: 'bn', amount: 5 },
        { kind: 'inv', key: 'sk', amount: 2 },
        { kind: 'inv', key: 'al', amount: 2 },
      ], 2);
      this.addItemDirect('sk', Cem.x + 2.2, Cem.z - 1.5);
      this.addItemDirect('bn', Cem.x - 2.6, Cem.z + 1.8);
    }

    // 11 & 12. Two Cannibal Camps!
    const CE = locById('cannibal_east');
    const CW = locById('cannibal_west');
    this.buildCannibalCamp(CE.x, CE.z, 10, true);
    this.buildCannibalCamp(CW.x, CW.z, 14, true);

    // 13-15. Surface Cave Entrance Portals
    for (const loc of LOCATIONS) {
      if (loc.kind === 'cave' && loc.caveId !== undefined) {
        this.clearTrees(loc.x, loc.z, 14);
        buildSurfaceCaveEntrance(this.scene, this.mats, loc.x, loc.z, this.colliders, this.rng);
      }
    }
  }

  private buildDeepCaves() {
    const entrances = LOCATIONS.filter((l) => l.kind === 'cave' && l.caveId !== undefined).map((l) => ({
      caveId: l.caveId!,
      x: l.x,
      z: l.z,
    }));
    const { caves, caveColliders } = buildAllCaves(this.scene, this.mats, entrances, this.rng);
    this.caves = caves;
    this.caveColliders = caveColliders;

    for (const cave of this.caves) {
      for (const ch of cave.chests) {
        this.addChest(ch.x, ch.z, ch.rot, ch.loot, ch.tier, cave.id);
      }
      for (const it of cave.items) {
        this.addWorldItem(it.kind, it.x, it.z, cave.id);
      }
      for (const en of cave.enemies) {
        this.spawnCannibalGroup(en.x, en.z, en.count, 30 + cave.id * 5, en.variant, cave.id);
      }
      for (const mu of cave.mutants) {
        this.spawnMutant(mu.x, mu.z, mu.kind, cave.id);
      }
    }
  }

  private buildVegetationAndBerries() {
    const grassCount = 2400;
    const grassBases: THREE.Matrix4[] = [];
    const grassCols: THREE.Color[] = [];
    const gPal = [0x4c5d26, 0x5c6928, 0x6f6829, 0x3b4d22, 0x7c5a27].map((c) => new THREE.Color(c));
    for (let i = 0; i < grassCount; i++) {
      const [x, z] = this.pickSpot(1.5, true);
      const s = this.rnd(0.75, 1.55);
      grassBases.push(this.composeBase(x, getTerrainHeight(x, z), z, this.rnd(0, 6.28), s * 1.15, s * 1.2, s * 1.15));
      grassCols.push(gPal[Math.floor(this.rng() * gPal.length)].clone().multiplyScalar(this.rnd(0.84, 1.16)));
    }
    const grassGeo = new THREE.ConeGeometry(0.18, 0.62, 3);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
    this.addInstancedLayer(grassGeo, grassMat, grassBases, 0.25, grassCols, false);

    // Ferns
    const fernBases: THREE.Matrix4[] = [];
    const fernCols: THREE.Color[] = [];
    for (let i = 0; i < 650; i++) {
      const [x, z] = this.pickSpot(4, true);
      const s = this.rnd(0.85, 1.48);
      fernBases.push(this.composeBase(x, getTerrainHeight(x, z), z, this.rnd(0, 6.28), s));
      fernCols.push(new THREE.Color(this.rng() > 0.35 ? 0x3e5c24 : 0x566b28));
    }
    const fGeo = new THREE.ConeGeometry(0.58, 0.75, 5);
    fGeo.scale(1.0, 0.45, 1.25);
    this.addInstancedLayer(fGeo, grassMat, fernBases, 0.22, fernCols, false);

    // Decorative green shrubs
    const shrubBases: THREE.Matrix4[] = [];
    const shrubCols: THREE.Color[] = [];
    for (let i = 0; i < 160; i++) {
      const [x, z] = this.pickSpot(6, true);
      const s = this.rnd(0.65, 1.3);
      shrubBases.push(this.composeBase(x, getTerrainHeight(x, z), z, this.rnd(0, 6.28), s * 1.1, s * 0.78, s * 1.1));
      shrubCols.push(new THREE.Color(this.rng() > 0.4 ? 0x395224 : 0x625e28));
    }
    this.addInstancedLayer(new THREE.IcosahedronGeometry(0.65, 0), grassMat, shrubBases, 0.38, shrubCols, false);

    // Boulders
    const rockBases: THREE.Matrix4[] = [];
    for (let i = 0; i < 180; i++) {
      const [x, z] = this.pickSpot(8, true);
      const s = this.rnd(0.65, 2.35);
      rockBases.push(this.composeBase(x, getTerrainHeight(x, z), z, this.rnd(0, 6.28), s, s * this.rnd(0.55, 0.9), s));
      if (s > 1.25) this.colliders.push({ x, z, r: s * 0.8, wall: true });
    }
    this.addInstancedLayer(new THREE.DodecahedronGeometry(1.0, 0), this.mats.rock, rockBases, 0.32, undefined, true);

    // Fallen mossy logs
    for (let i = 0; i < 90; i++) {
      const [x, z] = this.pickSpot(8, true);
      const log = addMesh(new THREE.CylinderGeometry(0.24, 0.32, this.rnd(3.0, 5.2), 6), this.mats.bark, x, getTerrainHeight(x, z) + 0.16, z, this.scene, false);
      log.rotation.order = 'YXZ';
      log.rotation.set(0, this.rnd(0, 6.28), Math.PI / 2);
    }

    // 110 Berry bushes (6 distinct species — barely fill hunger so hunting matters!)
    const bushBases: THREE.Matrix4[] = [];
    const bushCols: THREE.Color[] = [];
    const berryBases: THREE.Matrix4[] = [];
    const berryCols: THREE.Color[] = [];
    for (let i = 0; i < 110; i++) {
      const type = i % BERRIES.length;
      const spec = BERRIES[type];
      const [x, z] = this.pickSpot(6, true);
      const y = getTerrainHeight(x, z);
      const baseM = this.composeBase(x, y, z, this.rnd(0, 6.28), spec.scale[0], spec.scale[1], spec.scale[2]);
      bushBases.push(baseM);
      bushCols.push(new THREE.Color(spec.bushColor));

      for (let k = 0; k < (spec.single ? 1 : 4); k++) {
        const a = (k / 4) * 6.28 + this.rnd(0, 0.6);
        const br = spec.single ? 0 : 0.36 * spec.scale[0];
        const by = spec.single ? 0.38 : 0.44 * spec.scale[1] + this.rnd(-0.1, 0.12);
        const bm = this.composeBase(x + Math.cos(a) * br, y + by, z + Math.sin(a) * br, 0, spec.single ? 1.45 : 1);
        berryBases.push(bm);
        berryCols.push(new THREE.Color(spec.color));
      }
      this.bushes.push({ x, z, type, idx: i, left: true, regrowAt: 0 });
    }
    this.berryBases = berryBases;
    this.addInstancedLayer(new THREE.DodecahedronGeometry(0.62, 0), grassMat, bushBases, 0.38, bushCols, false);
    this.berryMesh = this.addInstancedLayer(
      new THREE.SphereGeometry(0.085, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }),
      berryBases,
      0,
      berryCols,
      false
    );
  }

  private buildGroundItems() {
    const counts: [WorldItem['kind'], number][] = [
      ['w', 85],
      ['s', 55],
      ['f', 12],
      ['m', 26],
      ['cl', 24],
      ['al', 10],
      ['rp', 10],
      ['ft', 22],
      ['bn', 12],
      ['bat', 18],
    ];
    for (const [k, n] of counts) {
      for (let i = 0; i < n; i++) {
        const [x, z] = this.pickSpot(k === 'w' || k === 's' ? 4 : 10);
        this.addWorldItem(k, x, z);
      }
    }
  }

  private spawnCannibalGroup(
    x: number,
    z: number,
    count: number,
    gi: number,
    variant: 'scout' | 'crawler' | 'chief' = 'scout',
    inCaveId = -1
  ) {
    for (let i = 0; i < count; i++) {
      const rx = x + this.rnd(-3.5, 3.5);
      const rz = z + this.rnd(-3.5, 3.5);
      const scale = variant === 'chief' ? 1.08 : this.rnd(0.92, 1.08);
      const rig = createCannibalModel(this.mats, this.tex, variant, scale);
      rig.root.position.set(rx, inCaveId >= 0 ? 0 : getTerrainHeight(rx, rz), rz);
      this.scene.add(rig.root);

      // Tankier cannibals! Do NOT increase speed so player can still flee.
      const maxHp = variant === 'chief' ? 18 : variant === 'crawler' ? 12 : 9;
      this.cannibals.push({
        ...rig,
        x: rx,
        z: rz,
        hx: x,
        hz: z,
        gi,
        inCaveId,
        state: 0,
        hp: maxHp,
        maxHp,
        cd: 0,
        stun: 0,
        delay: this.rnd(0.15, 0.5),
        wt: this.rnd(1, 4),
        wp: null,
        tree: null,
        ph: this.rnd(0, 6.28),
        mv: 0,
        fx: 0,
        fz: 0,
        face: this.rnd(0, 6.28),
        side: i % 2 === 0 ? 1 : -1,
        fall: 0,
        afraid: false,
        watch: 0,
        hop: 0,
        chase: 0,
        wind: 0,
        burning: 0,
        corpseBurn: 0,
        corpseIgnited: false,
        carried: false,
        burnedOut: false,
        burnDelay: 0,
      });
    }
  }

  private spawnMutant(x: number, z: number, kind: MutantKind, inCaveId: number) {
    const rig = createMutantModel(this.mats, this.tex, kind);
    rig.root.position.set(x, inCaveId >= 0 ? 0 : getTerrainHeight(x, z), z);
    this.scene.add(rig.root);
    const maxHp = kind === 'brute' ? 30 : kind === 'armsy' ? 26 : 22;
    const dmg = kind === 'brute' ? 32 : kind === 'armsy' ? 28 : 24;
    const speed = kind === 'virginia' ? 4.4 : kind === 'armsy' ? 3.8 : 3.4;
    this.mutants.push({
      ...rig,
      x,
      z,
      hx: x,
      hz: z,
      inCaveId,
      state: 0,
      hp: maxHp,
      maxHp,
      dmg,
      speed,
      cd: 0,
      stun: 0,
      ph: this.rnd(0, 6.28),
      roarCd: 1.5,
      fall: 0,
      burning: 0,
      skinned: false,
      wind: 0,
    });
  }

  private buildCannibalPatrols() {
    const zones: [number, number, number, 'scout' | 'chief'][] = [
      [-62, 68, 3, 'scout'],
      [85, -32, 3, 'scout'],
      [62, 195, 2, 'scout'],
      [-185, 65, 3, 'scout'],
      [148, 212, 2, 'scout'],
      [-32, -210, 2, 'scout'],
      [195, 118, 2, 'scout'],
      [-190, -40, 2, 'scout'],
      [110, -195, 2, 'scout'],
    ];
    zones.forEach(([x, z, n, v], gi) => this.spawnCannibalGroup(x, z, n, gi, v));
    this.spawnCannibalGroup(-92, 112, 1, 9, 'chief');
  }

  private spawnAnimal(kind: AnimalKind) {
    const [x, z] = this.pickSpot(16, false);
    const rig = createAnimalModel(this.mats, kind);
    rig.root.position.set(x, getTerrainHeight(x, z), z);
    this.scene.add(rig.root);
    const hp = kind === 'boar' ? 5 : kind === 'deer' ? 4 : 1;
    this.animals.push({
      ...rig,
      x,
      z,
      yaw: this.rnd(0, 6.28),
      hp,
      alive: true,
      fleeT: 0,
      chargeT: 0,
      wanderT: this.rnd(1, 5),
      targetX: x,
      targetZ: z,
      ph: this.rnd(0, 6.28),
      hitCd: 0,
      respawnAt: 0,
    });
  }

  private buildWildlife() {
    const specs: [AnimalKind, number][] = [
      ['rabbit', 16],
      ['deer', 10],
      ['boar', 10],
      ['frog', 12],
    ];
    for (const [k, n] of specs) {
      for (let i = 0; i < n; i++) this.spawnAnimal(k);
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    scale0: number,
    mat: THREE.Material,
    gravity = 0,
    grow = 0
  ) {
    if (this.particles.length > 130) return;
    const mesh = new THREE.Mesh(this.pSmokeGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale0);
    this.scene.add(mesh);
    this.particles.push({ mesh, vx, vy, vz, life, maxLife: life, gravity, scale0, grow });
  }

  private spawnFirePool(x: number, z: number, rad = 3.2, dur = 9) {
    const g = new THREE.Group();
    g.position.set(x, this.getGroundY(x, z), z);
    const flames: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28 + this.rnd(-0.3, 0.3);
      const r = this.rnd(0.2, rad * 0.65);
      const fl = addMesh(
        new THREE.ConeGeometry(this.rnd(0.26, 0.48), this.rnd(0.85, 1.5), 6),
        i % 2 === 0 ? this.mats.fireOuter : this.mats.fireInner,
        Math.cos(a) * r,
        0.48,
        Math.sin(a) * r,
        g
      );
      flames.push(fl);
    }
    const li = new THREE.PointLight(0xff7718, 4.2, 20, 1.3);
    li.position.y = 1.4;
    g.add(li);
    this.scene.add(g);
    this.firePools.push({ group: g, x, z, rad, life: dur, maxLife: dur, light: li, flames });

    if (this.inCaveId < 0) {
      for (const c of this.cannibals) {
        if (c.inCaveId !== this.inCaveId) continue;
        if (Math.hypot(c.x - x, c.z - z) < rad + 1.6) {
          if (c.state === 9) this.igniteCorpse(c);
          else this.igniteCannibal(c);
        }
      }
    } else {
      for (const m of this.mutants) {
        if (m.inCaveId === this.inCaveId && m.state !== 9 && Math.hypot(m.x - x, m.z - z) < rad + 2.0) {
          m.burning = 7.0;
          m.burnGroup.visible = true;
        }
      }
      for (const c of this.cannibals) {
        if (c.inCaveId === this.inCaveId && Math.hypot(c.x - x, c.z - z) < rad + 1.6) {
          if (c.state === 9) this.igniteCorpse(c);
          else this.igniteCannibal(c);
        }
      }
    }
  }

  private igniteCannibal(c: CannibalEntity) {
    c.burning = 6.5;
    c.burnGroup.visible = true;
    c.burnLight.intensity = 2.6;
    if (c.state !== 9) {
      c.state = 2;
      c.stun = 0.6;
      const pan = Math.sin(this.player.yaw - Math.atan2(c.x - this.player.x, c.z - this.player.z));
      this.audio.scream(pan, false, 0.72);
    }
  }

  private igniteCorpse(c: CannibalEntity) {
    if (c.burnedOut || c.corpseIgnited) return;
    c.corpseIgnited = true;
    c.burnGroup.visible = true;
    c.burnLight.intensity = 2.4;
    this.audio.ignite();
    this.showHint('Труп палає... Зачекай кілька секунд на кістки.', 2.6);
  }

  // ===== CAVE TRANSITION =====
  private enterCave(cave: CaveDef) {
    this.caveFadeT = 0.85;
    this.inCaveId = cave.id;
    this.player.x = cave.spawnX;
    this.player.z = cave.spawnZ;
    this.player.y = 1.7;
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.vy = 0;
    this.player.yaw = cave.spawnYaw;
    this.player.pitch = 0;
    this.audio.thump(62, 0.55, 0.35);
    this.locationToast = { title: cave.name, subtitle: cave.subtitle };
    this.locToastTimer = 4.0;
    this.showHint('У печері темно — увімкни ліхтар (F) або факел (T).', 3.5);
    this.emitHud();
  }

  private exitCave() {
    const cave = this.caves.find((c) => c.id === this.inCaveId);
    if (!cave) return;
    this.caveFadeT = 0.85;
    this.inCaveId = -1;
    this.player.x = cave.surfaceOutX;
    this.player.z = cave.surfaceOutZ;
    this.player.y = getTerrainHeight(this.player.x, this.player.z) + 1.7;
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.vy = 0;
    this.audio.thump(84, 0.42, 0.25);
    this.saveGame();
    this.showHint('Ти вибрався на поверхню. Гру автозбережено.', 2.6);
    this.emitHud();
  }

  // ===== PUBLIC API =====
  public enterGame() {
    this.audio.init();
    this.started = true;
    this.pauseOpen = false;
    this.craftOpen = false;
    this.bagOpen = false;
    if (this.isTouch) {
      this.locked = true;
      try {
        const doc = document as Document & { webkitFullscreenElement?: Element | null };
        if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
          const el = document.documentElement as HTMLElement & {
            webkitRequestFullscreen?: () => Promise<void> | void;
          };
          const req = el.requestFullscreen || el.webkitRequestFullscreen;
          if (req) {
            const p = req.call(el);
            if (p && typeof (p as Promise<void>).catch === 'function') {
              (p as Promise<void>).catch(() => {});
            }
          }
        }
      } catch {
        // Ignore if blocked by browser or iframe policy
      }
      try {
        const orient = screen.orientation as ScreenOrientation & {
          lock?: (orientation: string) => Promise<void>;
        };
        orient?.lock?.('landscape')?.catch(() => {});
      } catch {
        // Ignore if unsupported
      }
      this.emitHud();
      return;
    }
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Fallback
    }
    this.locked = true;
    this.emitHud();
  }

  public restartGame() {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  }

  public toggleMute() {
    this.audio.init();
    this.audio.setMuted(!this.audio.muted);
    this.emitHud();
  }

  public setQuality(q: GraphicsQuality) {
    this.quality = q;
    const allowShadows = !this.isSoftwareGl && q === 'high';
    this.renderer.shadowMap.enabled = allowShadows;
    this.sunLight.castShadow = allowShadows;
    const dpr = this.isSoftwareGl
      ? 1
      : q === 'high'
        ? Math.min(window.devicePixelRatio, this.isTouch ? 1.25 : 2)
        : q === 'medium'
          ? 1
          : 0.78;
    this.renderer.setPixelRatio(dpr);
    this.camera.far = q === 'high' ? 260 : q === 'medium' ? 195 : 155;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.emitHud();
  }

  public setJoystick(x: number, y: number) {
    this.joy.x = x;
    this.joy.y = y;
  }

  public addLookDelta(dx: number, dy: number) {
    this.player.yaw -= dx * 0.0052;
    this.player.pitch = Math.max(-1.25, Math.min(1.25, this.player.pitch - dy * 0.0046));
  }

  public setRunPressed(v: boolean) {
    this.runBtn = v;
  }

  public setJumpPressed(v: boolean) {
    this.keys['Space'] = v;
  }

  public toggleCrouch() {
    this.player.crouching = !this.player.crouching;
    this.emitHud();
  }

  public triggerPrimaryDown() {
    if (!this.started || !this.locked || this.dead || this.craftOpen || this.bagOpen || this.sleeping) return;
    if (this.place) {
      if (this.place.ok) {
        const rec = RECIPES.find((r) => r.structKind === this.place?.k);
        if (rec && this.canAfford(rec)) {
          this.spend(rec);
          this.placeStruct(this.place.k, this.place.x, this.place.z, this.place.rot, true);
          this.cancelPlacement();
          this.audio.craft();
          this.showHint(`Побудовано: ${rec.name}`, 2.0);
        }
      } else {
        this.showHint('Тут заважає перешкода або мало місця.', 1.8);
      }
      return;
    }
    const spec = WEAPONS[this.weapon];
    if (spec.kind === 'bow') {
      if (this.inv.am.a <= 0) {
        this.showHint('Немає стріл — змайструй їх у крафті (Tab).', 2.0);
        return;
      }
      this.bowCharging = true;
      this.bowCharge = 0;
      this.audio.bowDraw();
    } else if (spec.kind === 'gun' || spec.kind === 'flare') {
      this.fireWeapon();
    } else if (spec.kind === 'throw') {
      this.throwMolotov();
    } else {
      this.startSwing();
    }
  }

  public triggerPrimaryUp() {
    if (this.bowCharging) {
      this.releaseBow();
    }
  }

  public rotatePlacement() {
    if (this.place) this.place.rot += Math.PI / 4;
  }

  public cancelPlacement() {
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
      this.ghostMesh = null;
    }
    this.place = null;
    this.emitHud();
  }

  public toggleCraft() {
    if (!this.started || this.dead) return;
    this.bagOpen = false;
    this.craftOpen = !this.craftOpen;
    if (this.craftOpen) {
      this.locked = false;
      if (!this.isTouch) document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public toggleBag() {
    if (!this.started || this.dead) return;
    this.craftOpen = false;
    this.bagOpen = !this.bagOpen;
    if (this.bagOpen) {
      this.locked = false;
      if (!this.isTouch) document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public closeModals() {
    this.craftOpen = false;
    this.bagOpen = false;
    this.pauseOpen = false;
    this.emitHud();
  }

  public pauseGame() {
    this.craftOpen = false;
    this.bagOpen = false;
    this.pauseOpen = true;
    this.locked = false;
    if (!this.isTouch) document.exitPointerLock?.();
    this.emitHud();
  }

  public toggleFlash() {
    if (!this.started || this.dead) return;
    if (this.flashOn) {
      this.flashOn = false;
      this.weaponsRig.flashlight.intensity = 0;
      this.audio.click(0.2);
      this.emitHud();
      return;
    }
    if (this.batteryPct <= 0) {
      if (this.inv.bat > 0) {
        this.inv.bat--;
        this.batteryPct = 100;
        this.showHint('Замінено батарейку (+100% заряду ліхтарика).', 2.0);
      } else {
        this.showHint('Ліхтарик розряджено! Знайди батарейку.', 2.2);
        return;
      }
    }
    this.flashOn = true;
    this.weaponsRig.flashlight.intensity = 85;
    this.audio.click(0.2);
    this.emitHud();
  }

  public toggleTorch() {
    if (!this.started || this.dead) return;
    this.torchOn = !this.torchOn;
    this.torchPct = 100;
    if (this.torchOn) this.audio.ignite();
    this.syncTorchVisual();
    this.emitHud();
  }

  private syncTorchVisual() {
    this.weaponsRig.torch.visible = this.torchOn;
    this.weaponsRig.torchLight.intensity = this.torchOn ? 28 : 0;
  }

  public switchWeapon(targetId?: WeaponId) {
    if (targetId !== undefined) {
      if (targetId === 5 && this.inv.mol <= 0) {
        this.showHint('Немає коктейлів Молотова.', 1.8);
        return;
      }
      if (!this.ownedWeapons[targetId]) return;
      this.weapon = targetId;
      this.updateWeaponVisuals();
      this.emitHud();
      return;
    }
    for (let step = 1; step <= 10; step++) {
      const next = ((this.weapon + step) % 10) as WeaponId;
      if (!this.ownedWeapons[next]) continue;
      if (next === 5 && this.inv.mol <= 0) continue;
      this.weapon = next;
      break;
    }
    this.bowCharging = false;
    this.bowCharge = 0;
    this.updateWeaponVisuals();
    this.emitHud();
  }

  private getActiveWeaponName(): string {
    if (this.weapon === 0 && this.inv.sa) return 'Сталева сокира';
    if (this.weapon === 1 && this.inv.bsp) return 'Кістяний спис';
    return WEAPONS[this.weapon].name;
  }

  private updateWeaponVisuals() {
    const r = this.weaponsRig;
    r.axe.visible = this.weapon === 0;
    r.axeSteelEdge.visible = !!this.inv.sa;
    r.spear.visible = this.weapon === 1;
    r.spearBoneHead.visible = !!this.inv.bsp;
    r.spearStoneHead.visible = !this.inv.bsp;
    r.machete.visible = this.weapon === 2;
    r.club.visible = this.weapon === 3;
    r.bow.visible = this.weapon === 4;
    r.bowArrow.visible = this.inv.am.a > 0;
    r.molotov.visible = this.weapon === 5 && this.inv.mol > 0;
    r.flare.visible = this.weapon === 9;

    const isGun = this.weapon === 6 || this.weapon === 7 || this.weapon === 8;
    r.gun.visible = isGun;
    if (isGun) {
      r.gunStock.visible = this.weapon !== 6;
      r.gunBarrel2.visible = this.weapon === 7;
      r.gunBody.scale.set(1, 1, this.weapon === 6 ? 0.65 : 1);
      if (this.weapon === 6) {
        r.gunBarrel.scale.set(0.75, 0.25, 0.75);
        r.gunBarrel.position.set(0, 0.015, -0.22);
      } else if (this.weapon === 7) {
        r.gunBarrel.scale.set(1.05, 0.65, 1.05);
        r.gunBarrel.position.set(-0.02, 0.015, -0.45);
        r.gunBarrel2.scale.set(1.05, 0.65, 1.05);
        r.gunBarrel2.position.set(0.02, 0.015, -0.45);
      } else {
        r.gunBarrel.scale.set(0.72, 0.9, 0.72);
        r.gunBarrel.position.set(0, 0.015, -0.58);
      }
    }
  }

  public canAfford(rec: RecipeSpec): boolean {
    return Object.entries(rec.cost).every(([k, v]) => (this.inv[k as ResourceKey] || 0) >= (v || 0));
  }

  private spend(rec: RecipeSpec) {
    Object.entries(rec.cost).forEach(([k, v]) => {
      this.inv[k as ResourceKey] -= v || 0;
    });
  }

  public craftRecipe(recipeId: string) {
    const rec = RECIPES.find((r) => r.id === recipeId);
    if (!rec) return;
    if (!this.canAfford(rec)) {
      this.showHint('Не вистачає ресурсів.', 1.8);
      return;
    }

    if (rec.action === 'place' && rec.structKind !== undefined) {
      if (this.inCaveId >= 0 && rec.structKind >= 2 && rec.structKind <= 5) {
        this.showHint('Цю споруду можна будувати лише на поверхні.', 2.2);
        return;
      }
      this.craftOpen = false;
      this.place = { k: rec.structKind, rot: 0, ok: true, x: 0, z: 0, radius: rec.radius || 1.8 };
      if (this.ghostMesh) this.scene.remove(this.ghostMesh);
      this.ghostMesh = buildStructureModel(rec.structKind, this.mats, true);
      this.scene.add(this.ghostMesh);
      this.enterGame();
      this.showHint(this.isTouch ? 'Вибери місце — «Став».' : 'ЛКМ — поставити · R — повернути · Esc — скасувати', 3.4);
      return;
    }

    if (recipeId === 'cook_meat' && !this.fires.some((f) => !f.torch && Math.hypot(f.x - this.player.x, f.z - this.player.z) < 4.5)) {
      this.showHint('Підійди ближче до багаття!', 2.2);
      return;
    }

    this.spend(rec);
    switch (recipeId) {
      case 'torch':
        this.inv.t++;
        this.audio.craft();
        this.showHint('Змайстровано факел (T щоб запалити).', 2.2);
        break;
      case 'spear':
        this.ownedWeapons[1] = 1;
        this.spearUses = Math.max(this.spearUses, 12);
        this.weapon = 1;
        this.audio.craft();
        this.showHint('Саморобний спис готовий!', 2.2);
        break;
      case 'bone_spear':
        this.ownedWeapons[1] = 1;
        this.inv.bsp = 1;
        this.spearUses = 24;
        this.weapon = 1;
        this.audio.craft();
        this.showHint('Кістяний спис готовий!', 2.4);
        break;
      case 'bone_club':
        this.ownedWeapons[3] = 1;
        this.weapon = 3;
        this.audio.craft();
        this.showHint('Кістяна дубина з черепом готова!', 2.4);
        break;
      case 'bow':
        this.ownedWeapons[4] = 1;
        this.inv.am.a += 3;
        this.weapon = 4;
        this.audio.craft();
        this.showHint('Мисливський лук готовий (+3 стріли)!', 2.4);
        break;
      case 'arrows':
        this.inv.am.a += 5;
        this.audio.craft();
        this.showHint('Змайстровано 5 стріл.', 2.0);
        break;
      case 'molotov':
        this.inv.mol++;
        this.ownedWeapons[5] = 1;
        this.weapon = 5;
        this.audio.craft();
        this.showHint('Коктейль Молотова готовий!', 2.2);
        break;
      case 'leaf_armor':
        this.inv.armorType = 'leaf';
        this.inv.armorHp = 30;
        this.inv.armorMax = 30;
        this.audio.armorEquip();
        this.showHint('Одягнуто листяну броню (+30 захисту).', 2.4);
        break;
      case 'bone_armor':
        this.inv.armorType = 'bone';
        this.inv.armorHp = 85;
        this.inv.armorMax = 85;
        this.audio.armorEquip();
        this.showHint('Одягнуто кістяну броню (+85 захисту)!', 2.6);
        break;
      case 'creepy_armor':
        this.inv.armorType = 'creepy';
        this.inv.armorHp = 140;
        this.inv.armorMax = 140;
        this.audio.armorEquip();
        this.showHint('Одягнуто моторошну броню з мутанта (+140)!', 3.0);
        break;
      case 'rope':
        this.inv.rp++;
        this.audio.craft();
        this.showHint('Скручено мотузку.', 1.8);
        break;
      case 'herbal':
        this.inv.hb++;
        this.audio.craft();
        this.showHint('Зроблено цілющу мазь.', 1.8);
        break;
      case 'cook_meat':
        this.inv.cm++;
        this.audio.ignite();
        this.showHint('Посмажено шматок м’яса (+46 ситості)!', 2.2);
        break;
    }
    this.updateWeaponVisuals();
    this.emitHud();
  }

  public consumeBagItem(id: string) {
    if (id === 'food' && this.inv.f > 0) {
      this.inv.f--;
      this.player.hu = Math.min(100, this.player.hu + 34);
      this.audio.pickup();
      this.showHint('З’їв консерву (+34 ситості).', 1.8);
    } else if (id === 'cmeat' && this.inv.cm > 0) {
      this.inv.cm--;
      this.player.hu = Math.min(100, this.player.hu + 46);
      this.player.hp = Math.min(100, this.player.hp + 14);
      this.audio.pickup();
      this.showHint('Смачне печене м’ясо (+46 ситості, +14 HP).', 2.0);
    } else if (id === 'rmeat' && this.inv.rm > 0) {
      this.inv.rm--;
      this.player.hu = Math.min(100, this.player.hu + 14);
      if (Math.random() < 0.55) {
        this.poisonT = 11;
        this.poisonDmg = 2.0;
        this.showHint('Сире м’ясо спричинило отруєння! Смаж на багатті.', 2.6);
      } else {
        this.showHint('Сире м’ясо (+14 ситості).', 1.8);
      }
      this.audio.pickup();
    } else if (id === 'med' && this.inv.med > 0) {
      this.inv.med--;
      this.player.hp = Math.min(100, this.player.hp + 55);
      this.poisonT = 0;
      this.audio.pickup();
      this.showHint('Аптечка: +55 здоров’я, отруту знято.', 2.0);
    } else if (id === 'hb' && this.inv.hb > 0) {
      this.inv.hb--;
      this.player.hp = Math.min(100, this.player.hp + 35);
      this.poisonT = 0;
      this.audio.pickup();
      this.showHint('Мазь: +35 здоров’я, отруту знято.', 2.0);
    } else if (id === 'bat' && this.inv.bat > 0) {
      this.inv.bat--;
      this.batteryPct = 100;
      this.audio.click(0.25);
      this.showHint('Батарейку вставлено — ліхтарик заряджено на 100%.', 2.0);
    } else if (id.startsWith('berry_')) {
      const idx = parseInt(id.split('_')[1], 10);
      this.eatBerry(idx);
    }
    this.emitHud();
  }

  private eatBerry(idx: number) {
    if (this.inv.b[idx] <= 0) return;
    this.inv.b[idx]--;
    const b = BERRIES[idx];
    this.knownBerries[idx] = true;
    this.audio.pickup();
    if (b.edible) {
      this.player.hu = Math.min(100, this.player.hu + b.hunger);
      this.player.th = Math.min(100, this.player.th + b.thirst);
      this.showHint(`${b.realName}: лише +${b.hunger} ситості, +${b.thirst} води — треба полювати!`, 2.2);
    } else {
      this.poisonT = b.poisonDur;
      this.poisonDmg = b.poisonDmg;
      this.showHint(`Отруєння! Це ${b.realName.toLowerCase()} — шукай мазь або аптечку!`, 3.0);
    }
  }

  private placeStruct(k: number, x: number, z: number, rot: number, record = true) {
    const g = buildStructureModel(k, this.mats, false);
    g.position.set(x, this.getGroundY(x, z), z);
    g.rotation.y = rot;
    this.scene.add(g);

    if (k === 0 || k === 1 || k === 7) {
      this.fires.push({
        x,
        z,
        rad: g.userData.rad || 10,
        burnSpeed: g.userData.burnSpeed || 1,
        effigy: k === 7,
        light: g.userData.li,
        fl: g.userData.fl,
        fl2: g.userData.fl2,
      });
    } else if (k === 2) {
      for (let i = -1; i <= 1; i++) {
        const [wx, wz] = this.toWorld(x, z, rot, i * 1.1, 0);
        this.colliders.push({ x: wx, z: wz, r: 0.72, wall: true });
      }
    } else if (k === 3) {
      this.shelters.push({ x, z });
      this.colliders.push({ x, z, r: 1.5, wall: true });
    } else if (k === 4) {
      this.traps.push({ x, z, cd: 0 });
    } else if (k === 5) {
      this.rainCollectors.push({ x, z, water: 1 });
      this.colliders.push({ x, z, r: 0.8, wall: true });
    }

    if (record) this.built.push({ k, x, z, rot });
  }

  private startSwing() {
    if (this.swing >= 0 || this.player.tired) return;
    const spec = WEAPONS[this.weapon];
    if (this.player.st < spec.stamina * 0.5) return;
    this.player.st = Math.max(0, this.player.st - spec.stamina);
    this.player.stDelay = 0.75;
    this.swing = 0;
    this.hitDone = false;
    this.audio.swing();
  }

  private doMeleeHit() {
    const spec = WEAPONS[this.weapon];
    const fx = -Math.sin(this.player.yaw);
    const fz = -Math.cos(this.player.yaw);
    let dmg = spec.dmg;
    if (this.weapon === 0 && this.inv.sa) dmg = 2.0;
    if (this.weapon === 1 && this.inv.bsp) dmg = 3.1;

    // 1. Hit Mutants
    let bestM: MutantEntity | null = null;
    let bestMD = spec.reach + 0.85;
    for (const m of this.mutants) {
      if (m.state === 9 || m.inCaveId !== this.inCaveId) continue;
      const dx = m.x - this.player.x;
      const dz = m.z - this.player.z;
      const d = Math.hypot(dx, dz);
      if (d < bestMD && (dx * fx + dz * fz) / (d || 1) > spec.cone * 0.75) {
        bestM = m;
        bestMD = d;
      }
    }
    if (bestM) {
      this.damageMutant(bestM, dmg, fx, fz);
      this.consumeSpearDurability();
      return;
    }

    // 2. Hit Cannibals
    let bestC: CannibalEntity | null = null;
    let bestD = spec.reach;
    for (const c of this.cannibals) {
      if (c.state === 9 || c.inCaveId !== this.inCaveId) continue;
      const dx = c.x - this.player.x;
      const dz = c.z - this.player.z;
      const d = Math.hypot(dx, dz);
      if (d < bestD && (dx * fx + dz * fz) / (d || 1) > spec.cone) {
        bestC = c;
        bestD = d;
      }
    }
    if (bestC) {
      this.damageCannibal(bestC, dmg, fx, fz, this.weapon === 3 ? 2.8 : 1.3);
      this.consumeSpearDurability();
      return;
    }

    // 3. Hit Wild Animals!
    if (this.inCaveId < 0) {
      let bestA: AnimalEntity | null = null;
      let bestAD = spec.reach + 0.35;
      for (const a of this.animals) {
        if (!a.alive) continue;
        const dx = a.x - this.player.x;
        const dz = a.z - this.player.z;
        const d = Math.hypot(dx, dz);
        if (d < bestAD && (dx * fx + dz * fz) / (d || 1) > 0.3) {
          bestA = a;
          bestAD = d;
        }
      }
      if (bestA) {
        this.damageAnimal(bestA, dmg);
        this.consumeSpearDurability();
        return;
      }
    }

    // 4. Chop Trees (surface only)
    if (this.inCaveId < 0 && spec.chopPower) {
      let bestT: Collider | null = null;
      let bestTD = 3.2;
      for (const c of this.colliders) {
        if (c.dead || c.treeType === undefined) continue;
        const dx = c.x - this.player.x;
        const dz = c.z - this.player.z;
        const d = Math.hypot(dx, dz);
        if (d < bestTD && (dx * fx + dz * fz) / (d || 1) > 0.45) {
          bestT = c;
          bestTD = d;
        }
      }
      if (bestT) {
        this.audio.chop();
        this.shake = 0.08;
        bestT.hp = (bestT.hp || 3) - (this.weapon === 0 && this.inv.sa ? 2 : spec.chopPower);
        for (let i = 0; i < 6; i++) {
          this.spawnParticle(
            bestT.x + this.rnd(-0.3, 0.3),
            getTerrainHeight(bestT.x, bestT.z) + 1.3,
            bestT.z + this.rnd(-0.3, 0.3),
            this.rnd(-2, 2),
            this.rnd(1.5, 3.8),
            this.rnd(-2, 2),
            0.48,
            0.35,
            this.pChipMat,
            12
          );
        }
        if (bestT.hp <= 0) {
          this.fellTree(bestT, fx, fz);
        }
      }
    }
  }

  private consumeSpearDurability() {
    if (this.weapon === 1) {
      this.spearUses--;
      if (this.spearUses <= 0) {
        this.ownedWeapons[1] = 0;
        this.inv.bsp = 0;
        this.weapon = 0;
        this.updateWeaponVisuals();
        this.showHint('Спис зламався!', 2.0);
      }
    }
  }

  private damageAnimal(a: AnimalEntity, dmg: number) {
    a.hp -= dmg;
    a.hitCd = 0.25;
    this.hitMarker = 1;
    this.audio.hitFlesh();
    for (let i = 0; i < 6; i++) {
      this.spawnParticle(a.x, getTerrainHeight(a.x, a.z) + 0.4, a.z, this.rnd(-2, 2), this.rnd(1, 3), this.rnd(-2, 2), 0.35, 0.28, this.pBloodMat, 11);
    }
    if (a.hp <= 0) {
      a.alive = false;
      a.root.visible = false;
      a.respawnAt = this.elapsed + 240 + Math.random() * 140;
      this.animalsHunted++;
      const meat = a.kind === 'deer' ? 3 : a.kind === 'boar' ? 2 : 1;
      this.inv.rm += meat;
      if (a.kind === 'boar') {
        this.inv.cl += 1;
        this.showHint(`Впольовано кабана! +${meat} сире м’ясо, +1 тканина`, 2.6);
      } else if (a.kind === 'deer') {
        this.inv.bn += 1;
        this.showHint(`Впольовано оленя! +${meat} сире м’ясо, +1 кістка`, 2.6);
      } else if (a.kind === 'rabbit') {
        this.showHint(`Впольовано зайця! +${meat} сире м’ясо`, 2.2);
      } else {
        this.showHint(`Спіймано жабу! +${meat} сире м’ясо`, 2.2);
      }
      this.audio.pickup();
    } else if (a.kind === 'boar') {
      a.chargeT = 5.5;
      a.fleeT = 0;
    } else {
      a.fleeT = 6.5;
    }
  }

  private damageMutant(m: MutantEntity, dmg: number, fx: number, fz: number) {
    m.hp -= dmg;
    m.stun = 0.28;
    m.state = 2;
    this.hitMarker = 1;
    this.shake = 0.14;
    this.audio.hitFlesh();
    m.skinMat.emissive.setHex(0x881812);
    setTimeout(() => {
      if (m.state !== 9) m.skinMat.emissive.setHex(0x000000);
    }, 140);

    for (let i = 0; i < 8; i++) {
      this.spawnParticle(m.x, this.getGroundY(m.x, m.z) + 1.5, m.z, fx * 2 + this.rnd(-2.4, 2.4), this.rnd(1, 3.6), fz * 2 + this.rnd(-2.4, 2.4), 0.48, 0.36, this.pBloodMat, 11);
    }

    if (m.hp <= 0) {
      m.state = 9;
      m.burnGroup.visible = false;
      m.burnLight.intensity = 0;
      m.eyes.forEach((e) => (e.visible = false));
      this.mutantKills++;
      this.audio.mutantRoar(0, 0.72);
      this.showHint('Мутанта вбито! Підійди і натисни E, щоб зняти шкуру для броні!', 3.6);
    }
  }

  private damageCannibal(c: CannibalEntity, dmg: number, fx: number, fz: number, knock = 1.3) {
    c.hp -= dmg;
    c.stun = 0.38;
    c.delay = 0.35;
    c.state = 2;
    c.x += fx * knock;
    c.z += fz * knock;
    this.hitMarker = 1;
    this.shake = 0.11;
    this.audio.hitFlesh();
    c.skinMat.emissive.setHex(0xaa1a14);
    setTimeout(() => {
      if (c.state !== 9) c.skinMat.emissive.setHex(0x000000);
    }, 140);

    for (let i = 0; i < 7; i++) {
      this.spawnParticle(c.x, this.getGroundY(c.x, c.z) + 1.2, c.z, fx * 2 + this.rnd(-2, 2), this.rnd(1, 3.2), fz * 2 + this.rnd(-2, 2), 0.42, 0.3, this.pBloodMat, 11);
    }

    if (c.hp <= 0) {
      c.state = 9;
      c.fall = 0;
      c.burnGroup.visible = false;
      c.burnLight.intensity = 0;
      c.eyes.forEach((e) => (e.visible = false));
      this.kills++;
      this.inv.cl += 1;
      const pan = Math.sin(this.player.yaw - Math.atan2(c.x - this.player.x, c.z - this.player.z));
      this.audio.scream(pan, true, 0.75);
      this.showHint('Ворог упав! Спали труп (E), щоб добути кістки та череп.', 2.8);
    }
  }

  private fellTree(c: Collider, fx: number, fz: number) {
    const k = `${Math.round(c.x)},${Math.round(c.z)}`;
    if (!this.felled.includes(k)) this.felled.push(k);
    const s = c.scale || 1;
    const g = new THREE.Group();
    g.position.set(c.x, getTerrainHeight(c.x, c.z), c.z);
    if (c.treeType === 1) {
      addMesh(new THREE.CylinderGeometry(0.14 * s, 0.22 * s, 6.8 * s, 7), this.mats.birch, 0, 3.4 * s, 0, g);
      addMesh(new THREE.IcosahedronGeometry(1.5 * s, 1), new THREE.MeshStandardMaterial({ color: 0xdba21c, roughness: 0.9, flatShading: true }), 0, 6.8 * s, 0, g);
    } else {
      addMesh(new THREE.CylinderGeometry(0.22 * s, 0.34 * s, 3.6 * s, 7), this.mats.bark, 0, 1.8 * s, 0, g);
      addMesh(new THREE.ConeGeometry(2.3 * s, 4.2 * s, 7), new THREE.MeshStandardMaterial({ color: 0x24472e, roughness: 0.92, flatShading: true }), 0, 4.3 * s, 0, g);
    }
    this.hideTree(c);
    this.scene.add(g);
    this.fallingTrees.push({ g, t: 0, axis: new THREE.Vector3(-fz, 0, fx).normalize(), dx: fx, dz: fz, col: c });
    const leaves = c.treeType === 1 ? 5 : 4;
    this.inv.lf += leaves;
    this.showHint(`Дерево впало! +${leaves} листя, підбери дрова.`, 2.4);
  }

  private fireWeapon() {
    const spec = WEAPONS[this.weapon];
    if (this.shotCd > 0) return;
    if (spec.ammo && this.inv.am[spec.ammo] <= 0) {
      this.showHint(`Немає набоїв: ${AMMO_LABELS[spec.ammo]}.`, 1.8);
      return;
    }
    if (spec.ammo) this.inv.am[spec.ammo]--;
    this.shotCd = spec.cd;
    this.recoil = this.weapon === 7 ? 1.3 : 1.0;
    this.muzzleT = 0.08;
    this.shake = this.weapon === 7 ? 0.22 : 0.14;
    this.weaponsRig.muzzleLight.intensity = 6;

    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation);
    if (spec.kind === 'flare') {
      this.audio.gunshot('fl');
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), this.mats.fireInner);
      const li = new THREE.PointLight(0xff4e1c, 5.0, 28, 1.2);
      mesh.add(li);
      mesh.position.set(this.player.x, this.player.y - 0.15, this.player.z).addScaledVector(dir, 0.8);
      this.scene.add(mesh);
      this.projectiles.push({ mesh, kind: 'flare', x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, vx: dir.x * 38, vy: dir.y * 38 + 3, vz: dir.z * 38, life: 4.5, dmg: spec.dmg, light: li });
      this.emitHud();
      return;
    }

    this.audio.gunshot(spec.ammo as 'p' | 's' | 'r');
    const pellets = spec.pellets || 1;
    const spread = spec.spread || 0.01;
    const range = spec.range || 60;

    for (let i = 0; i < pellets; i++) {
      const rdir = dir.clone();
      rdir.x += this.rnd(-spread, spread);
      rdir.y += this.rnd(-spread, spread);
      rdir.z += this.rnd(-spread, spread);
      rdir.normalize();
      let bestDist = range;
      let hitM: MutantEntity | null = null;
      let hitC: CannibalEntity | null = null;
      let hitA: AnimalEntity | null = null;

      for (const m of this.mutants) {
        if (m.state === 9 || m.inCaveId !== this.inCaveId) continue;
        const tx = m.x - this.player.x;
        const ty = this.getGroundY(m.x, m.z) + 1.5 - this.player.y;
        const tz = m.z - this.player.z;
        const proj = tx * rdir.x + ty * rdir.y + tz * rdir.z;
        if (proj < 0 || proj > bestDist) continue;
        const perp = Math.hypot(tx - rdir.x * proj, ty - rdir.y * proj, tz - rdir.z * proj);
        if (perp < 1.35) {
          bestDist = proj;
          hitM = m;
          hitC = null;
          hitA = null;
        }
      }
      for (const c of this.cannibals) {
        if (c.state === 9 || c.inCaveId !== this.inCaveId) continue;
        const tx = c.x - this.player.x;
        const ty = this.getGroundY(c.x, c.z) + 1.15 - this.player.y;
        const tz = c.z - this.player.z;
        const proj = tx * rdir.x + ty * rdir.y + tz * rdir.z;
        if (proj < 0 || proj > bestDist) continue;
        const perp = Math.hypot(tx - rdir.x * proj, ty - rdir.y * proj, tz - rdir.z * proj);
        if (perp < 0.85) {
          bestDist = proj;
          hitC = c;
          hitM = null;
          hitA = null;
        }
      }
      if (this.inCaveId < 0) {
        for (const a of this.animals) {
          if (!a.alive) continue;
          const tx = a.x - this.player.x;
          const ty = getTerrainHeight(a.x, a.z) + 0.5 - this.player.y;
          const tz = a.z - this.player.z;
          const proj = tx * rdir.x + ty * rdir.y + tz * rdir.z;
          if (proj < 0 || proj > bestDist) continue;
          const perp = Math.hypot(tx - rdir.x * proj, ty - rdir.y * proj, tz - rdir.z * proj);
          if (perp < 0.85) {
            bestDist = proj;
            hitA = a;
            hitC = null;
            hitM = null;
          }
        }
      }

      if (hitM) this.damageMutant(hitM, spec.dmg, rdir.x, rdir.z);
      else if (hitC) this.damageCannibal(hitC, spec.dmg, rdir.x, rdir.z, 1.8);
      else if (hitA) this.damageAnimal(hitA, spec.dmg);
    }

    // Gunshots alert nearby enemies
    for (const c of this.cannibals) {
      if (c.state !== 9 && c.inCaveId === this.inCaveId && Math.hypot(c.x - this.player.x, c.z - this.player.z) < 62) {
        c.state = 2;
      }
    }
    this.emitHud();
  }

  private releaseBow() {
    this.bowCharging = false;
    const ch = Math.max(0.25, this.bowCharge);
    this.bowCharge = 0;
    if (this.inv.am.a <= 0) return;
    this.inv.am.a--;
    this.audio.bowRelease();

    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation);
    const arrow = new THREE.Group();
    addMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 5), this.mats.wood, 0, 0, 0, arrow).rotation.x = Math.PI / 2;
    addMesh(new THREE.ConeGeometry(0.03, 0.12, 4), this.mats.bone, 0, 0, -0.46, arrow).rotation.x = -Math.PI / 2;
    arrow.position.set(this.player.x, this.player.y - 0.12, this.player.z).addScaledVector(dir, 0.65);
    arrow.lookAt(arrow.position.clone().add(dir));
    this.scene.add(arrow);

    const speed = 22 + ch * 32;
    this.projectiles.push({ mesh: arrow, kind: 'arrow', x: arrow.position.x, y: arrow.position.y, z: arrow.position.z, vx: dir.x * speed, vy: dir.y * speed + 1.8, vz: dir.z * speed, life: 3.5, dmg: 1.8 + ch * 2.6 });
    this.updateWeaponVisuals();
    this.emitHud();
  }

  private throwMolotov() {
    if (this.inv.mol <= 0) return;
    this.inv.mol--;
    this.audio.swing();
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation);
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 7), this.mats.glassAmber);
    bottle.position.set(this.player.x, this.player.y - 0.15, this.player.z).addScaledVector(dir, 0.7);
    this.scene.add(bottle);
    this.projectiles.push({ mesh: bottle, kind: 'molotov', x: bottle.position.x, y: bottle.position.y, z: bottle.position.z, vx: dir.x * 16.5, vy: dir.y * 16.5 + 5.2, vz: dir.z * 16.5, life: 3.5, dmg: 2.0 });
    if (this.inv.mol <= 0) {
      this.ownedWeapons[5] = 0;
      this.weapon = 0;
    }
    this.updateWeaponVisuals();
    this.emitHud();
  }

  private findAction(): { label: string; run: () => void } | null {
    const px = this.player.x;
    const pz = this.player.z;

    // 1. Inside cave: Exit Rope
    if (this.inCaveId >= 0) {
      const cave = this.caves.find((c) => c.id === this.inCaveId);
      if (cave && Math.hypot(px - cave.exitX, pz - cave.exitZ) < 3.6) {
        return { label: 'Вийти на поверхню', run: () => this.exitCave() };
      }
    } else {
      // On surface: Cave Entrance Portals
      for (const cave of this.caves) {
        if (Math.hypot(px - cave.surfaceX, pz - cave.surfaceZ) < 4.5) {
          return { label: `Увійти: ${cave.name}`, run: () => this.enterCave(cave) };
        }
      }
    }

    // 2. Loot Chests
    for (const ch of this.chests) {
      if (!ch.open && ch.inCaveId === this.inCaveId && Math.hypot(px - ch.x, pz - ch.z) < 2.8) {
        return { label: 'Відкрити ящик', run: () => this.openChest(ch) };
      }
    }

    // 3. Skin dead Mutant for Creepy Armor!
    for (const m of this.mutants) {
      if (m.state === 9 && !m.skinned && m.inCaveId === this.inCaveId && Math.hypot(px - m.x, pz - m.z) < 3.2) {
        return {
          label: 'Зняти шкуру мутанта',
          run: () => {
            m.skinned = true;
            m.root.visible = false;
            this.inv.ms++;
            this.audio.skinMutant();
            this.showHint('Отримано Шкуру мутанта! Змайструй Моторошну броню (+140)!', 3.4);
          },
        };
      }
    }

    // 4. Dead Cannibal Corpse — Burn or Carry
    if (this.carriedCorpse) {
      return {
        label: 'Покласти труп',
        run: () => {
          if (!this.carriedCorpse) return;
          const fx = -Math.sin(this.player.yaw);
          const fz = -Math.cos(this.player.yaw);
          this.carriedCorpse.carried = false;
          this.carriedCorpse.x = px + fx * 1.4;
          this.carriedCorpse.z = pz + fz * 1.4;
          this.carriedCorpse = null;
        },
      };
    }
    for (const c of this.cannibals) {
      if (c.state === 9 && !c.burnedOut && !c.corpseIgnited && c.inCaveId === this.inCaveId && Math.hypot(px - c.x, pz - c.z) < 2.7) {
        const nearFire = this.fires.some((f) => !f.torch && Math.hypot(f.x - c.x, f.z - c.z) < 3.4);
        if (this.torchOn || nearFire) {
          return { label: 'Спалити труп (кістки)', run: () => this.igniteCorpse(c) };
        }
        return {
          label: 'Взяти труп / запали факел (T)',
          run: () => {
            c.carried = true;
            this.carriedCorpse = c;
            this.showHint('Неси труп до багаття або натисни T щоб підпалити.', 2.4);
          },
        };
      }
    }

    // 5. Berry bushes (surface only)
    if (this.inCaveId < 0) {
      for (const b of this.bushes) {
        if (b.left && Math.hypot(px - b.x, pz - b.z) < 2.2) {
          const spec = BERRIES[b.type];
          return {
            label: `Зібрати: ${this.knownBerries[b.type] ? spec.realName : spec.name}`,
            run: () => this.pickBerry(b),
          };
        }
      }
    }

    // 6. Rain collectors
    for (const rc of this.rainCollectors) {
      if (rc.water > 0 && Math.hypot(px - rc.x, pz - rc.z) < 2.6) {
        return {
          label: 'Попити чистої води',
          run: () => {
            rc.water--;
            this.player.th = Math.min(100, this.player.th + 42);
            this.audio.pickup();
            this.showHint('Випив чистої дощової води (+42).', 1.8);
          },
        };
      }
    }

    // 7. Village Well
    if (this.inCaveId < 0 && Math.hypot(px - this.wellPos.x, pz - this.wellPos.z) < 2.8) {
      return {
        label: 'Набрати води з колодязя',
        run: () => {
          this.inv.rw += 2;
          this.player.th = Math.min(100, this.player.th + 22);
          this.audio.pickup();
          this.showHint('Попив і набрав сирої води (+2). Прокип’яти на багатті!', 2.2);
        },
      };
    }

    // 8. Campfire cooking / boiling
    if (this.fires.some((f) => !f.torch && Math.hypot(f.x - px, f.z - pz) < 3.6)) {
      if (this.inv.rm > 0) {
        return {
          label: 'Посмажити м’ясо',
          run: () => {
            this.inv.rm--;
            this.inv.cm++;
            this.audio.ignite();
            this.showHint('Посмажено м’ясо! Відкрий рюкзак (G), щоб з’їсти.', 2.2);
          },
        };
      }
      if (this.inv.rw > 0) {
        return {
          label: 'Прокип’ятити воду',
          run: () => {
            this.inv.rw--;
            this.player.th = Math.min(100, this.player.th + 45);
            this.audio.pickup();
            this.showHint('Випив чистої кип’яченої води (+45).', 2.0);
          },
        };
      }
    }

    // 9. Shelter (sleep + save)
    if (this.inCaveId < 0 && this.shelters.some((s) => Math.hypot(s.x - px, s.z - pz) < 3.2)) {
      return {
        label: this.night > 0.35 ? 'Спати до ранку і зберегти' : 'Зберегти гру',
        run: () => this.useShelter(),
      };
    }

    return null;
  }

  private openChest(ch: ChestObj) {
    ch.open = true;
    const msgs: string[] = [];
    for (const e of ch.loot) {
      if (e.kind === 'own') {
        const wId = e.key as WeaponId;
        this.ownedWeapons[wId] = 1;
        this.weapon = wId;
        msgs.push(WEAPONS[wId].name);
      } else if (e.kind === 'ammo') {
        const ak = e.key as AmmoType;
        this.inv.am[ak] += e.amount || 1;
        msgs.push(`${AMMO_LABELS[ak]} ×${e.amount || 1}`);
      } else if (e.kind === 'flag' && e.key === 'sa') {
        this.inv.sa = 1;
        msgs.push('Сталева сокира');
      } else if (e.kind === 'armor' && e.key === 'tactical') {
        this.inv.armorType = 'tactical';
        this.inv.armorHp = 100;
        this.inv.armorMax = 100;
        this.audio.armorEquip();
        msgs.push('Бронежилет');
      } else if (e.kind === 'inv') {
        const rk = e.key as ResourceKey;
        this.inv[rk] += e.amount || 1;
        msgs.push(`${RESOURCE_LABELS[rk]} ×${e.amount || 1}`);
      }
    }
    this.updateWeaponVisuals();
    this.audio.pickup();
    this.saveGame();
    this.showHint(`Знайдено: ${msgs.join(', ')}`, 3.6);
    this.emitHud();
  }

  private pickBerry(b: BerryBushObj) {
    b.left = false;
    b.regrowAt = this.elapsed + 720; // Regrows in ~1.2 in-game days!
    this.inv.b[b.type]++;
    this.audio.pickup();
    const spec = BERRIES[b.type];
    this.showHint(`Зібрав: ${this.knownBerries[b.type] ? spec.realName : spec.name}`, 1.8);
    if (this.berryMesh) {
      let ptr = 0;
      for (const bb of this.bushes) {
        const cnt = BERRIES[bb.type].single ? 1 : 4;
        if (bb === b) {
          for (let k = 0; k < cnt; k++) this.berryMesh.setMatrixAt(ptr + k, _zeroMat);
          this.berryMesh.instanceMatrix.needsUpdate = true;
          break;
        }
        ptr += cnt;
      }
    }
  }

  private useShelter() {
    this.saveGame();
    if (this.night > 0.35 && !this.sleeping) {
      this.sleeping = true;
      this.emitHud();
      setTimeout(() => {
        if (this.dead || this.disposed) return;
        this.tod = 0.06;
        this.day++;
        this.duskNotified = false;
        this.player.hp = Math.min(100, this.player.hp + 20);
        this.player.hu = Math.max(0, this.player.hu - 16);
        this.player.th = Math.max(0, this.player.th - 18);
        this.rainCollectors.forEach((rc) => (rc.water = Math.min(3, rc.water + 1)));
        this.saveGame();
        this.sleeping = false;
        this.showHint(`Настав день ${this.day}. Гру збережено.`, 2.6);
        this.emitHud();
      }, 950);
    } else {
      this.showHint('Гру збережено.', 1.8);
    }
  }

  public triggerAction() {
    const act = this.findAction();
    if (act) {
      act.run();
      this.emitHud();
    }
  }

  private showHint(text: string, dur = 2.4) {
    this.hintText = text;
    this.hintTimer = dur;
  }

  private saveGame() {
    try {
      const s: SaveState = {
        version: 3,
        inv: this.inv,
        tod: this.tod,
        day: this.day,
        hp: this.player.hp,
        hu: this.player.hu,
        th: this.player.th,
        x: this.player.x,
        z: this.player.z,
        yaw: this.player.yaw,
        inCaveId: this.inCaveId,
        spearUses: this.spearUses,
        batteryPct: this.batteryPct,
        owned: this.ownedWeapons,
        weapon: this.weapon,
        chests: this.chests.map((c) => (c.open ? 1 : 0)),
        bushes: this.bushes.map((b) => (b.left ? 1 : 0)),
        knownBerries: this.knownBerries,
        discovered: Array.from(this.discovered),
        built: this.built,
        felled: this.felled,
        kills: this.kills,
        mutantKills: this.mutantKills,
        bonesBurned: this.bonesBurned,
        animalsHunted: this.animalsHunted,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
      this.hasSave = true;
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw) as SaveState;
      if (!s || s.version !== 3) return;
      const baseInv = createInitialInventory();
      const loadedBerries = Array.isArray(s.inv?.b) ? s.inv.b : [];
      this.inv = {
        ...baseInv,
        ...s.inv,
        am: { ...baseInv.am, ...(s.inv?.am || {}) },
        b: baseInv.b.map((def, i) => (Number.isFinite(loadedBerries[i]) ? loadedBerries[i] : def)),
      };

      const clamp = (v: unknown, min: number, max: number, fallback: number) =>
        typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;

      this.tod = clamp(s.tod, 0, 0.9999, 0.14);
      this.day = Math.max(1, Math.floor(clamp(s.day, 1, 9999, 1)));
      this.player.hp = clamp(s.hp, 1, 100, 100);
      this.player.hu = clamp(s.hu, 0, 100, 100);
      this.player.th = clamp(s.th, 0, 100, 100);

      // Rebuild surface structures using terrain height even if save was inside a cave
      const targetCaveId =
        typeof s.inCaveId === 'number' && this.caves.some((c) => c.id === s.inCaveId)
          ? s.inCaveId
          : -1;
      this.inCaveId = -1;
      if (Array.isArray(s.built)) {
        const validBuilt = s.built.filter(
          (b) => b && Number.isFinite(b.k) && Number.isFinite(b.x) && Number.isFinite(b.z) && Number.isFinite(b.rot)
        );
        validBuilt.forEach((b) => this.placeStruct(b.k, b.x, b.z, b.rot, false));
        this.built = validBuilt;
      }

      this.inCaveId = targetCaveId;
      this.player.x = typeof s.x === 'number' && Number.isFinite(s.x) ? s.x : 0;
      this.player.z = typeof s.z === 'number' && Number.isFinite(s.z) ? s.z : 0;
      this.resolveCollisions(this.player, 0.45);
      this.player.y = this.getGroundY(this.player.x, this.player.z) + 1.7;
      this.player.yaw = typeof s.yaw === 'number' && Number.isFinite(s.yaw) ? s.yaw : 0;

      this.spearUses = clamp(s.spearUses, 0, 999, 0);
      this.batteryPct = clamp(s.batteryPct, 0, 100, 100);
      const ownedArr = Array.isArray(s.owned) && s.owned.length === 10 ? [...s.owned] : [1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      ownedArr[0] = 1;
      this.ownedWeapons = ownedArr;
      const savedW = typeof s.weapon === 'number' && s.weapon >= 0 && s.weapon <= 9 ? (s.weapon as WeaponId) : 0;
      this.weapon = !this.ownedWeapons[savedW] || (savedW === 5 && this.inv.mol <= 0) ? 0 : savedW;
      this.knownBerries = s.knownBerries && typeof s.knownBerries === 'object' ? s.knownBerries : {};
      this.discovered = new Set(Array.isArray(s.discovered) ? s.discovered : []);
      this.kills = clamp(s.kills, 0, 999999, 0);
      this.mutantKills = clamp(s.mutantKills, 0, 999999, 0);
      this.bonesBurned = clamp(s.bonesBurned, 0, 999999, 0);
      this.animalsHunted = clamp(s.animalsHunted, 0, 999999, 0);

      if (Array.isArray(s.chests)) {
        s.chests.forEach((o, i) => {
          if (o && this.chests[i]) {
            this.chests[i].open = true;
            this.chests[i].lid.rotation.x = -1.6;
          }
        });
      }
      if (Array.isArray(s.bushes) && this.berryMesh) {
        let ptr = 0;
        this.bushes.forEach((b, i) => {
          const cnt = BERRIES[b.type].single ? 1 : 4;
          if (s.bushes[i] === 0) {
            b.left = false;
            b.regrowAt = this.elapsed + 520;
            for (let k = 0; k < cnt; k++) this.berryMesh!.setMatrixAt(ptr + k, _zeroMat);
          }
          ptr += cnt;
        });
        this.berryMesh.instanceMatrix.needsUpdate = true;
      }
      if (Array.isArray(s.felled)) {
        this.felled = s.felled;
        const fSet = new Set(s.felled);
        for (const c of this.colliders) {
          if (c.treeType !== undefined && fSet.has(`${Math.round(c.x)},${Math.round(c.z)}`)) this.hideTree(c);
        }
      }
    } catch {
      // Ignore corrupt save
    }
  }

  // ===== EVENTS =====
  private handleKeyDown(e: KeyboardEvent) {
    this.keys[e.code] = true;
    if (!this.started || this.dead) return;
    if (e.code === 'Tab' || e.code === 'KeyC') {
      e.preventDefault();
      this.toggleCraft();
    } else if (e.code === 'KeyG') {
      this.toggleBag();
    } else if (e.code === 'KeyF') {
      this.toggleFlash();
    } else if (e.code === 'KeyT') {
      this.toggleTorch();
    } else if (e.code === 'KeyV') {
      this.switchWeapon();
    } else if (e.code === 'KeyE') {
      this.triggerAction();
    } else if (e.code === 'KeyR') {
      this.rotatePlacement();
    } else if (e.code === 'ControlLeft' || e.code === 'KeyZ') {
      this.player.crouching = !this.player.crouching;
    } else if (e.code === 'Escape') {
      if (this.place) this.cancelPlacement();
      else if (this.craftOpen || this.bagOpen) this.closeModals();
      else this.pauseGame();
    } else if (e.code.startsWith('Digit')) {
      const d = parseInt(e.code.replace('Digit', ''), 10);
      const id = (d === 0 ? 9 : d - 1) as WeaponId;
      this.switchWeapon(id);
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys[e.code] = false;
  }

  private handleMouseMove(e: MouseEvent) {
    if (!this.locked || this.craftOpen || this.bagOpen || this.dead) return;
    this.player.yaw -= e.movementX * 0.0022;
    this.player.pitch = Math.max(-1.3, Math.min(1.3, this.player.pitch - e.movementY * 0.0022));
  }

  private handleMouseDown(e: MouseEvent) {
    if (this.isTouch || !this.locked || this.craftOpen || this.bagOpen || this.dead || e.button !== 0) return;
    this.triggerPrimaryDown();
  }

  private handleMouseUp(e: MouseEvent) {
    if (this.isTouch || e.button !== 0) return;
    this.triggerPrimaryUp();
  }

  private handlePointerLockChange() {
    const lockedNow = document.pointerLockElement === this.renderer.domElement;
    if (!this.isTouch) {
      this.locked = lockedNow;
      if (!lockedNow && this.started && !this.craftOpen && !this.bagOpen && !this.dead) {
        this.pauseOpen = true;
      }
      this.emitHud();
    }
  }

  private handleResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // ===== COLLISION HELPER =====
  private resolveCollisions(obj: { x: number; z: number }, radius: number) {
    const list = this.inCaveId >= 0 ? this.caveColliders : this.colliders;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if ((c as Collider).dead || c.r <= 0) continue;
      const dx = obj.x - c.x;
      const dz = obj.z - c.z;
      const minD = radius + c.r;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.000001) {
        const d = Math.sqrt(d2);
        const push = minD - d;
        obj.x += (dx / d) * push;
        obj.z += (dz / d) * push;
      }
    }
    if (this.inCaveId < 0) {
      const lim = WORLD_HALF - 6;
      obj.x = Math.max(-lim, Math.min(lim, obj.x));
      obj.z = Math.max(-lim, Math.min(lim, obj.z));
    }
  }

  private updateResourceRegeneration(dt: number) {
    this.regenTimer -= dt;
    if (this.regenTimer > 0) return;
    this.regenTimer = 20;

    // 1. Regrow picked berry bushes
    let dirty = false;
    let ptr = 0;
    for (const b of this.bushes) {
      const cnt = BERRIES[b.type].single ? 1 : 4;
      if (!b.left && this.elapsed >= b.regrowAt && this.berryMesh) {
        b.left = true;
        for (let k = 0; k < cnt; k++) {
          this.berryMesh.setMatrixAt(ptr + k, this.berryBases[ptr + k]);
        }
        dirty = true;
      }
      ptr += cnt;
    }
    if (dirty && this.berryMesh) this.berryMesh.instanceMatrix.needsUpdate = true;

    // 2. Respawn surface ground items up to target caps
    const caps: [WorldItem['kind'], number][] = [
      ['w', 85],
      ['s', 55],
      ['m', 26],
      ['cl', 24],
      ['ft', 22],
      ['bat', 18],
    ];
    for (const [k, cap] of caps) {
      const cur = this.items.filter((it) => it.kind === k && it.inCaveId < 0).length;
      if (cur < cap) {
        for (let n = 0; n < Math.min(3, cap - cur); n++) {
          const [x, z] = this.pickSpot(15);
          if (Math.hypot(x - this.player.x, z - this.player.z) > 48) this.addWorldItem(k, x, z);
        }
      }
    }

    // 3. Respawn dead wild animals far from player
    for (const a of this.animals) {
      if (!a.alive && this.elapsed >= a.respawnAt) {
        const [x, z] = this.pickSpot(25);
        if (Math.hypot(x - this.player.x, z - this.player.z) > 55) {
          a.x = x;
          a.z = z;
          a.hp = a.kind === 'boar' ? 5 : a.kind === 'deer' ? 4 : 1;
          a.alive = true;
          a.fleeT = 0;
          a.chargeT = 0;
          a.root.visible = true;
        }
      }
    }

    // 4. Respawn small cannibal patrols at totems every 2 days
    if (this.day >= this.patrolDay + 2) {
      this.patrolDay = this.day;
      const aliveSurface = this.cannibals.filter((c) => c.inCaveId < 0 && c.state !== 9).length;
      if (aliveSurface < 18) {
        const camps = LOCATIONS.filter((l) => l.kind === 'cannibal');
        const pick = camps[Math.floor(Math.random() * camps.length)];
        if (Math.hypot(pick.x - this.player.x, pick.z - this.player.z) > 60) {
          this.spawnCannibalGroup(pick.x, pick.z, 2, 20, 'scout');
        }
      }
    }
  }

  private damagePlayer(amount: number) {
    if (this.dead) return;
    let remaining = amount;
    if (this.inv.armorHp > 0) {
      const absorb = Math.min(this.inv.armorHp, amount * 0.72);
      this.inv.armorHp = Math.max(0, this.inv.armorHp - absorb);
      remaining -= absorb;
      if (this.inv.armorHp <= 0) {
        this.inv.armorType = 'none';
        this.inv.armorMax = 0;
        this.showHint('Твоя броня зруйнована!', 2.2);
      }
    }
    this.player.hp = Math.max(0, this.player.hp - remaining);
    this.hurtT = 0.75;
    this.shake = Math.max(this.shake, 0.24);
    this.audio.thump(68, 0.65, 0.22);
    if (this.player.hp <= 0) {
      this.dead = true;
      this.locked = false;
      if (!this.isTouch) document.exitPointerLock?.();
      this.emitHud();
    }
  }

  private updateLighting() {
    const inside = this.inCaveId >= 0;
    const sunAngle = this.tod * Math.PI * 2 - 0.15;
    const sSin = Math.sin(sunAngle);
    const Lf = Math.max(0, Math.min(1, sSin * 2.2 + 0.18));
    this.night = 1 - Lf;

    // Only show active cave group (massive mobile GPU gain — hides ~16 unused PointLights!)
    for (const c of this.caves) {
      c.group.visible = c.id === this.inCaveId;
    }

    // Distance-cull surface fire PointLights so fragment shader stays fast
    const maxLightDist = this.quality === 'low' ? 28 : this.quality === 'medium' ? 42 : 58;
    for (const f of this.fires) {
      if (f.torch) continue;
      if (inside) {
        f.light.visible = false;
      } else {
        const d2 = (f.x - this.player.x) ** 2 + (f.z - this.player.z) ** 2;
        f.light.visible = d2 < maxLightDist * maxLightDist;
      }
    }

    // Sky & stars track player cleanly with zero clipping seam
    this.skyDome.visible = !inside;
    this.stars.visible = !inside;
    this.leafPoints.visible = !inside && this.quality !== 'low';
    this.fireflyPoints.visible = !inside && this.quality !== 'low';

    if (!inside) {
      this.skyDome.position.set(this.player.x, 0, this.player.z);
      this.stars.position.set(this.player.x, 0, this.player.z);
    }

    if (inside) {
      // Dark atmospheric cave lighting — faintly readable silhouettes, light strongly helps!
      (this.scene.fog as THREE.FogExp2).color.copy(CAVE_FOG);
      (this.scene.fog as THREE.FogExp2).density = 0.038;
      (this.scene.background as THREE.Color).copy(CAVE_FOG);
      this.scene.environmentIntensity = this.quality === 'high' ? 0.008 : 0;
      this.hemiLight.intensity = 0.06;
      this.sunLight.intensity = 0;
      for (const c of this.caves) {
        if (c.id === this.inCaveId) {
          for (const l of c.lights) {
            l.light.intensity = l.base * (0.85 + Math.sin(this.elapsed * 5.2 + l.phase) * 0.15);
          }
        }
      }
      return;
    }

    // Surface Day / Dusk / Scary readable Night
    const dusk = Math.max(0, 1 - Math.abs(sSin) * 4.5);
    TMP_COLOR.copy(NIGHT_FOG).lerp(DAY_FOG, Lf).lerp(DUSK_FOG, dusk * 0.55);
    (this.scene.fog as THREE.FogExp2).color.copy(TMP_COLOR);
    (this.scene.fog as THREE.FogExp2).density = 0.014 + this.night * 0.016 + dusk * 0.004;
    (this.scene.background as THREE.Color).copy(TMP_COLOR);

    // Keep night moody while avoiding pitch-black blindness; skip PMREM IBL on medium/low for smooth phone FPS
    this.scene.environmentIntensity = this.quality === 'high' ? 0.28 * Lf + 0.014 * this.night : 0;

    this.hemiLight.color.copy(HEMI_NIGHT).lerp(HEMI_DAY, Lf);
    this.hemiLight.intensity = 0.11 + Lf * 0.80;

    this.sunLight.color.copy(SUN_DUSK).lerp(SUN_DAY, Math.max(0, Math.min(1, sSin * 2.5)));
    this.sunLight.intensity = 0.032 + Lf * 1.15;
    const sx = Math.cos(sunAngle) * 70;
    const sy = Math.max(12, Math.abs(sSin) * 80);
    this.sunLight.position.set(this.player.x + sx, sy, this.player.z + 32);
    this.sunLight.target.position.set(this.player.x, 0, this.player.z);

    this.skyMat.uniforms.uHorizon.value.copy(TMP_COLOR);
    this.skyMat.uniforms.uTop.value.setHex(0x02040a).lerp(new THREE.Color(0x5d7079), Lf);
    this.skyMat.uniforms.uSunDir.value.set(Math.cos(sunAngle), Math.max(-0.2, sSin), 0.35).normalize();
    this.skyMat.uniforms.uNight.value = this.night;
    (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, (this.night - 0.35) * 1.5);
    (this.fireflyPoints.material as THREE.PointsMaterial).opacity = Math.max(0, (this.night - 0.45) * 0.9);
  }

  private updateCannibals(dt: number) {
    for (const c of this.cannibals) {
      if (c.inCaveId !== this.inCaveId || c.burnedOut) {
        c.root.visible = false;
        continue;
      }
      // Cull distant idle cannibals for mobile CPU & GPU speed
      if (this.inCaveId < 0 && c.state === 0 && c.burning <= 0) {
        const dd2 = (c.x - this.player.x) ** 2 + (c.z - this.player.z) ** 2;
        if (dd2 > 75 * 75) {
          c.root.visible = false;
          continue;
        }
      }
      c.root.visible = true;

      if (c.state === 9) {
        if (c.carried) {
          c.x = this.player.x - Math.sin(this.player.yaw) * 0.7;
          c.z = this.player.z - Math.cos(this.player.yaw) * 0.7;
          c.root.position.set(c.x, this.getGroundY(c.x, c.z) + 0.5, c.z);
          c.root.rotation.set(0.3, this.player.yaw, 1.4);
          continue;
        }
        c.fall = Math.min(1, c.fall + dt * 2.5);
        c.root.position.set(c.x, this.getGroundY(c.x, c.z), c.z);
        c.root.rotation.x = -c.fall * 1.48;
        c.hips.position.y = 0.96 * (1 - c.fall * 0.72);
        if (!c.corpseIgnited && this.fires.some((f) => !f.torch && Math.hypot(f.x - c.x, f.z - c.z) < 2.3)) {
          this.igniteCorpse(c);
        }
        if (c.corpseIgnited) {
          c.corpseBurn += dt * 0.22;
          c.burnFlames.forEach((f, i) => f.scale.setScalar(0.85 + Math.sin(this.elapsed * 14 + i) * 0.25));
          if (c.corpseBurn >= 1) {
            c.burnedOut = true;
            c.root.visible = false;
            c.burnLight.intensity = 0;
            this.bonesBurned++;
            for (let i = 0; i < 4; i++) this.addItemDirect('bn', c.x + this.rnd(-0.8, 0.8), c.z + this.rnd(-0.8, 0.8), this.inCaveId);
            this.addItemDirect('sk', c.x + this.rnd(-0.5, 0.5), c.z + this.rnd(-0.5, 0.5), this.inCaveId);
            this.audio.bonePickup();
            this.showHint('Труп згорів! Залишилися кістки (×4) та череп.', 2.8);
          }
        }
        continue;
      }

      if (c.burning > 0) {
        c.burning -= dt;
        c.hp -= dt * 2.2;
        c.burnFlames.forEach((f, i) => f.scale.setScalar(0.9 + Math.sin(this.elapsed * 15 + i) * 0.22));
        if (c.hp <= 0) {
          this.damageCannibal(c, 1, 0, 0, 0);
          continue;
        }
        if (c.burning <= 0) {
          c.burnGroup.visible = false;
          c.burnLight.intensity = 0;
        }
      }

      c.cd = Math.max(0, c.cd - dt);
      c.stun = Math.max(0, c.stun - dt);
      const dx = this.player.x - c.x;
      const dz = this.player.z - c.z;
      const d = Math.hypot(dx, dz);

      const detectRange = this.player.crouching ? 11 : this.inv.armorType === 'leaf' ? 14 : 24;
      if (c.state === 0 && d < detectRange) {
        c.state = 2;
        const pan = Math.sin(this.player.yaw - Math.atan2(c.x - this.player.x, c.z - this.player.z));
        this.audio.scream(pan, false, 0.55);
      } else if (c.state === 2 && d > 48 && c.burning <= 0) {
        c.state = 0;
      }

      let spd = 0;
      if (c.stun <= 0) {
        if (c.state === 2) {
          // Fair chase speeds (4.5-5.0) — player can sprint away!
          spd = c.variant === 'chief' ? 4.5 : c.variant === 'crawler' ? 5.0 : 4.75;
          if (d > 1.8) {
            c.x += (dx / d) * spd * dt;
            c.z += (dz / d) * spd * dt;
            c.face = Math.atan2(dx, dz);
          } else if (c.cd <= 0) {
            c.cd = 1.15;
            c.wind = 0.45;
            const dmg = c.variant === 'chief' ? 26 : c.variant === 'crawler' ? 20 : 17;
            this.damagePlayer(dmg);
          }
        } else {
          c.wt -= dt;
          if (!c.wp || c.wt <= 0 || Math.hypot(c.wp[0] - c.x, c.wp[1] - c.z) < 1.5) {
            c.wt = this.rnd(3, 6);
            c.wp = [c.hx + this.rnd(-8, 8), c.hz + this.rnd(-8, 8)];
          }
          const wx = c.wp[0] - c.x;
          const wz = c.wp[1] - c.z;
          const wd = Math.hypot(wx, wz);
          if (wd > 0.5) {
            spd = 1.8;
            c.x += (wx / wd) * spd * dt;
            c.z += (wz / wd) * spd * dt;
            c.face = Math.atan2(wx, wz);
          }
        }
      }

      this.resolveCollisions(c, 0.55);

      // Spike trap check
      for (const tr of this.traps) {
        if (tr.cd <= 0 && Math.hypot(tr.x - c.x, tr.z - c.z) < 1.6) {
          tr.cd = 1.5;
          this.damageCannibal(c, 6.5, 0, 0, 0.5);
        }
      }

      c.ph += dt * (spd > 2.5 ? 11 : 5);
      c.root.position.set(c.x, this.getGroundY(c.x, c.z), c.z);
      c.root.rotation.set(0, c.face, 0);
      const sw = spd > 0.1 ? Math.sin(c.ph) * 0.65 : 0;
      c.legL.rotation.x = sw;
      c.legR.rotation.x = -sw;
      c.armL.rotation.x = -sw * 0.7;
      if (c.wind > 0) {
        c.wind = Math.max(0, c.wind - dt);
        c.armR.rotation.x = -2.2 + c.wind * 2.5;
      } else {
        c.armR.rotation.x = sw * 0.7;
      }
    }
  }

  private updateMutants(dt: number) {
    for (const m of this.mutants) {
      if (m.inCaveId !== this.inCaveId) {
        m.root.visible = false;
        continue;
      }
      m.root.visible = !m.skinned;
      if (m.skinned) continue;

      if (m.state === 9) {
        m.fall = Math.min(1, m.fall + dt * 2.0);
        m.root.position.set(m.x, this.getGroundY(m.x, m.z), m.z);
        m.root.rotation.x = -m.fall * 1.35;
        continue;
      }

      if (m.burning > 0) {
        m.burning -= dt;
        m.hp -= dt * 2.5;
        m.burnFlames.forEach((f, i) => f.scale.setScalar(0.95 + Math.sin(this.elapsed * 14 + i) * 0.25));
        if (m.hp <= 0) {
          this.damageMutant(m, 1, 0, 0);
          continue;
        }
        if (m.burning <= 0) {
          m.burnGroup.visible = false;
          m.burnLight.intensity = 0;
        }
      }

      m.cd = Math.max(0, m.cd - dt);
      m.stun = Math.max(0, m.stun - dt);
      m.roarCd = Math.max(0, m.roarCd - dt);

      const dx = this.player.x - m.x;
      const dz = this.player.z - m.z;
      const d = Math.hypot(dx, dz);

      if (m.state === 0 && d < 26) {
        m.state = 2;
        if (m.roarCd <= 0) {
          m.roarCd = 6.5;
          const pan = Math.sin(this.player.yaw - Math.atan2(dx, dz));
          this.audio.mutantRoar(pan, 0.85);
        }
      }

      let spd = 0;
      if (m.state === 2 && m.stun <= 0) {
        spd = m.speed;
        if (d > 2.4) {
          m.x += (dx / d) * spd * dt;
          m.z += (dz / d) * spd * dt;
        } else if (m.cd <= 0) {
          m.cd = 1.45;
          this.damagePlayer(m.dmg);
          this.audio.mutantRoar(0, 0.65);
        }
        m.root.rotation.y = Math.atan2(dx, dz);
      }

      this.resolveCollisions(m, 1.15);

      m.ph += dt * (spd > 0.2 ? 6.5 : 2.2);
      m.root.position.set(m.x, this.getGroundY(m.x, m.z), m.z);
      m.body.position.y = (m.kind === 'armsy' ? 1.65 : 1.18) + Math.sin(m.ph * 2) * 0.08;
      m.limbs.forEach((l, i) => {
        l.rotation.x = Math.sin(m.ph + i * 1.1) * (spd > 0.2 ? 0.55 : 0.18);
      });
    }
  }

  private updateWildlife(dt: number) {
    if (this.inCaveId >= 0) {
      this.animals.forEach((a) => (a.root.visible = false));
      return;
    }
    for (const a of this.animals) {
      if (!a.alive) {
        a.root.visible = false;
        continue;
      }
      const dx = this.player.x - a.x;
      const dz = this.player.z - a.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > 72 * 72) {
        a.root.visible = false;
        continue;
      }
      a.root.visible = true;
      a.hitCd = Math.max(0, a.hitCd - dt);
      const d = Math.sqrt(d2);

      let spd = 0;
      if (a.chargeT > 0 && a.kind === 'boar') {
        a.chargeT -= dt;
        spd = 5.4;
        a.yaw = Math.atan2(dx, dz);
        if (d > 1.5) {
          a.x += (dx / d) * spd * dt;
          a.z += (dz / d) * spd * dt;
        } else {
          a.chargeT = 0;
          a.fleeT = 4.0;
          this.damagePlayer(14);
        }
      } else if (a.fleeT > 0 || d < (a.kind === 'deer' ? 16 : a.kind === 'rabbit' ? 12 : 9)) {
        a.fleeT = Math.max(a.fleeT - dt, d < 8 ? 3.5 : 0);
        spd = a.kind === 'deer' ? 7.6 : a.kind === 'rabbit' ? 5.8 : a.kind === 'boar' ? 5.0 : 3.2;
        if (d > 0.01) {
          a.x -= (dx / d) * spd * dt;
          a.z -= (dz / d) * spd * dt;
          a.yaw = Math.atan2(-dx, -dz);
        }
      } else {
        a.wanderT -= dt;
        if (a.wanderT <= 0) {
          a.wanderT = this.rnd(3, 7);
          a.targetX = a.x + this.rnd(-16, 16);
          a.targetZ = a.z + this.rnd(-16, 16);
        }
        const tx = a.targetX - a.x;
        const tz = a.targetZ - a.z;
        const td = Math.hypot(tx, tz);
        if (td > 1.0) {
          spd = a.kind === 'frog' ? 0.8 : 1.4;
          a.x += (tx / td) * spd * dt;
          a.z += (tz / td) * spd * dt;
          a.yaw = Math.atan2(tx, tz);
        }
      }

      const lim = WORLD_HALF - 16;
      a.x = Math.max(-lim, Math.min(lim, a.x));
      a.z = Math.max(-lim, Math.min(lim, a.z));

      a.ph += dt * (spd > 2 ? 12 : 4);
      const gy = getTerrainHeight(a.x, a.z);
      const hop = (a.kind === 'rabbit' || a.kind === 'frog') && spd > 0.5 ? Math.abs(Math.sin(a.ph)) * (a.kind === 'frog' ? 0.35 : 0.25) : 0;
      a.root.position.set(a.x, gy + hop, a.z);
      a.root.rotation.y = a.yaw;
      a.legs.forEach((l, i) => {
        l.rotation.x = spd > 0.2 ? Math.sin(a.ph + i * 1.6) * 0.6 : 0;
      });
    }
  }

  private updatePlayer(dt: number) {
    if (!this.locked || this.dead || this.craftOpen || this.bagOpen || this.sleeping) return;

    const fwd = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) - this.joy.y;
    const strafe = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) + this.joy.x;
    const len = Math.hypot(fwd, strafe);
    const mf = len > 1 ? fwd / len : fwd;
    const ms = len > 1 ? strafe / len : strafe;

    const wantRun = (this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.runBtn) && mf > 0.2 && !this.player.crouching && !this.player.tired;
    this.player.running = wantRun && len > 0.1;

    if (this.player.running) {
      this.player.st = Math.max(0, this.player.st - dt * 19);
      this.player.stDelay = 0.6;
      if (this.player.st <= 0) this.player.tired = true;
    } else if (this.player.stDelay > 0) {
      this.player.stDelay -= dt;
    } else {
      this.player.st = Math.min(100, this.player.st + dt * (this.player.hu > 25 ? 24 : 11));
      if (this.player.st > 25) this.player.tired = false;
    }

    const baseSpeed = this.player.crouching ? 2.6 : this.player.running ? 7.8 : 4.7;
    const sy = Math.sin(this.player.yaw);
    const cy = Math.cos(this.player.yaw);
    this.player.x += (-sy * mf + cy * ms) * baseSpeed * dt;
    this.player.z += (-cy * mf - sy * ms) * baseSpeed * dt;
    this.resolveCollisions(this.player, 0.45);

    const gy = this.getGroundY(this.player.x, this.player.z);
    const targetEye = this.player.crouching ? 1.15 : 1.7;
    this.player.eyeH += (targetEye - this.player.eyeH) * Math.min(1, dt * 10);
    if (this.player.ground && this.keys['Space']) {
      this.player.vy = 6.2;
      this.player.ground = false;
    }
    this.player.vy -= 16.5 * dt;
    this.player.y += this.player.vy * dt;
    if (this.player.y <= gy + this.player.eyeH) {
      this.player.y = gy + this.player.eyeH;
      this.player.vy = 0;
      this.player.ground = true;
    }

    if (len > 0.1 && this.player.ground) {
      this.player.bob += dt * (this.player.running ? 13 : 8);
      this.player.stepT -= dt;
      if (this.player.stepT <= 0) {
        this.player.stepT = this.player.running ? 0.3 : 0.48;
        this.audio.step(this.player.running, this.player.crouching);
      }
    }

    // Harder survival hunger & thirst drain!
    this.player.hu = Math.max(0, this.player.hu - dt * (this.player.running ? 0.27 : 0.18));
    this.player.th = Math.max(0, this.player.th - dt * (this.player.running ? 0.22 : 0.15));
    if (this.player.hu <= 0 || this.player.th <= 0) {
      this.player.hp = Math.max(0, this.player.hp - dt * 1.4);
      if (this.player.hp <= 0) this.damagePlayer(1);
    }

    if (this.poisonT > 0) {
      this.poisonT -= dt;
      this.player.hp = Math.max(1, this.player.hp - dt * this.poisonDmg);
    }

    // Collect nearby world items
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (it.inCaveId !== this.inCaveId) continue;
      if (Math.hypot(it.x - this.player.x, it.z - this.player.z) < 1.85) {
        if (it.kind === 'm') {
          this.player.hu = Math.min(100, this.player.hu + 4);
          this.showHint('Знайшов гриб (+4 ситості).', 1.6);
        } else {
          (this.inv[it.kind as ResourceKey] as number)++;
          this.showHint(`Підібрано: ${RESOURCE_LABELS[it.kind as ResourceKey]}`, 1.4);
        }
        this.audio.pickup();
        this.scene.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }

    // Location discovery (surface only)
    if (this.inCaveId < 0) {
      for (const loc of LOCATIONS) {
        if (!this.discovered.has(loc.id) && Math.hypot(loc.x - this.player.x, loc.z - this.player.z) < 28) {
          this.discovered.add(loc.id);
          this.locationToast = { title: loc.name, subtitle: loc.subtitle };
          this.locToastTimer = 3.8;
        }
      }
    }

    // Ghost placement preview
    if (this.place && this.ghostMesh) {
      const fx = -Math.sin(this.player.yaw);
      const fz = -Math.cos(this.player.yaw);
      const px = this.player.x + fx * 3.8;
      const pz = this.player.z + fz * 3.8;
      this.place.x = px;
      this.place.z = pz;
      this.place.ok = !this.colliders.some((c) => !c.dead && Math.hypot(c.x - px, c.z - pz) < this.place!.radius * 0.7);
      this.ghostMesh.position.set(px, this.getGroundY(px, pz), pz);
      this.ghostMesh.rotation.y = this.place.rot;
    }

    // Infinite warm 360° torch glow
    if (this.torchOn) {
      this.weaponsRig.torchLight.intensity = 28 + Math.sin(this.elapsed * 14) * 3.5;
    }

    // Battery-powered strong directional flashlight beam
    if (this.flashOn) {
      this.batteryPct -= dt * 0.65;
      if (this.batteryPct <= 0) {
        if (this.inv.bat > 0) {
          this.inv.bat--;
          this.batteryPct = 100;
          this.showHint('Батарейку автоматично замінено (+100%).', 2.0);
        } else {
          this.batteryPct = 0;
          this.flashOn = false;
          this.showHint('Ліхтарик розряджено! Знайди батарейку.', 2.2);
        }
      }
    }
    this.weaponsRig.flashlight.intensity = this.flashOn ? 85 : 0;
  }

  private emitHud() {
    // Offset clock by +6h so tod=0 is 06:00 dawn, 0.14 is 09:20 morning, 0.50 is 18:00 dusk, 0.75 is 00:00 midnight
    const mins = Math.floor(((this.tod * 24 + 6) % 24) * 60);
    const hh = String(Math.floor(mins / 60) % 24).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');

    // Tighter compass: only show discovered locations + village + camp!
    const compass: CompassMark[] = [];
    if (this.inCaveId < 0) {
      for (const loc of LOCATIONS) {
        const disc = this.discovered.has(loc.id);
        if (!disc && loc.id !== 'village' && loc.id !== 'camp') continue;
        const dx = loc.x - this.player.x;
        const dz = loc.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        let rel = Math.atan2(-dx, -dz) - this.player.yaw;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        compass.push({ id: loc.id, name: loc.name, angle: rel, dist, kind: loc.kind, discovered: disc });
      }
    }

    const spec = WEAPONS[this.weapon];
    const ammoText = spec.ammo ? `${this.inv.am[spec.ammo]}` : this.weapon === 5 ? `${this.inv.mol}` : this.weapon === 1 ? `${this.spearUses}` : '';
    const act = this.findAction();
    const activeCave = this.inCaveId >= 0 ? this.caves.find((c) => c.id === this.inCaveId) : null;

    this.onHud({
      locked: this.locked,
      started: this.started,
      dead: this.dead,
      isTouch: this.isTouch,
      sleeping: this.sleeping || this.caveFadeT > 0.25,
      inCave: this.inCaveId >= 0,
      caveName: activeCave ? activeCave.name : null,
      crouching: this.player.crouching,
      carryingCorpse: !!this.carriedCorpse,
      placing: !!this.place,
      placeValid: this.place?.ok ?? false,
      craftOpen: this.craftOpen,
      bagOpen: this.bagOpen,
      pauseOpen: this.pauseOpen,
      muted: this.audio.muted,
      quality: this.quality,
      day: this.day,
      timeText: `${hh}:${mm}`,
      nightFactor: this.night,
      hp: this.player.hp,
      st: this.player.st,
      hu: this.player.hu,
      th: this.player.th,
      tired: this.player.tired,
      armorType: this.inv.armorType,
      armorHp: this.inv.armorHp,
      armorMax: this.inv.armorMax,
      poisoned: this.poisonT > 0,
      stealthFactor: this.player.crouching ? 1 : 0,
      weaponId: this.weapon,
      weaponName: this.getActiveWeaponName(),
      weaponKind: spec.kind,
      ammoText,
      spearUses: this.spearUses,
      flashOn: this.flashOn,
      torchOn: this.torchOn,
      torchPct: this.torchPct,
      batteryPct: this.batteryPct,
      inv: { ...this.inv, am: { ...this.inv.am }, b: [...this.inv.b] },
      ownedWeapons: [...this.ownedWeapons],
      knownBerries: { ...this.knownBerries },
      prompt: act ? act.label : null,
      hint: this.hintText,
      locationToast: this.locationToast,
      hurtOpacity: Math.min(1, this.hurtT),
      bowCharge: this.bowCharge,
      kills: this.kills,
      mutantKills: this.mutantKills,
      bonesBurned: this.bonesBurned,
      animalsHunted: this.animalsHunted,
      discoveredCount: this.discovered.size,
      totalLocations: LOCATIONS.length,
      compass,
      headingDeg: ((-this.player.yaw * 180) / Math.PI + 360) % 360,
      hitMarker: this.hitMarker,
      hasSave: this.hasSave,
    });
  }

  private afterDraw(fn: () => void) {
    const gl = this.renderer.getContext();
    const fence = (gl as WebGL2RenderingContext).fenceSync?.((gl as WebGL2RenderingContext).SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) {
      this.frameId = window.setTimeout(fn, 16) as unknown as number;
      return;
    }
    const poll = () => {
      if (this.disposed) return;
      const status = (gl as WebGL2RenderingContext).clientWaitSync(fence, 0, 0);
      if (status === (gl as WebGL2RenderingContext).ALREADY_SIGNALED || status === (gl as WebGL2RenderingContext).CONDITION_SATISFIED) {
        (gl as WebGL2RenderingContext).deleteSync(fence);
        fn();
      } else {
        this.frameId = window.setTimeout(poll, 4) as unknown as number;
      }
    };
    this.frameId = window.setTimeout(poll, 0) as unknown as number;
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    if (this.caveFadeT > 0) this.caveFadeT = Math.max(0, this.caveFadeT - dt * 1.4);

    if (this.started && !this.dead && !this.craftOpen && !this.bagOpen && !this.pauseOpen) {
      this.tod += dt / CYCLE_SECONDS;
      if (this.tod >= 1) {
        this.tod -= 1;
        this.day++;
        this.duskNotified = false;
      }
      if (!this.duskNotified && this.night > 0.55) {
        this.duskNotified = true;
        this.showHint('Сутеніє... Увімкни ліхтар (F) або повертайся до багаття.', 3.2);
      }

      this.updatePlayer(dt);
      this.updateCannibals(dt);
      this.updateMutants(dt);
      this.updateWildlife(dt);
      this.updateResourceRegeneration(dt);

      // Update timers
      this.shotCd = Math.max(0, this.shotCd - dt);
      this.hurtT = Math.max(0, this.hurtT - dt * 1.4);
      this.hitMarker = Math.max(0, this.hitMarker - dt * 5);
      this.shake = Math.max(0, this.shake - dt * 1.5);
      this.recoil = Math.max(0, this.recoil - dt * 6);
      if (this.muzzleT > 0) {
        this.muzzleT -= dt;
        if (this.muzzleT <= 0) this.weaponsRig.muzzleLight.intensity = 0;
      }
      if (this.hintTimer > 0) {
        this.hintTimer -= dt;
        if (this.hintTimer <= 0) this.hintText = null;
      }
      if (this.locToastTimer > 0) {
        this.locToastTimer -= dt;
        if (this.locToastTimer <= 0) this.locationToast = null;
      }
      for (const tr of this.traps) tr.cd = Math.max(0, tr.cd - dt);

      // Bow charge
      if (this.bowCharging) this.bowCharge = Math.min(1, this.bowCharge + dt * 1.4);

      // Melee swing animation
      if (this.swing >= 0) {
        this.swing += dt * 4.2;
        if (this.swing > 0.4 && !this.hitDone) {
          this.hitDone = true;
          this.doMeleeHit();
        }
        if (this.swing >= 1) this.swing = -1;
      }

      // Howls & heartbeat
      this.howlT -= dt;
      if (this.howlT <= 0) {
        this.howlT = this.inCaveId >= 0 ? this.rnd(18, 34) : this.rnd(26, 48);
        if (this.inCaveId >= 0) this.audio.mutantRoar(this.rnd(-0.8, 0.8), 0.35);
        else if (this.night > 0.4) this.audio.scream(this.rnd(-0.9, 0.9), true, 0.28);
      }
      this.hbT -= dt;
      const danger =
        this.cannibals.some((c) => c.inCaveId === this.inCaveId && c.state === 2 && Math.hypot(c.x - this.player.x, c.z - this.player.z) < 16) ||
        this.mutants.some((m) => m.inCaveId === this.inCaveId && m.state === 2 && Math.hypot(m.x - this.player.x, m.z - this.player.z) < 20);
      if (danger && this.hbT <= 0) {
        this.hbT = 0.72;
        this.audio.heartbeat(0.7);
      }
    }

    // Chest lid animation
    for (const ch of this.chests) {
      if (ch.open && ch.lid.rotation.x > -1.6) ch.lid.rotation.x = Math.max(-1.6, ch.lid.rotation.x - dt * 4.5);
    }

    // Falling trees
    for (let i = this.fallingTrees.length - 1; i >= 0; i--) {
      const ft = this.fallingTrees[i];
      ft.t += dt;
      ft.g.rotateOnWorldAxis(ft.axis, dt * Math.min(2.6, ft.t * 3.8));
      if (ft.t > 1.25) {
        for (let k = 0; k < 4; k++) this.addItemDirect('w', ft.col.x + ft.dx * (1.2 + k * 0.9), ft.col.z + ft.dz * (1.2 + k * 0.9));
        this.scene.remove(ft.g);
        this.fallingTrees.splice(i, 1);
      }
    }

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vy -= (p.kind === 'flare' ? 2.5 : 13.5) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let hit = false;
      for (const m of this.mutants) {
        if (m.state === 9 || m.inCaveId !== this.inCaveId) continue;
        if (Math.hypot(m.x - p.x, m.z - p.z) < 1.5 && Math.abs(p.y - (this.getGroundY(m.x, m.z) + 1.5)) < 1.8) {
          this.damageMutant(m, p.dmg, p.vx * 0.05, p.vz * 0.05);
          if (p.kind === 'flare' || p.kind === 'molotov') {
            m.burning = 7.5;
            m.burnGroup.visible = true;
          }
          hit = true;
          break;
        }
      }
      if (!hit) {
        for (const c of this.cannibals) {
          if (c.state === 9 || c.inCaveId !== this.inCaveId) continue;
          if (Math.hypot(c.x - p.x, c.z - p.z) < 0.95 && Math.abs(p.y - (this.getGroundY(c.x, c.z) + 1.2)) < 1.3) {
            this.damageCannibal(c, p.dmg, p.vx * 0.05, p.vz * 0.05);
            if (p.kind === 'flare' || p.kind === 'molotov') this.igniteCannibal(c);
            hit = true;
            break;
          }
        }
      }
      if (!hit && this.inCaveId < 0) {
        for (const a of this.animals) {
          if (!a.alive) continue;
          if (Math.hypot(a.x - p.x, a.z - p.z) < 0.9 && Math.abs(p.y - (getTerrainHeight(a.x, a.z) + 0.5)) < 1.0) {
            this.damageAnimal(a, p.dmg);
            hit = true;
            break;
          }
        }
      }

      if (hit || p.y <= this.getGroundY(p.x, p.z) || p.life <= 0) {
        if (p.kind === 'molotov') {
          this.audio.glassShatter();
          this.spawnFirePool(p.x, p.z, 3.6, 10);
        } else if (p.kind === 'flare') {
          this.spawnFirePool(p.x, p.z, 2.5, 14);
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Fire pools
    for (let i = this.firePools.length - 1; i >= 0; i--) {
      const fp = this.firePools[i];
      fp.life -= dt;
      fp.flames.forEach((f, idx) => f.scale.setScalar((0.7 + Math.sin(this.elapsed * 14 + idx) * 0.25) * Math.min(1, fp.life / 2)));
      fp.light.intensity = 3.8 * Math.min(1, fp.life / 2);
      if (fp.life <= 0) {
        this.scene.remove(fp.group);
        this.firePools.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(pt.scale0 + (1 - pt.life / pt.maxLife) * pt.grow);
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Campfire flicker & smoke plumes
    for (const f of this.fires) {
      if (!f.torch) {
        f.fl.scale.setScalar(0.85 + Math.sin(this.elapsed * 12 + f.x) * 0.18);
        if (f.fl2) f.fl2.scale.setScalar(0.85 + Math.cos(this.elapsed * 16 + f.z) * 0.2);
      }
    }
    if (this.inCaveId < 0) {
      for (const sm of this.smokePlumes) {
        sm.timer -= dt;
        if (sm.timer <= 0) {
          sm.timer = 0.55;
          this.spawnParticle(sm.x + this.rnd(-0.4, 0.4), sm.y, sm.z + this.rnd(-0.4, 0.4), 0.3, 1.4, -0.2, 4.5, 0.65, this.pSmokeMat, 0, 2.2);
        }
      }
    }

    // Falling leaves drift around player (skip buffer upload when hidden/in cave/low quality)
    if (this.leafPoints.visible) {
      for (let i = 0; i < this.leafPos.length / 3; i++) {
        this.leafPos[i * 3] += Math.sin(this.elapsed + i) * 0.4 * dt;
        this.leafPos[i * 3 + 1] -= 0.75 * dt;
        if (this.leafPos[i * 3 + 1] < 0) {
          this.leafPos[i * 3] = this.player.x + this.rnd(-24, 24);
          this.leafPos[i * 3 + 1] = getTerrainHeight(this.player.x, this.player.z) + this.rnd(8, 15);
          this.leafPos[i * 3 + 2] = this.player.z + this.rnd(-24, 24);
        }
      }
      this.leafPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Update lighting, camera, and view weapons
    this.updateLighting();
    const bobY = this.player.ground ? Math.sin(this.player.bob) * 0.045 : 0;
    const shX = (Math.random() - 0.5) * this.shake;
    const shY = (Math.random() - 0.5) * this.shake;
    this.camera.position.set(this.player.x + shX, this.player.y + bobY + shY, this.player.z);
    this.camera.rotation.set(this.player.pitch + this.recoil * 0.08, this.player.yaw, 0);

    // Subtle weapon sway & melee swing pose
    const swAng = this.swing >= 0 ? Math.sin(this.swing * Math.PI) * 1.45 : 0;
    const activeObj =
      this.weapon === 0
        ? this.weaponsRig.axe
        : this.weapon === 1
          ? this.weaponsRig.spear
          : this.weapon === 2
            ? this.weaponsRig.machete
            : this.weapon === 3
              ? this.weaponsRig.club
              : this.weapon === 4
                ? this.weaponsRig.bow
                : this.weapon === 5
                  ? this.weaponsRig.molotov
                  : this.weapon === 9
                    ? this.weaponsRig.flare
                    : this.weaponsRig.gun;

    if (this.weapon === 4) {
      activeObj.position.set(-0.22 + this.bowCharge * 0.06, -0.18, -0.58 + this.bowCharge * 0.08);
    } else if (this.weapon === 6 || this.weapon === 7 || this.weapon === 8 || this.weapon === 9) {
      activeObj.position.set(0.28, -0.26 + this.recoil * 0.04, -0.46 + this.recoil * 0.14);
      activeObj.rotation.set(this.recoil * 0.25, 0, 0);
    } else if (this.weapon === 2) {
      activeObj.position.set(0.36, -0.48, -0.62);
      activeObj.rotation.set(-0.2 - swAng * 0.9, 0.15, 0.15 + swAng * 0.6);
    } else if (this.weapon === 1) {
      activeObj.position.set(0.38, -0.38, -0.68 - swAng * 0.28);
      activeObj.rotation.set(-Math.PI * 0.42 - swAng * 0.25, 0, 0.06);
    } else {
      activeObj.position.set(0.42, -0.46, -0.72);
      activeObj.rotation.set(-swAng * 1.15, swAng * 0.28, swAng * 0.4);
    }

    this.renderer.render(this.scene, this.camera);

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.15;
      this.emitHud();
    }

    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    document.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('resize', this.boundResize);
    document.removeEventListener('pointerlockchange', this.boundPointerLock);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
    disposeTextures(this.tex);
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
