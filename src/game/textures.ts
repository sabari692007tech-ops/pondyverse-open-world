import * as THREE from 'three';

export interface ProceduralTextures {
  asphalt: THREE.CanvasTexture;
  promenade: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  redEarth: THREE.CanvasTexture;
  frenchYellow: THREE.CanvasTexture;
  frenchCoral: THREE.CanvasTexture;
  frenchCream: THREE.CanvasTexture;
  frenchPink: THREE.CanvasTexture;
  tamilStore: THREE.CanvasTexture;
  gopuram: THREE.CanvasTexture;
  basilica: THREE.CanvasTexture;
  animeFaceKarthik: THREE.CanvasTexture;
  animeFaceAnanya: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  signCoromandel: THREE.CanvasTexture;
  signMission: THREE.CanvasTexture;
  signBusStand: THREE.CanvasTexture;
  signRailway: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function addNoiseGrain(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.06, count = 2200) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const s = 1 + Math.random() * 2;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.1})`;
    ctx.fillRect(x, y, s, s);
  }
}

function buildFrenchFacade(
  baseHex: string,
  trimHex: string,
  shutterHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  addNoiseGrain(ctx, 256, 256, 0.045, 2000);

  // Subtle vertical plaster rain streaks
  ctx.fillStyle = 'rgba(0,0,0,0.03)';
  for (let x = 0; x < 256; x += 24) {
    ctx.fillRect(x, 0, 6, 256);
  }

  // Horizontal cornice bands (colonial molding)
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillRect(0, 122, 256, 10);
  ctx.fillRect(0, 240, 256, 16);

  // Upper floor shuttered French windows
  const winXs = [24, 102, 180];
  for (const wx of winXs) {
    // Frame
    ctx.fillStyle = trimHex;
    ctx.fillRect(wx - 5, 28, 60, 82);
    // Dark glass interior
    ctx.fillStyle = '#1b2735';
    ctx.fillRect(wx + 8, 36, 34, 68);
    // Window crossbars
    ctx.fillStyle = trimHex;
    ctx.fillRect(wx + 24, 36, 2, 68);
    ctx.fillRect(wx + 8, 68, 34, 2);
    // Louvered wooden shutters
    ctx.fillStyle = shutterHex;
    ctx.fillRect(wx - 3, 35, 11, 70);
    ctx.fillRect(wx + 42, 35, 11, 70);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let ly = 40; ly < 102; ly += 6) {
      ctx.fillRect(wx - 2, ly, 9, 2);
      ctx.fillRect(wx + 43, ly, 9, 2);
    }
    // Lower arched doorway / ground window
    ctx.fillStyle = trimHex;
    ctx.beginPath();
    ctx.arc(wx + 25, 174, 26, Math.PI, 0);
    ctx.lineTo(wx + 51, 240);
    ctx.lineTo(wx - 1, 240);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2b241d';
    ctx.beginPath();
    ctx.arc(wx + 25, 174, 20, Math.PI, 0);
    ctx.lineTo(wx + 45, 240);
    ctx.lineTo(wx + 5, 240);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shutterHex;
    ctx.fillRect(wx + 8, 178, 15, 60);
    ctx.fillRect(wx + 27, 178, 15, 60);
  }

  return finalizeTexture(c, anisotropy, 1, 1, true);
}

function buildTamilStoreFacade(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f3ece0';
  ctx.fillRect(0, 0, 256, 256);
  addNoiseGrain(ctx, 256, 256, 0.05, 1800);

  // Colored upper fascia
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, 256, 20);
  ctx.fillStyle = '#e85d3f';
  ctx.fillRect(0, 128, 256, 26);

  // Crisp Tamil/English shop banner band
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PONDY BAZAAR • புதுச்சேரி', 128, 146);

  // Upper residential windows
  for (let i = 0; i < 3; i++) {
    const x = 22 + i * 80;
    ctx.fillStyle = '#263649';
    ctx.fillRect(x, 42, 48, 60);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 42, 48, 60);
  }

  // Ground shop shutters & glowing awnings
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(14, 158, 108, 14);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(134, 158, 108, 14);

  ctx.fillStyle = '#2d3748';
  ctx.fillRect(20, 174, 96, 82);
  ctx.fillRect(140, 174, 96, 82);

  // Warm lit interior shop displays
  ctx.fillStyle = '#f59e0b';
  ctx.globalAlpha = 0.5;
  ctx.fillRect(28, 182, 80, 48);
  ctx.fillRect(148, 182, 80, 48);
  ctx.globalAlpha = 1;

  return finalizeTexture(c, anisotropy, 1, 1, true);
}

function buildGopuramTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const bands = ['#f59e0b', '#e11d48', '#0284c7', '#16a34a', '#facc15', '#ea580c', '#7c3aed', '#0d9488'];
  const bh = 256 / bands.length;
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bh, 256, bh);
    // Ornamental Dravidian niche arches
    ctx.fillStyle = '#fef3c7';
    for (let x = 8; x < 256; x += 28) {
      ctx.fillRect(x, i * bh + 5, 16, bh - 10);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x + 4, i * bh + 10, 8, bh - 15);
      ctx.fillStyle = '#fef3c7';
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, i * bh + bh - 4, 256, 4);
  });
  return finalizeTexture(c, anisotropy, 1, 1, true);
}

function buildBasilicaTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9b2c2c';
  ctx.fillRect(0, 0, 256, 256);
  addNoiseGrain(ctx, 256, 256, 0.04, 1500);
  // Crisp white neo-Gothic trim lines
  ctx.fillStyle = '#f8f5ef';
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 120, 256, 10);
  ctx.fillRect(0, 240, 256, 16);
  for (let x = 0; x <= 256; x += 64) {
    ctx.fillRect(x - 4, 0, 8, 256);
  }
  // Stained-glass lancet windows
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(cx, 54, 14, Math.PI, 0);
    ctx.lineTo(cx + 14, 108);
    ctx.lineTo(cx - 14, 108);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f8f5ef';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(cx, 168, 16, Math.PI, 0);
    ctx.lineTo(cx + 16, 232);
    ctx.lineTo(cx - 16, 232);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  return finalizeTexture(c, anisotropy, 1, 1, true);
}

function buildAnimeFace(isFemale: boolean, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Warm Indian coastal skin tone
  ctx.fillStyle = isFemale ? '#d8a07a' : '#c68c63';
  ctx.fillRect(0, 0, 256, 256);

  // Soft blush cheeks
  ctx.fillStyle = isFemale ? 'rgba(235, 105, 115, 0.35)' : 'rgba(215, 100, 90, 0.22)';
  ctx.beginPath();
  ctx.ellipse(68, 156, 24, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(188, 156, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Large expressive anime eyes
  const eyePositions = [78, 178];
  for (const ex of eyePositions) {
    // Upper lash
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(ex, 118, 28, isFemale ? 24 : 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, 121, 24, isFemale ? 19 : 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Deep warm iris gradient
    const grad = ctx.createLinearGradient(ex, 105, ex, 138);
    grad.addColorStop(0, isFemale ? '#1e293b' : '#1f2937');
    grad.addColorStop(0.6, isFemale ? '#0284c7' : '#92400e');
    grad.addColorStop(1, isFemale ? '#7dd3fc' : '#f59e0b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(ex, 122, 14, isFemale ? 16 : 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, 122, 6, 0, Math.PI * 2);
    ctx.fill();
    // Starlight catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 6, 114, 4.5, 0, Math.PI * 2);
    ctx.arc(ex + 5, 128, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive eyebrows
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = isFemale ? 5 : 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(50, 92);
  ctx.quadraticCurveTo(78, 84, 104, 92);
  ctx.moveTo(152, 92);
  ctx.quadraticCurveTo(178, 84, 206, 92);
  ctx.stroke();

  // Subtle nose & confident smile
  ctx.strokeStyle = 'rgba(100,50,30,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 144);
  ctx.lineTo(124, 158);
  ctx.stroke();

  ctx.strokeStyle = '#5c2b29';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 174, 22, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildSignboard(title: string, subtitle: string, bg: string, fg: string, border: string, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = fg;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 76);

  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = border;
  ctx.fillText(subtitle, 256, 122);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildContactShadow(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(5, 10, 20, 0.58)');
  grad.addColorStop(0.55, 'rgba(5, 10, 20, 0.22)');
  grad.addColorStop(1, 'rgba(5, 10, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextures {
  const aniso = renderer.capabilities.getMaxAnisotropy();

  // Asphalt
  const [ac, actx] = makeCanvas(256, 256);
  actx.fillStyle = '#2d3138';
  actx.fillRect(0, 0, 256, 256);
  addNoiseGrain(actx, 256, 256, 0.08, 4500);
  // Subtle tire wear bands
  actx.fillStyle = 'rgba(0,0,0,0.08)';
  actx.fillRect(46, 0, 42, 256);
  actx.fillRect(168, 0, 42, 256);
  const asphalt = finalizeTexture(ac, aniso, 1, 8, true);

  // Promenade cobblestone
  const [pc, pctx] = makeCanvas(256, 256);
  pctx.fillStyle = '#c9bfae';
  pctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    const off = (y / 32) % 2 === 0 ? 0 : 16;
    for (let x = -16; x < 256; x += 32) {
      pctx.fillStyle = Math.random() > 0.5 ? '#d4cab8' : '#bcae9a';
      pctx.fillRect(x + off + 2, y + 2, 28, 28);
    }
  }
  addNoiseGrain(pctx, 256, 256, 0.04, 1400);
  const promenade = finalizeTexture(pc, aniso, 4, 24, true);

  // Sand
  const [sc, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#e5cfa0';
  sctx.fillRect(0, 0, 256, 256);
  addNoiseGrain(sctx, 256, 256, 0.07, 4000);
  const sand = finalizeTexture(sc, aniso, 16, 16, true);

  // Grass (Bharathi Park & coastal lawns)
  const [gc, gctx] = makeCanvas(256, 256);
  gctx.fillStyle = '#3f6c3c';
  gctx.fillRect(0, 0, 256, 256);
  addNoiseGrain(gctx, 256, 256, 0.08, 4500);
  const grass = finalizeTexture(gc, aniso, 16, 16, true);

  // Red Auroville earth
  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#a8593c';
  rctx.fillRect(0, 0, 256, 256);
  addNoiseGrain(rctx, 256, 256, 0.08, 4500);
  const redEarth = finalizeTexture(rc, aniso, 10, 10, true);

  const frenchYellow = buildFrenchFacade('#f0c85e', '#fdf9f0', '#4f6d5a', aniso);
  const frenchCoral = buildFrenchFacade('#dc7e65', '#fdf9f0', '#38516b', aniso);
  const frenchCream = buildFrenchFacade('#efe6d5', '#ffffff', '#6b5344', aniso);
  const frenchPink = buildFrenchFacade('#e2a3b0', '#fefaf6', '#465e56', aniso);
  const tamilStore = buildTamilStoreFacade(aniso);
  const gopuram = buildGopuramTexture(aniso);
  const basilica = buildBasilicaTexture(aniso);
  const animeFaceKarthik = buildAnimeFace(false, aniso);
  const animeFaceAnanya = buildAnimeFace(true, aniso);
  const contactShadow = buildContactShadow();

  const signCoromandel = buildSignboard('COROMANDEL CAFÉ', 'கோரமண்டல் கஃபே', '#1e3a5f', '#fef3c7', '#f2a93b', aniso);
  const signMission = buildSignboard('MISSION ST BAZAAR', 'மிஷன் தெரு சந்தை', '#7c2d12', '#fff7ed', '#fbbf24', aniso);
  const signBusStand = buildSignboard('PONDICHERRY BUS STAND', 'புதுச்சேரி பேருந்து நிலையம்', '#1d4ed8', '#ffffff', '#facc15', aniso);
  const signRailway = buildSignboard('PUDUCHERRY JN', 'புதுச்சேரி ரயில் நிலையம்', '#991b1b', '#fef9c3', '#f59e0b', aniso);

  const list = [
    asphalt,
    promenade,
    sand,
    grass,
    redEarth,
    frenchYellow,
    frenchCoral,
    frenchCream,
    frenchPink,
    tamilStore,
    gopuram,
    basilica,
    animeFaceKarthik,
    animeFaceAnanya,
    contactShadow,
    signCoromandel,
    signMission,
    signBusStand,
    signRailway,
  ];

  return {
    asphalt,
    promenade,
    sand,
    grass,
    redEarth,
    frenchYellow,
    frenchCoral,
    frenchCream,
    frenchPink,
    tamilStore,
    gopuram,
    basilica,
    animeFaceKarthik,
    animeFaceAnanya,
    contactShadow,
    signCoromandel,
    signMission,
    signBusStand,
    signRailway,
    dispose: () => list.forEach((t) => t.dispose()),
  };
}
