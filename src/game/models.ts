import * as THREE from 'three';
import type { CharacterCustomization, VehicleType } from './types';
import type { ProceduralTextures } from './textures';
import { VEHICLE_SPECS } from './worldData';

export interface HeroRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  shadow: THREE.Mesh;
}

export interface VehicleRig {
  root: THREE.Group;
  chassis: THREE.Group;
  wheels: THREE.Object3D[];
  frontPivots: THREE.Object3D[];
  headlights: THREE.Mesh[];
  taillights: THREE.Mesh[];
  nitroFlames: THREE.Mesh[];
  shadow: THREE.Mesh;
  paintMaterials: THREE.MeshPhysicalMaterial[];
}

export function createAnimeHero(custom: CharacterCustomization, textures: ProceduralTextures): HeroRig {
  const isFemale = custom.heroId === 'ananya';
  const root = new THREE.Group();

  // Contact shadow disc grounded just above floor
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: isFemale ? '#d8a07a' : '#c68c63', roughness: 0.72, metalness: 0.02 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: custom.outfitColor, roughness: 0.62, metalness: 0.08 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: custom.pantsColor, roughness: 0.8, metalness: 0.04 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: custom.shoeColor, roughness: 0.35, metalness: 0.15 });
  const hairMat = new THREE.MeshStandardMaterial({ color: custom.hairColor, roughness: 0.42, metalness: 0.12 });

  // Torso (layered jacket/kurta silhouette)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.42 : 0.48, 0.56, 0.28), outfitMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  body.add(torso);

  // Inner shirt collar stripe
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.48, 0.3),
    new THREE.MeshStandardMaterial({ color: '#f8f5ef', roughness: 0.75 })
  );
  collar.position.set(0, 1.14, 0.005);
  body.add(collar);

  // Belt trim
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.44 : 0.5, 0.07, 0.3),
    new THREE.MeshStandardMaterial({ color: '#1e1b18', roughness: 0.3, metalness: 0.4 })
  );
  belt.position.y = 0.85;
  body.add(belt);

  // Articulated legs (pivoted at hip)
  const makeLeg = (xOff: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), pantsMat);
    thigh.position.y = -0.36;
    thigh.castShadow = true;
    legGroup.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.28), shoeMat);
    shoe.position.set(0, -0.77, 0.05);
    shoe.castShadow = true;
    legGroup.add(shoe);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  body.add(leftLeg, rightLeg);

  // Articulated arms (pivoted at shoulder)
  const makeArm = (xOff: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOff, 1.35, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.32, 0.16), outfitMat);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    armGroup.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.13), skinMat);
    forearm.position.y = -0.44;
    forearm.castShadow = true;
    armGroup.add(forearm);
    return armGroup;
  };
  const leftArm = makeArm(isFemale ? -0.3 : -0.33);
  const rightArm = makeArm(isFemale ? 0.3 : 0.33);
  body.add(leftArm, rightArm);

  // Head with expressive anime face on +Z front face
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 10), skinMat);
  neck.position.y = -0.06;
  head.add(neck);

  const faceTex = isFemale ? textures.animeFaceAnanya : textures.animeFaceKarthik;
  const headMats = [
    skinMat,
    skinMat,
    hairMat,
    skinMat,
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 }),
    hairMat,
  ];
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.36), headMats);
  skull.position.y = 0.18;
  skull.castShadow = true;
  head.add(skull);

  // Anime Hair Styles
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.4), hairMat);
  cap.position.set(0, 0.36, -0.01);
  cap.castShadow = true;
  head.add(cap);

  if (custom.hairStyle === 'spiky') {
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 5), hairMat);
      spike.position.set(i * 0.075, 0.46, 0.03 - Math.abs(i) * 0.03);
      spike.rotation.set(0.35, 0, -i * 0.22);
      head.add(spike);
    }
  } else if (custom.hairStyle === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 7), hairMat);
    tail.position.set(0, 0.14, -0.28);
    tail.rotation.x = Math.PI + 0.35;
    head.add(tail);
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.06), hairMat);
    bangs.position.set(0, 0.31, 0.19);
    head.add(bangs);
  } else if (custom.hairStyle === 'bob') {
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.28), hairMat);
    sideL.position.set(-0.2, 0.18, -0.04);
    const sideR = sideL.clone();
    sideR.position.x = 0.2;
    head.add(sideL, sideR);
  } else {
    // wave
    const wave = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12), hairMat);
    wave.rotation.z = Math.PI / 2;
    wave.position.set(0, 0.4, 0.02);
    head.add(wave);
  }

  // Optional Accessories
  if (custom.accessory === 'sunglasses') {
    const lensMat = new THREE.MeshPhysicalMaterial({ color: '#0b1320', roughness: 0.08, metalness: 0.85, clearcoat: 1 });
    const glassBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.085, 0.05), lensMat);
    glassBar.position.set(0, 0.2, 0.19);
    head.add(glassBar);
  } else if (custom.accessory === 'headband') {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.41, 0.06, 0.39),
      new THREE.MeshStandardMaterial({ color: '#f2a93b', roughness: 0.5 })
    );
    band.position.set(0, 0.31, 0);
    head.add(band);
  } else if (custom.accessory === 'scarf') {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.05, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#f2a93b', roughness: 0.78 })
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.38, 0);
    body.add(scarf);
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.34, 0.04),
      new THREE.MeshStandardMaterial({ color: '#f2a93b', roughness: 0.78 })
    );
    tail.position.set(0.1, 1.24, -0.18);
    tail.rotation.x = 0.22;
    body.add(tail);
  } else if (custom.accessory === 'backpack') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.4, 0.18),
      new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.65 })
    );
    pack.position.set(0, 1.15, -0.22);
    pack.castShadow = true;
    body.add(pack);
  }

  body.add(head);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, shadow };
}

export function createVehicleMesh(
  type: VehicleType,
  primaryColor: string | undefined,
  secondaryColor: string | undefined,
  wheelStyle: 'classic' | 'sport' | 'gold',
  textures: ProceduralTextures
): VehicleRig {
  const spec = VEHICLE_SPECS[type];
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const pColor = primaryColor ?? spec.defaultColor;
  const sColor = secondaryColor ?? spec.secondaryColor;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: pColor,
    roughness: 0.24,
    metalness: type === 'bus' || type === 'truck' || type === 'auto' ? 0.3 : 0.65,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: sColor, roughness: 0.42, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#172536',
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1,
    transparent: true,
    opacity: 0.86,
  });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.9, metalness: 0.05 });
  const rimColor = wheelStyle === 'gold' ? '#eab308' : wheelStyle === 'sport' ? '#e2e8f0' : '#94a3b8';
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.22, metalness: 0.9 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#ffdf80', emissiveIntensity: 0.3 });
  const taillightMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.35 });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.88 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.width * 1.45, spec.length * 1.25),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const wheels: THREE.Object3D[] = [];
  const frontPivots: THREE.Object3D[] = [];
  const headlights: THREE.Mesh[] = [];
  const taillights: THREE.Mesh[] = [];
  const nitroFlames: THREE.Mesh[] = [];

  const addWheel = (x: number, y: number, z: number, r: number, w: number, isFront: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const spin = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spin.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.03, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    spin.add(rim);
    pivot.add(spin);
    chassis.add(pivot);
    wheels.push(spin);
    if (isFront) frontPivots.push(pivot);
  };

  const addLights = (wOff: number, hY: number, zFront: number, zBack: number, size = 0.24) => {
    [-wOff, wOff].forEach((x) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(size * 1.4, size * 0.7, 0.1), headlightMat.clone());
      hl.position.set(x, hY, zFront);
      chassis.add(hl);
      headlights.push(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(size * 1.4, size * 0.6, 0.1), taillightMat.clone());
      tl.position.set(x, hY, zBack);
      chassis.add(tl);
      taillights.push(tl);
    });
  };

  const addNitro = (xOff: number, y: number, zBack: number) => {
    const offsets = xOff === 0 ? [0] : [-xOff, xOff];
    offsets.forEach((x) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 8), flameMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(x, y, zBack - 0.45);
      cone.visible = false;
      chassis.add(cone);
      nitroFlames.push(cone);
    });
  };

  if (type === 'auto') {
    // Iconic Pondicherry Yellow & Green Auto Rickshaw
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.42, 2.35), trimMat);
    base.position.set(0, 0.46, -0.05);
    base.castShadow = true;
    chassis.add(base);
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 0.78, 8), trimMat);
    nose.position.set(0, 0.66, 0.95);
    nose.scale.set(1, 1, 0.65);
    chassis.add(nose);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.88, 1.55), paintMat);
    hood.position.set(0, 1.12, -0.32);
    hood.castShadow = true;
    chassis.add(hood);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.18, 2.15), paintMat);
    roof.position.set(0, 1.58, -0.02);
    chassis.add(roof);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.08), glassMat);
    windshield.position.set(0, 1.24, 0.96);
    windshield.rotation.x = -0.18;
    chassis.add(windshield);
    // 3 wheels
    addWheel(0, 0.26, 1.02, 0.25, 0.16, true);
    addWheel(-0.62, 0.26, -0.78, 0.25, 0.18, false);
    addWheel(0.62, 0.26, -0.78, 0.25, 0.18, false);
    addLights(0.42, 0.72, 1.22, -1.24, 0.16);
    addNitro(0, 0.34, -1.25);
  } else if (type === 'motorcycle' || type === 'scooter') {
    const isScooter = type === 'scooter';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(isScooter ? 0.42 : 0.36, isScooter ? 0.56 : 0.5, isScooter ? 1.4 : 1.75), paintMat);
    frame.position.set(0, isScooter ? 0.52 : 0.72, 0);
    frame.castShadow = true;
    chassis.add(frame);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.85), trimMat);
    seat.position.set(0, isScooter ? 0.78 : 0.92, -0.22);
    chassis.add(seat);
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.74, 8), rimMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, isScooter ? 1.06 : 1.08, isScooter ? 0.52 : 0.55);
    chassis.add(handlebar);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.65, 8), paintMat);
    stem.position.set(0, 0.82, isScooter ? 0.56 : 0.6);
    stem.rotation.x = -0.22;
    chassis.add(stem);
    const r = spec.wheelRadius;
    addWheel(0, r, isScooter ? 0.62 : 0.78, r, 0.14, true);
    addWheel(0, r, isScooter ? -0.62 : -0.78, r, 0.16, false);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), headlightMat.clone());
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, isScooter ? 0.92 : 0.98, isScooter ? 0.72 : 0.76);
    chassis.add(hl);
    headlights.push(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.08), taillightMat.clone());
    tl.position.set(0, 0.76, isScooter ? -0.75 : -0.92);
    chassis.add(tl);
    taillights.push(tl);
    addNitro(0, 0.4, isScooter ? -0.82 : -0.98);
  } else if (type === 'bus') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.35, 9.0), paintMat);
    body.position.set(0, 1.72, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    chassis.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.62, 9.02), trimMat);
    stripe.position.set(0, 1.05, 0);
    chassis.add(stripe);
    const windows = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.92, 8.1), glassMat);
    windows.position.set(0, 2.02, -0.05);
    chassis.add(windows);
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.08, 0.08), glassMat);
    frontGlass.position.set(0, 2.02, 4.52);
    chassis.add(frontGlass);
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 2.8), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 }));
    ac.position.set(0, 3.0, 0);
    chassis.add(ac);
    addWheel(-1.18, 0.5, 2.8, 0.5, 0.36, true);
    addWheel(1.18, 0.5, 2.8, 0.5, 0.36, true);
    addWheel(-1.18, 0.5, -2.6, 0.5, 0.42, false);
    addWheel(1.18, 0.5, -2.6, 0.5, 0.42, false);
    addLights(0.88, 0.95, 4.54, -4.54, 0.26);
    addNitro(0.6, 0.55, -4.55);
  } else if (type === 'truck') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.15, 2.4), paintMat);
    cab.position.set(0, 1.62, 2.35);
    cab.castShadow = true;
    chassis.add(cab);
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 0.1), glassMat);
    cabGlass.position.set(0, 2.05, 3.55);
    chassis.add(cabGlass);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.42, 2.05, 4.7), trimMat);
    cargo.position.set(0, 1.85, -1.25);
    cargo.castShadow = true;
    chassis.add(cargo);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.28, 7.2), rubberMat);
    deck.position.set(0, 0.72, 0);
    chassis.add(deck);
    addWheel(-1.12, 0.52, 2.45, 0.52, 0.38, true);
    addWheel(1.12, 0.52, 2.45, 0.52, 0.38, true);
    addWheel(-1.12, 0.52, -1.9, 0.52, 0.42, false);
    addWheel(1.12, 0.52, -1.9, 0.52, 0.42, false);
    addLights(0.82, 0.98, 3.6, -3.65, 0.24);
    addNitro(0.65, 0.55, -3.65);
  } else if (type === 'boat') {
    // Open-deck Bay of Bengal Speedboat
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 5.4), paintMat);
    hull.position.set(0, 0.42, -0.2);
    hull.castShadow = true;
    chassis.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.8, 4), paintMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.32, 1, 0.48);
    bow.position.set(0, 0.45, 3.25);
    chassis.add(bow);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.22, 5.35), trimMat);
    stripe.position.set(0, 0.52, -0.2);
    chassis.add(stripe);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.2, 4.4),
      new THREE.MeshStandardMaterial({ color: '#d4b88c', roughness: 0.78 })
    );
    deck.position.set(0, 0.72, -0.35);
    chassis.add(deck);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 0.14), glassMat);
    windshield.position.set(0, 1.05, 0.85);
    windshield.rotation.x = -0.35;
    chassis.add(windshield);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 2.0), trimMat);
    canopy.position.set(0, 1.72, -0.45);
    chassis.add(canopy);
    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.65, 0.52), rubberMat);
    motor.position.set(0, 0.72, -3.05);
    chassis.add(motor);
    addLights(0.75, 0.85, 2.6, -2.95, 0.16);
    addNitro(0, 0.35, -3.2);
    shadow.visible = false;
  } else {
    // Cars: supercar, sportscar, suv, indiancar
    const isSuper = type === 'supercar';
    const isSuv = type === 'suv';
    const lowerH = isSuper ? 0.52 : isSuv ? 0.78 : 0.64;
    const cabinH = isSuper ? 0.44 : isSuv ? 0.68 : 0.56;
    const cabinLen = isSuper ? 1.95 : isSuv ? 3.15 : 2.2;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(spec.width, lowerH, spec.length), paintMat);
    lower.position.set(0, spec.wheelRadius + lowerH * 0.45, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    chassis.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.84, cabinH, cabinLen), glassMat);
    cabin.position.set(0, spec.wheelRadius + lowerH * 0.9 + cabinH * 0.42, isSuper ? -0.15 : isSuv ? -0.32 : -0.12);
    cabin.castShadow = true;
    chassis.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.8, 0.1, cabinLen * 0.88), trimMat);
    roof.position.set(0, spec.wheelRadius + lowerH * 0.9 + cabinH * 0.88, isSuper ? -0.15 : isSuv ? -0.32 : -0.12);
    chassis.add(roof);

    if (isSuper || type === 'sportscar') {
      // Rear aero wing
      const wing = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.95, 0.08, 0.38), trimMat);
      wing.position.set(0, spec.wheelRadius + lowerH + 0.34, -spec.length * 0.44);
      chassis.add(wing);
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.22), trimMat);
      strutL.position.set(-0.55, spec.wheelRadius + lowerH + 0.16, -spec.length * 0.44);
      const strutR = strutL.clone();
      strutR.position.x = 0.55;
      chassis.add(strutL, strutR);
    }

    const r = spec.wheelRadius;
    const xOff = spec.width * 0.48;
    const zOff = spec.length * 0.32;
    addWheel(-xOff, r, zOff, r, 0.28, true);
    addWheel(xOff, r, zOff, r, 0.28, true);
    addWheel(-xOff, r, -zOff, r, 0.3, false);
    addWheel(xOff, r, -zOff, r, 0.3, false);
    addLights(spec.width * 0.34, spec.wheelRadius + lowerH * 0.52, spec.length * 0.51, -spec.length * 0.51, 0.22);
    addNitro(isSuper ? 0.42 : 0.35, spec.wheelRadius + 0.18, -spec.length * 0.52);
  }

  return {
    root,
    chassis,
    wheels,
    frontPivots,
    headlights,
    taillights,
    nitroFlames,
    shadow,
    paintMaterials: [paintMat],
  };
}

export function createSimpleNpcMesh(role: 'tourist' | 'shopkeeper' | 'police' | 'racer' | 'mentor'): THREE.Group {
  const g = new THREE.Group();
  const shirtMap: Record<typeof role, string> = {
    tourist: '#38bdf8',
    shopkeeper: '#eab308',
    police: '#b89f6b', // Khaki Tamil Nadu police uniform
    racer: '#e11d48',
    mentor: '#10b981',
  };
  const skinMat = new THREE.MeshStandardMaterial({ color: role === 'tourist' ? '#e6be98' : '#b97f57', roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtMap[role], roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: role === 'police' ? '#6c5a37' : '#1f2937', roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.55 });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.8, 0.22), pantsMat);
  legs.position.y = 0.4;
  legs.castShadow = true;
  g.add(legs);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.26), shirtMat);
  torso.position.y = 1.09;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.35), hairMat);
  hair.position.y = 1.72;
  g.add(hair);

  if (role === 'police') {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.18, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: '#7a6539', roughness: 0.6 })
    );
    cap.position.y = 1.81;
    g.add(cap);
  } else if (role === 'mentor' || role === 'racer') {
    // Floating golden quest chevron diamond above key NPCs
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      new THREE.MeshStandardMaterial({
        color: role === 'mentor' ? '#f2a93b' : '#f43f5e',
        emissive: role === 'mentor' ? '#f2a93b' : '#f43f5e',
        emissiveIntensity: 0.65,
      })
    );
    gem.position.y = 2.38;
    gem.userData.isBobbingIcon = true;
    g.add(gem);
  }

  return g;
}

export function createPalmTreeMesh(scale = 1): { group: THREE.Group; crown: THREE.Group } {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7c5c3e', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2f6f3b', roughness: 0.68, side: THREE.DoubleSide });

  const h = 8.5 * scale;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45 * scale, h * 0.4, 0.2 * scale),
    new THREE.Vector3(0.9 * scale, h * 0.78, -0.1 * scale),
    new THREE.Vector3(0.65 * scale, h, 0.05 * scale),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 8, 0.28 * scale, 7, false);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  group.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(0.65 * scale, h, 0.05 * scale);
  group.add(crown);

  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 0.09 * scale, 4.1 * scale), leafMat);
    frond.position.set(Math.sin(angle) * 1.9 * scale, -0.25 * scale, Math.cos(angle) * 1.9 * scale);
    frond.rotation.y = angle;
    frond.rotation.x = 0.42;
    frond.castShadow = true;
    crown.add(frond);
  }

  // Coconuts cluster
  const nutMat = new THREE.MeshStandardMaterial({ color: '#5c4028', roughness: 0.85 });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 7, 7), nutMat);
    nut.position.set(Math.cos(a) * 0.35 * scale, -0.35 * scale, Math.sin(a) * 0.35 * scale);
    crown.add(nut);
  }

  return { group, crown };
}

export function createGandhiStatueLandmark(): THREE.Group {
  const g = new THREE.Group();
  const graniteMat = new THREE.MeshStandardMaterial({ color: '#3b424c', roughness: 0.72, metalness: 0.1 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#f2ece1', roughness: 0.5 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#4a3d2d', roughness: 0.35, metalness: 0.82 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 1.4, 8), marbleMat);
  plinth.position.y = 0.7;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // 8 iconic carved monolithic granite pillars surrounding the statue
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.4, 0.65), graniteMat);
    col.position.set(Math.cos(a) * 5.6, 4.1, Math.sin(a) * 5.6);
    col.castShadow = true;
    g.add(col);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.38, 6, 8), graniteMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 6.8;
  g.add(ring);

  // Central bronze statue pedestal & sculpted figure
  const ped = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 2.1), marbleMat);
  ped.position.y = 2.5;
  g.add(ped);
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 3.0, 10), bronzeMat);
  robe.position.y = 5.1;
  robe.castShadow = true;
  g.add(robe);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), bronzeMat);
  head.position.y = 6.9;
  g.add(head);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), bronzeMat);
  staff.position.set(0.7, 5.2, 0.25);
  staff.rotation.z = -0.1;
  g.add(staff);

  return g;
}

export function createAayiMandapam(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f7f3eb', roughness: 0.48 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#e2dacb', roughness: 0.6 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, 14), trimMat);
  base.position.y = 0.7;
  base.receiveShadow = true;
  g.add(base);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(10, 6.2, 10), whiteMat);
  hall.position.y = 4.5;
  hall.castShadow = true;
  g.add(hall);

  // Neoclassical corner columns
  [-5.2, 5.2].forEach((x) => {
    [-5.2, 5.2].forEach((z) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 6.2, 12), whiteMat);
      col.position.set(x, 4.5, z);
      col.castShadow = true;
      g.add(col);
    });
  });

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.2, 12.2), trimMat);
  cornice.position.y = 8.2;
  g.add(cornice);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.8, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), whiteMat);
  dome.position.y = 8.8;
  dome.castShadow = true;
  g.add(dome);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 8), new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.3, metalness: 0.8 }));
  spire.position.y = 13.4;
  g.add(spire);

  return g;
}

export function createLighthouse(): { group: THREE.Group; beam: THREE.Mesh } {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8f5ef', roughness: 0.55 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 4.5, 16), whiteMat);
  base.position.y = 2.25;
  base.castShadow = true;
  g.add(base);

  const mid1 = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 4.0, 9, 16), redMat);
  mid1.position.y = 9;
  mid1.castShadow = true;
  g.add(mid1);

  const mid2 = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.1, 9, 16), whiteMat);
  mid2.position.y = 18;
  mid2.castShadow = true;
  g.add(mid2);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 2.8, 1.4, 16), redMat);
  deck.position.y = 23.2;
  g.add(deck);

  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.7, 2.8, 12),
    new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 1.5 })
  );
  lantern.position.y = 25.3;
  g.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.6, 12), redMat);
  cap.position.y = 28;
  g.add(cap);

  // Rotating coastal light beam
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(6.5, 48, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.rotation.z = Math.PI / 2;
  beam.position.set(24, 25.3, 0);
  g.add(beam);

  return { group: g, beam };
}

export function createManakulaTemple(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f3e5cc', roughness: 0.72 });
  const gopuramMat = new THREE.MeshStandardMaterial({ map: textures.gopuram, roughness: 0.52 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.9 });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(20, 7.5, 16), wallMat);
  hall.position.y = 3.75;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Iconic stepped colorful Dravidian Gopuram tower
  const tiers = [
    { w: 11, d: 8.5, h: 4.5, y: 9.75 },
    { w: 8.8, d: 6.8, h: 4.0, y: 14.0 },
    { w: 6.6, d: 5.2, h: 3.6, y: 17.8 },
    { w: 4.6, d: 3.8, h: 3.0, y: 21.1 },
  ];
  tiers.forEach((t) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), gopuramMat);
    m.position.set(0, t.y, 4.2);
    m.castShadow = true;
    g.add(m);
  });

  // Golden barrel crown & kalasams
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 4.4, 12), gopuramMat);
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0, 23.2, 4.2);
  g.add(barrel);

  for (let i = -2; i <= 2; i++) {
    const kalasam = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.2, 8), goldMat);
    kalasam.position.set(i * 0.85, 25.0, 4.2);
    g.add(kalasam);
  }

  return g;
}

export function createSacredHeartBasilica(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: textures.basilica, roughness: 0.62 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#9b2c2c', roughness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8f5ef', roughness: 0.5 });

  const nave = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 30), mat);
  nave.position.y = 7;
  nave.castShadow = true;
  nave.receiveShadow = true;
  g.add(nave);

  const gable = new THREE.Mesh(new THREE.ConeGeometry(13, 8, 4), redMat);
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(1.1, 1, 1.6);
  gable.position.y = 18;
  g.add(gable);

  // Twin neo-Gothic spires facing north
  [-7.2, 7.2].forEach((x) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.2, 22, 5.2), mat);
    tower.position.set(x, 11, -13);
    tower.castShadow = true;
    g.add(tower);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 13, 8), whiteMat);
    spire.position.set(x, 28.5, -13);
    spire.castShadow = true;
    g.add(spire);
  });

  return g;
}

export function createMatrimandir(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#eab308',
    roughness: 0.14,
    metalness: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#d8cbb8', roughness: 0.72 });
  const grassMat = new THREE.MeshStandardMaterial({ color: '#3b6e3d', roughness: 0.9 });

  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(34, 36, 0.4, 28), grassMat);
  lawn.position.y = 0.2;
  lawn.receiveShadow = true;
  g.add(lawn);

  // 12 white sculptural petals around the golden sphere
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 5.2, 4.2, 8), baseMat);
    petal.position.set(Math.cos(a) * 16.5, 2.1, Math.sin(a) * 16.5);
    petal.rotation.y = a;
    petal.castShadow = true;
    g.add(petal);
  }

  // Iconic golden geodesic sphere
  const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(11.5, 2), goldMat);
  sphere.position.y = 12.2;
  sphere.scale.set(1.12, 0.92, 1.12);
  sphere.castShadow = true;
  g.add(sphere);

  return g;
}
