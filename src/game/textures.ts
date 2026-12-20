import * as THREE from 'three';

export interface TextureSet {
  ground: THREE.CanvasTexture;
  pineBark: THREE.CanvasTexture;
  birchBark: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  plaster: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  slateRoof: THREE.CanvasTexture;
  rock: THREE.CanvasTexture;
  rustMetal: THREE.CanvasTexture;
  bone: THREE.CanvasTexture;
  cannibalSkin: THREE.CanvasTexture;
  cloth: THREE.CanvasTexture;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finishTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): TextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Forest floor with moss, dirt speckles, and autumn leaves
  const [gc, gctx] = makeCanvas(512);
  gctx.fillStyle = '#a9a28f';
  gctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 90 + Math.floor(Math.random() * 90);
    gctx.fillStyle = `rgba(${v + 12}, ${v + 4}, ${v - 18}, 0.42)`;
    gctx.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 5);
  }
  const leafPalette = ['rgba(182,102,32,0.58)', 'rgba(142,76,26,0.54)', 'rgba(204,154,48,0.52)', 'rgba(92,108,46,0.45)'];
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    gctx.save();
    gctx.translate(x, y);
    gctx.rotate(Math.random() * Math.PI * 2);
    gctx.fillStyle = leafPalette[i % leafPalette.length];
    gctx.beginPath();
    gctx.ellipse(0, 0, 2.5 + Math.random() * 3.5, 1.4 + Math.random() * 2, 0, 0, Math.PI * 2);
    gctx.fill();
    gctx.restore();
  }

  // Pine bark
  const [pbc, pbctx] = makeCanvas(256);
  pbctx.fillStyle = '#4a3522';
  pbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const w = 3 + Math.random() * 9;
    const shade = 38 + Math.floor(Math.random() * 42);
    pbctx.fillStyle = `rgba(${shade + 22}, ${shade + 6}, ${shade - 10}, 0.65)`;
    pbctx.fillRect(x, Math.random() * 256, w, 18 + Math.random() * 44);
  }
  for (let i = 0; i < 90; i++) {
    pbctx.fillStyle = 'rgba(24,15,9,0.55)';
    pbctx.fillRect(Math.random() * 256, 0, 1 + Math.random() * 2.5, 256);
  }

  // Birch bark
  const [bbc, bbctx] = makeCanvas(256);
  bbctx.fillStyle = '#dcd7c9';
  bbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const y = Math.random() * 256;
    const h = 2 + Math.random() * 6;
    bbctx.fillStyle = i % 3 === 0 ? 'rgba(42,38,34,0.8)' : 'rgba(130,122,108,0.45)';
    bbctx.fillRect(Math.random() * 256, y, 16 + Math.random() * 46, h);
  }
  // Dark base spots
  bbctx.fillStyle = 'rgba(26,22,18,0.65)';
  for (let i = 0; i < 45; i++) {
    bbctx.fillRect(Math.random() * 256, 185 + Math.random() * 70, 8 + Math.random() * 24, 6 + Math.random() * 14);
  }

  // Wood planks
  const [wc, wctx] = makeCanvas(256);
  wctx.fillStyle = '#65492e';
  wctx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 8; p++) {
    const y = p * 32;
    const tone = (Math.random() - 0.5) * 20;
    wctx.fillStyle = `rgb(${102 + tone}, ${74 + tone * 0.8}, ${48 + tone * 0.6})`;
    wctx.fillRect(0, y, 256, 30);
    wctx.fillStyle = 'rgba(20,13,8,0.6)';
    wctx.fillRect(0, y + 30, 256, 2);
    for (let g = 0; g < 18; g++) {
      wctx.fillStyle = `rgba(38,24,12,${0.12 + Math.random() * 0.14})`;
      wctx.fillRect(0, y + Math.random() * 28, 256, 1);
    }
  }

  // Weathered plaster wall (Ukrainian village huts)
  const [plc, plctx] = makeCanvas(256);
  plctx.fillStyle = '#cfc4aa';
  plctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 165 + Math.floor(Math.random() * 55);
    plctx.fillStyle = `rgba(${v}, ${v - 10}, ${v - 28}, 0.25)`;
    plctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 10, 4 + Math.random() * 10);
  }
  // Dampness at bottom
  const damp = plctx.createLinearGradient(0, 140, 0, 256);
  damp.addColorStop(0, 'rgba(72,62,42,0)');
  damp.addColorStop(1, 'rgba(58,52,36,0.58)');
  plctx.fillStyle = damp;
  plctx.fillRect(0, 140, 256, 116);
  // Subtle cracks
  plctx.strokeStyle = 'rgba(52,44,34,0.45)';
  plctx.lineWidth = 1.5;
  for (let c = 0; c < 6; c++) {
    let x = Math.random() * 256;
    let y = Math.random() * 200;
    plctx.beginPath();
    plctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 28;
      y += Math.random() * 24;
      plctx.lineTo(x, y);
    }
    plctx.stroke();
  }

  // Concrete (bunker)
  const [cc, cctx] = makeCanvas(256);
  cctx.fillStyle = '#797b74';
  cctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    const v = 86 + Math.floor(Math.random() * 68);
    cctx.fillStyle = `rgba(${v},${v + 1},${v - 3},0.3)`;
    cctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 2 + Math.random() * 6);
  }
  cctx.fillStyle = 'rgba(35,38,32,0.4)';
  cctx.fillRect(0, 126, 256, 3);
  cctx.fillRect(126, 0, 3, 256);
  const moss = cctx.createLinearGradient(0, 180, 0, 256);
  moss.addColorStop(0, 'rgba(52,66,34,0)');
  moss.addColorStop(1, 'rgba(52,66,34,0.5)');
  cctx.fillStyle = moss;
  cctx.fillRect(0, 180, 256, 76);

  // Corrugated slate roof (шифер)
  const [src, srctx] = makeCanvas(256);
  srctx.fillStyle = '#5e6265';
  srctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const g = srctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, 'rgba(20,22,24,0.42)');
    g.addColorStop(0.5, 'rgba(180,185,188,0.22)');
    g.addColorStop(1, 'rgba(20,22,24,0.42)');
    srctx.fillStyle = g;
    srctx.fillRect(x, 0, 16, 256);
  }
  for (let i = 0; i < 600; i++) {
    srctx.fillStyle = i % 2 ? 'rgba(62,78,38,0.22)' : 'rgba(38,36,34,0.25)';
    srctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 12, 3 + Math.random() * 10);
  }

  // Rock / Cave stone
  const [rkc, rkctx] = makeCanvas(256);
  rkctx.fillStyle = '#5d5c57';
  rkctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 54 + Math.floor(Math.random() * 68);
    rkctx.fillStyle = `rgba(${v},${v - 1},${v - 4},0.36)`;
    rkctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 9, 2 + Math.random() * 8);
  }

  // Rusty metal
  const [rmc, rmctx] = makeCanvas(256);
  rmctx.fillStyle = '#4c583c';
  rmctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    rmctx.fillStyle = i % 3 === 0 ? 'rgba(138,62,28,0.42)' : 'rgba(84,42,22,0.34)';
    rmctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 16, 4 + Math.random() * 12);
  }

  // Bone texture
  const [bnc, bnctx] = makeCanvas(128);
  bnctx.fillStyle = '#d8ccb1';
  bnctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) {
    bnctx.fillStyle = i % 2 ? 'rgba(130,112,86,0.22)' : 'rgba(248,242,226,0.25)';
    bnctx.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 12, 1 + Math.random() * 3);
  }

  // Cannibal skin with mud, ash & warpaint streaks
  const [csc, csctx] = makeCanvas(256);
  csctx.fillStyle = '#8b7f6c';
  csctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1100; i++) {
    const v = 90 + Math.floor(Math.random() * 58);
    csctx.fillStyle = `rgba(${v},${v - 10},${v - 20},0.28)`;
    csctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 9, 3 + Math.random() * 9);
  }
  csctx.fillStyle = 'rgba(120,22,18,0.55)';
  for (let s = 0; s < 14; s++) {
    csctx.fillRect(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 20, 24 + Math.random() * 60);
  }
  csctx.fillStyle = 'rgba(220,210,185,0.26)';
  for (let s = 0; s < 10; s++) {
    csctx.fillRect(Math.random() * 256, Math.random() * 256, 18 + Math.random() * 44, 3 + Math.random() * 6);
  }

  // Cloth / burlap
  const [clc, clctx] = makeCanvas(128);
  clctx.fillStyle = '#8c7e68';
  clctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    clctx.fillStyle = 'rgba(42,35,28,0.25)';
    clctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 4) {
    clctx.fillStyle = 'rgba(225,212,188,0.2)';
    clctx.fillRect(x, 0, 1, 128);
  }

  return {
    ground: finishTexture(gc, 68, 68, maxAniso),
    pineBark: finishTexture(pbc, 1, 2, maxAniso),
    birchBark: finishTexture(bbc, 1, 2, maxAniso),
    woodPlank: finishTexture(wc, 2, 2, maxAniso),
    plaster: finishTexture(plc, 2, 1, maxAniso),
    concrete: finishTexture(cc, 2, 2, maxAniso),
    slateRoof: finishTexture(src, 3, 2, maxAniso),
    rock: finishTexture(rkc, 2, 2, maxAniso),
    rustMetal: finishTexture(rmc, 2, 2, maxAniso),
    bone: finishTexture(bnc, 1, 1, maxAniso),
    cannibalSkin: finishTexture(csc, 1, 1, maxAniso),
    cloth: finishTexture(clc, 2, 2, maxAniso),
  };
}

export function disposeTextures(set: TextureSet) {
  Object.values(set).forEach((t) => t.dispose());
}
