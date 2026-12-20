import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PondyAudio } from './audio';
import { ALL_MISSIONS, getMissionById } from './missions';
import {
  createAayiMandapam,
  createAnimeHero,
  createGandhiStatueLandmark,
  createLighthouse,
  createManakulaTemple,
  createMatrimandir,
  createPalmTreeMesh,
  createSacredHeartBasilica,
  createSimpleNpcMesh,
  createVehicleMesh,
  type HeroRig,
  type VehicleRig,
} from './models';
import { xpNeededForLevel } from './save';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import type {
  BuildingCollider,
  CameraMode,
  CharacterCustomization,
  DialogMessage,
  GameSettings,
  HudSnapshot,
  InteractPrompt,
  LandmarkDef,
  MinimapEntity,
  MissionDef,
  SaveState,
  ShopItem,
  Vec2,
  VehicleCustomization,
  VehicleType,
} from './types';
import {
  COASTLINE_X,
  getDistrictAt,
  INITIAL_VEHICLES,
  isWaterAt,
  LANDMARKS,
  NPC_SPAWN_POINTS,
  PLAYER_SPAWN,
  ROADS,
  SECRET_RELIC_POSITIONS,
  VEHICLE_SPECS,
  WORLD_HALF_SIZE,
  worldToLatLng,
} from './worldData';

interface VehicleEntity {
  id: string;
  type: VehicleType;
  rig: VehicleRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steer: number;
  health: number;
  isTraffic: boolean;
  trafficAxis?: 'h' | 'v';
  trafficDir?: 1 | -1;
  trafficSpeed?: number;
  roadCoord?: number;
  color?: string;
}

interface NpcEntity {
  id: string;
  name: string;
  nameTa: string;
  role: 'tourist' | 'shopkeeper' | 'police' | 'racer' | 'mentor';
  mesh: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  lineEn: string;
  lineTa: string;
  walker?: boolean;
  walkDir?: 1 | -1;
  walkAxis?: 'h' | 'v';
  walkMin?: number;
  walkMax?: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onSaveChange: (state: SaveState) => void;
  onOpenShop: (landmark: LandmarkDef) => void;
  onPhotoCaptured: (dataUrl: string, landmarkName: string) => void;
}

// Reusable scratch math objects (zero GC in render loop)
const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class PondyverseEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private audio = new PondyAudio();

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private lightningLight: THREE.PointLight;
  private oceanMesh!: THREE.Mesh;
  private oceanBasePos!: Float32Array;
  private lighthouseBeam!: THREE.Mesh;
  private lampBulbs: THREE.MeshStandardMaterial[] = [];
  private palmCrowns: Array<{ obj: THREE.Group; phase: number }> = [];
  private rainPoints!: THREE.Points;
  private missionBeacon!: THREE.Mesh;
  private checkpointRings: THREE.Mesh[] = [];
  private relicMeshes: Array<{ mesh: THREE.Mesh; collected: boolean; x: number; z: number; id: string }> = [];

  private heroRig!: HeroRig;
  private colliders: BuildingCollider[] = [];
  private vehicles: VehicleEntity[] = [];
  private npcs: NpcEntity[] = [];

  private state: SaveState;
  private started = false;
  private paused = false;
  private cameraMode: CameraMode = 'third';

  // Player kinematic state
  private playerX = PLAYER_SPAWN.x;
  private playerY = 0;
  private playerVy = 0;
  private playerZ = PLAYER_SPAWN.z;
  private playerYaw = PLAYER_SPAWN.yaw;
  private stamina = 100;
  private activeVehicle: VehicleEntity | null = null;
  private nitro = 100;
  private headlightsOn = false;
  private isDrifting = false;
  private stepTimer = 0;

  // Camera orbit state
  private camYaw = PLAYER_SPAWN.yaw;
  private camPitch = 0.24;
  private isDraggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys = new Set<string>();
  private virtualInput = { moveX: 0, moveY: 0, sprint: false, jump: false, brake: false };

  // Mission runtime
  private missionStage: 'idle' | 'goto-start' | 'active' | 'race' = 'active';
  private checkpointIndex = 0;
  private missionTimerSec: number | null = null;

  // UI/HUD throttling & dialogs
  private dialog: DialogMessage | null = null;
  private dialogExpiresAt = 0;
  private dialogSeq = 1;
  private lastHudEmit = 0;
  private lastSaveEmit = 0;
  private frameId = 0;
  private lastFrameTime = performance.now();
  private elapsed = 0;
  private fps = 60;
  private thunderCooldown = 4;
  private disposed = false;

  constructor(container: HTMLElement, initialSave: SaveState, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.state = structuredClone(initialSave);
    this.playerX = initialSave.playerX;
    this.playerZ = initialSave.playerZ;
    this.playerYaw = initialSave.playerYaw;
    this.camYaw = initialSave.playerYaw;

    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Needed for in-game camera photography
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.applyGraphicsQuality(this.state.settings.graphics);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7fb5d9');
    this.scene.fog = new THREE.FogExp2('#a7cbe2', 0.0021);

    this.camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.25,
      1400
    );

    // Zero-dependency studio/sky reflection map for PBR metals & car clearcoats
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Balanced 3-point warm/cool outdoor coastal lighting rig
    this.hemiLight = new THREE.HemisphereLight('#b6d9f5', '#8c7458', 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff2d4', 2.0);
    this.sunLight.position.set(160, 140, 80);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 120;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#7cc0f0', 0.55);
    this.rimLight.position.set(-140, 60, -100);
    this.scene.add(this.rimLight);

    this.lightningLight = new THREE.PointLight('#dceeff', 0, 900);
    this.lightningLight.position.set(0, 180, 0);
    this.scene.add(this.lightningLight);

    this.textures = createProceduralTextures(this.renderer);
    this.audio.setVolumes(
      this.state.settings.masterVolume,
      this.state.settings.musicVolume,
      this.state.settings.sfxVolume
    );

    this.buildWorld();
    this.buildOcean();
    this.buildRain();
    this.buildMissionMarkers();
    this.buildRelics();
    this.rebuildHero();
    this.spawnVehiclesAndTraffic();
    this.spawnNpcs();
    this.setupActiveMissionRuntime(false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.updateLightingAndWeather(0);
    this.emitHud();
    this.loop();
  }

  public startGame(): void {
    this.started = true;
    this.paused = false;
    this.audio.unlock();
    this.showDialog({
      speaker: 'Meera (Guide)',
      speakerTa: 'மீரா',
      textEn: 'Welcome to Pondicherry! Walk with WASD, press F to drive a bike or car, E to talk or take photos, and Tab for 100 missions.',
      textTa: 'புதுச்சேரிக்கு நல்வரவு! WASD நடக்க, F வாகனம் ஓட்ட, E பேச / படம் எடுக்க, Tab 100 பணிகளுக்கு.',
      durationMs: 7500,
      tone: 'mission',
    });
    this.emitHud();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) this.keys.clear();
  }

  public setVirtualInput(input: Partial<typeof this.virtualInput>): void {
    this.virtualInput = { ...this.virtualInput, ...input };
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.state.settings = { ...this.state.settings, ...partial };
    if (partial.graphics) this.applyGraphicsQuality(partial.graphics);
    this.audio.setVolumes(
      this.state.settings.masterVolume,
      this.state.settings.musicVolume,
      this.state.settings.sfxVolume
    );
    this.callbacks.onSaveChange(structuredClone(this.state));
  }

  public updateCharacter(custom: CharacterCustomization): void {
    this.state.character = { ...custom };
    this.rebuildHero();
    this.callbacks.onSaveChange(structuredClone(this.state));
  }

  public updateVehicleCustom(custom: VehicleCustomization): void {
    this.state.vehicleCustom = { ...custom };
    // Apply live paint to currently driven or nearest owned vehicle
    const target = this.activeVehicle;
    if (target) {
      target.rig.paintMaterials.forEach((m) => m.color.set(custom.primaryColor));
    }
    this.callbacks.onSaveChange(structuredClone(this.state));
  }

  public spawnSelectedVehicle(type: VehicleType): void {
    if (!this.state.ownedVehicles.includes(type)) {
      const price = VEHICLE_SPECS[type].price;
      if (this.state.money < price) {
        this.showDialog({
          speaker: 'Pondy Garage',
          textEn: `Need ₹${price.toLocaleString()} to unlock ${VEHICLE_SPECS[type].name}. Complete missions to earn more!`,
          durationMs: 4200,
          tone: 'warning',
        });
        return;
      }
      this.state.money -= price;
      this.state.ownedVehicles.push(type);
      this.audio.playSuccess();
    }

    const spec = VEHICLE_SPECS[type];
    const spawnX = spec.isWater ? 236 : this.playerX + Math.sin(this.playerYaw) * 5;
    const spawnZ = spec.isWater ? Math.max(-180, Math.min(220, this.playerZ)) : this.playerZ + Math.cos(this.playerYaw) * 5;

    const rig = createVehicleMesh(
      type,
      this.state.vehicleCustom.primaryColor,
      spec.secondaryColor,
      this.state.vehicleCustom.wheelStyle,
      this.textures
    );
    rig.root.position.set(spawnX, spec.isWater ? -0.3 : 0, spawnZ);
    rig.root.rotation.y = this.playerYaw;
    this.scene.add(rig.root);

    const veh: VehicleEntity = {
      id: `spawn_${Date.now()}`,
      type,
      rig,
      x: spawnX,
      y: spec.isWater ? -0.3 : 0,
      z: spawnZ,
      yaw: this.playerYaw,
      speed: 0,
      steer: 0,
      health: 100,
      isTraffic: false,
    };
    this.vehicles.push(veh);

    if (this.activeVehicle) {
      this.activeVehicle.rig.root.visible = true;
    }
    this.activeVehicle = veh;
    this.playerX = spawnX;
    this.playerZ = spawnZ;
    this.heroRig.root.visible = false;
    this.state.vehicleCustom.selectedType = type;

    this.showDialog({
      speaker: 'Pondy Garage',
      textEn: `Delivered ${spec.name}! Press F to exit, Space to drift, Shift for Nitro boost.`,
      durationMs: 4000,
      tone: 'info',
    });
    this.callbacks.onSaveChange(structuredClone(this.state));
  }

  public fastTravel(x: number, z: number, label: string): void {
    if (this.activeVehicle) {
      if (VEHICLE_SPECS[this.activeVehicle.type].isWater && !isWaterAt(x, z)) {
        this.activeVehicle = null;
        this.heroRig.root.visible = true;
      } else {
        this.activeVehicle.x = x;
        this.activeVehicle.z = z;
        this.activeVehicle.speed = 0;
        this.activeVehicle.rig.root.position.set(x, 0, z);
      }
    }
    this.playerX = x;
    this.playerZ = z;
    this.playerY = 0;
    this.heroRig.root.position.set(x, 0, z);
    this.showDialog({
      speaker: 'GPS Navigation',
      textEn: `Arrived at ${label}.`,
      durationMs: 2800,
      tone: 'info',
    });
    this.emitHud();
  }

  public setCustomWaypoint(pt: Vec2 | null): void {
    this.state.customWaypoint = pt;
    this.callbacks.onSaveChange(structuredClone(this.state));
  }

  public selectMission(missionId: number, teleportToStart = false): void {
    const m = getMissionById(missionId);
    if (!m) return;
    this.state.currentMissionId = missionId;
    this.setupActiveMissionRuntime(true);
    if (teleportToStart) {
      this.fastTravel(m.startX, m.startZ, m.title);
    }
    this.callbacks.onSaveChange(structuredClone(this.state));
    this.emitHud();
  }

  public buyShopItem(item: ShopItem): boolean {
    if (this.state.money < item.price) {
      this.showDialog({
        speaker: 'Shopkeeper',
        textEn: `You need ₹${item.price} for ${item.name}. Complete a mission for extra cash!`,
        durationMs: 3200,
        tone: 'warning',
      });
      return false;
    }
    this.state.money -= item.price;
    this.state.health = Math.min(this.state.maxHealth, this.state.health + item.heal);
    if (this.activeVehicle && item.id === 'repair_kit') {
      this.activeVehicle.health = 100;
    }
    this.addXp(item.xpBoost);

    const existing = this.state.inventory.find((i) => i.id === item.id);
    if (existing) existing.qty += 1;
    else {
      this.state.inventory.push({
        id: item.id,
        name: item.name,
        nameTa: item.nameTa,
        category: item.category,
        qty: 1,
        heal: item.heal,
      });
    }
    this.audio.playSuccess();
    this.showDialog({
      speaker: 'Purchase Complete',
      speakerTa: item.nameTa,
      textEn: `Enjoy your ${item.name}! (+${item.heal} HP, +${item.xpBoost} XP)`,
      textTa: `${item.nameTa} சுவையாக உள்ளது!`,
      durationMs: 3600,
      tone: 'shop',
    });
    this.callbacks.onSaveChange(structuredClone(this.state));
    return true;
  }

  public useInventoryItem(itemId: string): void {
    const idx = this.state.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) return;
    const item = this.state.inventory[idx];
    if (item.heal) {
      this.state.health = Math.min(this.state.maxHealth, this.state.health + item.heal);
    }
    item.qty -= 1;
    if (item.qty <= 0) this.state.inventory.splice(idx, 1);
    this.audio.playSuccess();
    this.showDialog({
      speaker: 'Inventory',
      textEn: `Used ${item.name}${item.heal ? ` (+${item.heal} HP)` : ''}.`,
      durationMs: 2500,
      tone: 'info',
    });
    this.callbacks.onSaveChange(structuredClone(this.state));
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.emitHud();
  }

  public toggleHeadlights(): void {
    this.headlightsOn = !this.headlightsOn;
    this.emitHud();
  }

  public triggerHorn(): void {
    this.audio.playHorn(this.activeVehicle?.type ?? null);
  }

  public triggerInteract(): void {
    if (!this.started || this.paused) return;
    const prompt = this.findNearestInteractable();
    if (!prompt) {
      // Allow taking a free postcard photograph anywhere!
      this.capturePhoto();
      return;
    }

    if (prompt.kind === 'vehicle') {
      this.toggleVehicle();
    } else if (prompt.kind === 'npc') {
      const npc = this.npcs.find((n) => n.id === prompt.id);
      if (npc) {
        this.showDialog({
          speaker: npc.name,
          speakerTa: npc.nameTa,
          textEn: npc.lineEn,
          textTa: npc.lineTa,
          durationMs: 6000,
          tone: 'info',
        });
        this.audio.speak(
          this.state.settings.language === 'ta' ? npc.lineTa : npc.lineEn,
          this.state.settings.language === 'ta' ? 'ta' : 'en',
          this.state.settings.voiceActing
        );
      }
    } else if (prompt.kind === 'shop') {
      const lm = LANDMARKS.find((l) => l.id === prompt.id);
      if (lm) this.callbacks.onOpenShop(lm);
    } else if (prompt.kind === 'landmark') {
      const lm = LANDMARKS.find((l) => l.id === prompt.id);
      if (lm) {
        if (!this.state.discoveredLandmarks.includes(lm.id)) {
          this.state.discoveredLandmarks.push(lm.id);
          this.addXp(100);
          this.state.money += 150;
          this.audio.playSuccess();
        }
        this.showDialog({
          speaker: lm.name,
          speakerTa: lm.nameTa,
          textEn: lm.description,
          textTa: lm.descriptionTa,
          durationMs: 5500,
          tone: 'info',
        });
        if (lm.enterable) {
          this.state.health = this.state.maxHealth;
        }
      }
    } else if (prompt.kind === 'relic') {
      const relic = this.relicMeshes.find((r) => r.id === prompt.id && !r.collected);
      if (relic) {
        relic.collected = true;
        relic.mesh.visible = false;
        this.state.money += 500;
        this.addXp(250);
        this.audio.playSuccess();
        this.showDialog({
          speaker: 'Secret Relic Found!',
          speakerTa: 'ரகசிய சின்னம் கிடைத்தது!',
          textEn: 'You discovered a hidden Pondicherry Heritage Compass! (+₹500, +250 XP)',
          textTa: 'ரகசிய திசைகாட்டியைக் கண்டறிந்தீர்கள்!',
          durationMs: 5500,
          tone: 'reward',
        });
        this.callbacks.onSaveChange(structuredClone(this.state));
      }
    }
  }

  public toggleVehicle(): void {
    if (!this.started) return;
    if (this.activeVehicle) {
      // Exit vehicle cleanly to the left side
      const exitX = this.activeVehicle.x - Math.cos(this.activeVehicle.yaw) * 2.5;
      const exitZ = this.activeVehicle.z + Math.sin(this.activeVehicle.yaw) * 2.5;
      this.playerX = isWaterAt(exitX, exitZ) ? COASTLINE_X - 8 : exitX;
      this.playerZ = exitZ;
      this.playerY = 0;
      this.activeVehicle = null;
      this.heroRig.root.visible = true;
      this.heroRig.root.position.set(this.playerX, 0, this.playerZ);
      this.emitHud();
      return;
    }

    // Find closest vehicle within 6.5m (boats allow slightly longer pier reach)
    let best: VehicleEntity | null = null;
    let bestDist = 8;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      const maxRange = v.type === 'boat' ? 14 : 6.8;
      if (d < maxRange && d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    if (best) {
      this.activeVehicle = best;
      best.isTraffic = false;
      this.heroRig.root.visible = false;
      this.audio.unlock();
      this.showDialog({
        speaker: VEHICLE_SPECS[best.type].name,
        speakerTa: VEHICLE_SPECS[best.type].nameTa,
        textEn: best.type === 'boat'
          ? 'Speedboat launched! Steer across the Bay of Bengal with WASD, Shift for Turbo, F to disembark.'
          : 'Driving! W/S accelerate, A/D steer, Space drift, Shift Nitro, H headlights, X horn, C camera, F exit.',
        durationMs: 4200,
        tone: 'info',
      });
      this.emitHud();
    }
  }

  public capturePhoto(): void {
    this.audio.playShutter();
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/jpeg', 0.88);
    const district = getDistrictAt(this.playerX, this.playerZ).en;
    this.state.photosTaken += 1;
    this.addXp(50);
    this.callbacks.onPhotoCaptured(dataUrl, district);
    this.callbacks.onSaveChange(structuredClone(this.state));

    // If current mission is a photo mission near target, complete it!
    const m = this.getActiveMission();
    if (m && m.category === 'photo') {
      const d = Math.hypot(m.targetX - this.playerX, m.targetZ - this.playerZ);
      if (d < 45) this.completeActiveMission();
    }
  }

  public getSaveSnapshot(): SaveState {
    this.state.playerX = this.playerX;
    this.state.playerZ = this.playerZ;
    this.state.playerYaw = this.playerYaw;
    return structuredClone(this.state);
  }

  public loadFromSave(save: SaveState): void {
    this.state = structuredClone(save);
    this.activeVehicle = null;
    this.playerX = save.playerX;
    this.playerZ = save.playerZ;
    this.playerYaw = save.playerYaw;
    this.camYaw = save.playerYaw;
    this.rebuildHero();
    this.applyGraphicsQuality(save.settings.graphics);
    this.setupActiveMissionRuntime(false);
    this.emitHud();
  }

  private applyGraphicsQuality(q: GameSettings['graphics']): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    if (q === 'low') {
      this.renderer.setPixelRatio(0.85);
      this.renderer.shadowMap.enabled = false;
    } else if (q === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
      this.renderer.shadowMap.enabled = true;
    } else if (q === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
      this.renderer.shadowMap.enabled = true;
    }
  }

  private buildWorld(): void {
    // 1. Vast continuous coastal plain extending beyond playable zone (natural horizon fade)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, roughness: 0.96, color: '#8ca67c' })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(-220, -0.15, 0);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. City concrete/sand ground under White Town & MG Road
    const urbanGround = new THREE.Mesh(
      new THREE.PlaneGeometry(490, 560),
      new THREE.MeshStandardMaterial({ color: '#c4baaa', roughness: 0.94 })
    );
    urbanGround.rotation.x = -Math.PI / 2;
    urbanGround.position.set(-60, -0.08, -10);
    urbanGround.receiveShadow = true;
    this.scene.add(urbanGround);

    // 3. Auroville red-earth sanctuary circle (north-west)
    const auroGround = new THREE.Mesh(
      new THREE.CircleGeometry(105, 32),
      new THREE.MeshStandardMaterial({ map: this.textures.redEarth, roughness: 0.95 })
    );
    auroGround.rotation.x = -Math.PI / 2;
    auroGround.position.set(-206, -0.02, -255);
    auroGround.receiveShadow = true;
    this.scene.add(auroGround);

    // 4. Bharathi Park lush lawn square
    const parkLawn = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 72),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, roughness: 0.92 })
    );
    parkLawn.rotation.x = -Math.PI / 2;
    parkLawn.position.set(102, 0.02, 6);
    parkLawn.receiveShadow = true;
    this.scene.add(parkLawn);

    // 5. Promenade Beach Cobblestone Boardwalk & Rock Beach Seawall
    const promenade = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.35, 540),
      new THREE.MeshStandardMaterial({ map: this.textures.promenade, roughness: 0.88 })
    );
    promenade.position.set(186, 0.06, -50);
    promenade.receiveShadow = true;
    this.scene.add(promenade);

    // Basalt boulders along Rock Beach shoreline (instanced!)
    const rockGeo = new THREE.DodecahedronGeometry(2.2, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#3b3e45', roughness: 0.88, metalness: 0.06 });
    const rockCount = 135;
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rockCount; i++) {
      const z = -290 + i * 4.2 + (Math.random() - 0.5) * 2.5;
      const x = 199 + Math.sin(z * 0.008) * 10 + (Math.random() - 0.5) * 6;
      dummy.position.set(x, -0.2 + Math.random() * 0.8, z);
      dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      dummy.scale.set(0.8 + Math.random() * 1.1, 0.5 + Math.random() * 0.7, 0.8 + Math.random() * 1.1);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.computeBoundingSphere();
    this.scene.add(rocks);

    // 6. Paradise Beach golden sandbar (SE) & wooden Chunnambar jetty
    const sandbar = new THREE.Mesh(
      new THREE.CylinderGeometry(54, 62, 1.4, 28),
      new THREE.MeshStandardMaterial({ map: this.textures.sand, roughness: 0.96 })
    );
    sandbar.scale.set(0.95, 1, 1.65);
    sandbar.position.set(206, -0.45, 258);
    sandbar.receiveShadow = true;
    this.scene.add(sandbar);

    const jetty = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.4, 5.2),
      new THREE.MeshStandardMaterial({ color: '#785636', roughness: 0.88 })
    );
    jetty.position.set(218, 0.35, 206);
    jetty.castShadow = true;
    this.scene.add(jetty);

    // 7. Build Real Pondicherry Road Network
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphalt,
      roughness: 0.86,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const dashMat = new THREE.MeshBasicMaterial({ color: '#f3e7b8' });
    const medianMat = new THREE.MeshStandardMaterial({ color: '#d8d0c2', roughness: 0.9 });

    for (const r of ROADS) {
      const len = r.orientation === 'v' ? Math.abs(r.z2 - r.z1) : Math.abs(r.x2 - r.x1);
      const cx = (r.x1 + r.x2) / 2;
      const cz = (r.z1 + r.z2) / 2;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(r.orientation === 'v' ? r.width : len, r.orientation === 'v' ? len : r.width),
        roadMat
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(cx, 0.03, cz);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Lane dashes
      const dashCount = Math.floor(len / 14);
      for (let i = 0; i < dashCount; i++) {
        const off = -len / 2 + 7 + i * 14;
        const dash = new THREE.Mesh(
          new THREE.PlaneGeometry(r.orientation === 'v' ? 0.32 : 5.5, r.orientation === 'v' ? 5.5 : 0.32),
          dashMat
        );
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(
          r.orientation === 'v' ? cx : cx + off,
          0.055,
          r.orientation === 'v' ? cz + off : cz
        );
        this.scene.add(dash);
      }

      if (r.hasMedian) {
        const med = new THREE.Mesh(
          new THREE.BoxGeometry(r.orientation === 'v' ? 0.8 : len * 0.92, 0.25, r.orientation === 'v' ? len * 0.92 : 0.8),
          medianMat
        );
        med.position.set(cx, 0.14, cz);
        this.scene.add(med);
      }
    }

    // 8. Build Heritage Streetlamps along Goubert Ave & White Town
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.4, metalness: 0.7 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffcf56', emissiveIntensity: 0.25 });
    this.lampBulbs.push(bulbMat);

    for (let z = -220; z <= 180; z += 36) {
      const lamp = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 6.2, 7), poleMat);
      post.position.y = 3.1;
      lamp.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.14), poleMat);
      arm.position.set(-0.6, 6.1, 0);
      lamp.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), bulbMat);
      bulb.position.set(-1.1, 5.9, 0);
      lamp.add(bulb);
      lamp.position.set(177.5, 0.15, z);
      this.scene.add(lamp);
    }

    // 9. Iconic Pondicherry 3D Landmarks
    const gandhi = createGandhiStatueLandmark();
    gandhi.position.set(184, 0.2, -48);
    this.scene.add(gandhi);
    this.addCollider('gandhi', 184, -48, 12, 12, 8, 'landmark', 'Gandhi Statue');

    const aayi = createAayiMandapam();
    aayi.position.set(102, 0.05, 6);
    this.scene.add(aayi);

    const lh = createLighthouse();
    lh.group.position.set(148, 0, 86);
    this.lighthouseBeam = lh.beam;
    this.scene.add(lh.group);
    this.addCollider('lighthouse', 148, 86, 10, 10, 28, 'landmark', 'Lighthouse');

    const temple = createManakulaTemple(this.textures);
    temple.position.set(42, 0, -138);
    this.scene.add(temple);
    this.addCollider('temple', 42, -138, 22, 18, 24, 'landmark', 'Manakula Vinayagar Temple');

    const basilica = createSacredHeartBasilica(this.textures);
    basilica.position.set(-48, 0, 162);
    this.scene.add(basilica);
    this.addCollider('basilica', -48, 162, 22, 32, 30, 'landmark', 'Sacred Heart Basilica');

    const matri = createMatrimandir();
    matri.position.set(-206, 0, -258);
    this.scene.add(matri);
    this.addCollider('matrimandir', -206, -258, 26, 26, 22, 'landmark', 'Matrimandir');

    // Pondicherry Bus Stand Covered Bays
    const busRoof = new THREE.Mesh(
      new THREE.BoxGeometry(36, 1.2, 48),
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.55 })
    );
    busRoof.position.set(-228, 7.2, 102);
    busRoof.castShadow = true;
    this.scene.add(busRoof);
    const busSign = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 6.8),
      new THREE.MeshBasicMaterial({ map: this.textures.signBusStand, side: THREE.DoubleSide })
    );
    busSign.position.set(-209.5, 6.6, 102);
    busSign.rotation.y = Math.PI / 2;
    this.scene.add(busSign);

    // Puducherry Railway Station Colonial Building + Express Train
    const railHall = new THREE.Mesh(
      new THREE.BoxGeometry(42, 11, 16),
      new THREE.MeshStandardMaterial({ map: this.textures.frenchCream, roughness: 0.7 })
    );
    railHall.position.set(42, 5.5, 228);
    railHall.castShadow = true;
    this.scene.add(railHall);
    this.addCollider('rail', 42, 228, 42, 16, 11, 'landmark', 'Railway Station');
    const railSign = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 6),
      new THREE.MeshBasicMaterial({ map: this.textures.signRailway, side: THREE.DoubleSide })
    );
    railSign.position.set(42, 9.5, 219.5);
    this.scene.add(railSign);

    // Parked blue ICF Express coaches behind station
    const trainMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45, metalness: 0.35 });
    for (let i = 0; i < 4; i++) {
      const coach = new THREE.Mesh(new THREE.BoxGeometry(14, 3.6, 3.2), trainMat);
      coach.position.set(16 + i * 16, 2.2, 248);
      coach.castShadow = true;
      this.scene.add(coach);
    }

    // 10. White Town French Colonial Buildings (with real street setbacks)
    const frenchMats = [
      new THREE.MeshStandardMaterial({ map: this.textures.frenchYellow, roughness: 0.76 }),
      new THREE.MeshStandardMaterial({ map: this.textures.frenchCoral, roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ map: this.textures.frenchCream, roughness: 0.74 }),
      new THREE.MeshStandardMaterial({ map: this.textures.frenchPink, roughness: 0.78 }),
    ];
    const roofTileMat = new THREE.MeshStandardMaterial({ color: '#8f4733', roughness: 0.85 });

    const whiteTownBlocks: Array<[number, number, number, number, number]> = [
      // [cx, cz, w, d, h]
      [150, -142, 18, 22, 10],
      [150, -68, 18, 24, 9.5],
      [150, -6, 18, 22, 8.5],
      [150, 152, 18, 24, 9.5],
      [104, -142, 24, 22, 11],
      [104, -68, 24, 24, 9], // Coromandel Heritage Café!
      [104, 82, 24, 26, 10.5],
      [104, 156, 24, 22, 9],
      [44, -68, 22, 24, 10],
      [44, 6, 22, 26, 9.5],
      [44, 84, 22, 26, 10.5],
    ];

    whiteTownBlocks.forEach(([x, z, w, d, h], i) => {
      const mat = frenchMats[i % frenchMats.length];
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      b.position.set(x, h / 2, z);
      b.castShadow = true;
      b.receiveShadow = true;
      this.scene.add(b);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.9, d + 1.2), roofTileMat);
      roof.position.set(x, h + 0.45, z);
      this.scene.add(roof);

      this.addCollider(`wt_${i}`, x, z, w, d, h, 'building');
    });

    // Coromandel Café Tamil/English Signboard
    const cafeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 4.2),
      new THREE.MeshBasicMaterial({ map: this.textures.signCoromandel, side: THREE.DoubleSide })
    );
    cafeSign.position.set(116.4, 5.2, -68);
    cafeSign.rotation.y = Math.PI / 2;
    this.scene.add(cafeSign);

    // 11. Mission Street & MG Road Tamil Town Commercial Buildings
    const tamilMat = new THREE.MeshStandardMaterial({ map: this.textures.tamilStore, roughness: 0.72 });
    const cityBlocks: Array<[number, number, number, number, number]> = [
      [-56, -142, 26, 24, 12],
      [-56, -68, 26, 26, 13.5], // Mission St Bazaar
      [-56, 6, 26, 28, 14.5],
      [-56, 86, 26, 26, 12.5],
      [-126, -140, 28, 24, 15],
      [-126, -68, 28, 24, 12],
      [-126, 6, 28, 28, 16],
      [-126, 86, 28, 26, 13],
      [-126, 156, 28, 22, 11],
      [-224, -140, 30, 28, 11],
      [-224, -68, 30, 28, 10],
      [-224, 6, 30, 26, 12],
    ];

    cityBlocks.forEach(([x, z, w, d, h], i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), i % 3 === 0 ? frenchMats[i % 4] : tamilMat);
      m.position.set(x, h / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
      this.addCollider(`city_${i}`, x, z, w, d, h, 'building');
    });

    const missionSign = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 4.2),
      new THREE.MeshBasicMaterial({ map: this.textures.signMission, side: THREE.DoubleSide })
    );
    missionSign.position.set(-42.5, 6.2, -68);
    missionSign.rotation.y = Math.PI / 2;
    this.scene.add(missionSign);

    // 12. Wind-animated Palm Trees lining Rock Beach, Bharathi Park, Auroville & Paradise Beach
    const palmCoords: Array<[number, number, number]> = [];
    for (let z = -220; z <= 170; z += 28) palmCoords.push([194, z, 0.9 + Math.random() * 0.35]);
    for (let z = -220; z <= 220; z += 40) palmCoords.push([28, z, 0.85 + Math.random() * 0.3]);
    // Bharathi Park
    palmCoords.push([84, -18, 1.1], [120, -18, 1.0], [84, 30, 1.05], [120, 30, 1.15]);
    // Auroville sanctuary
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      palmCoords.push([-206 + Math.cos(a) * 56, -258 + Math.sin(a) * 56, 0.95 + Math.random() * 0.4]);
    }
    // Paradise Beach sandbar
    for (let i = 0; i < 12; i++) {
      palmCoords.push([190 + (i % 3) * 18, 224 + Math.floor(i / 3) * 18, 0.9 + Math.random() * 0.4]);
    }

    palmCoords.forEach(([x, z, sc], idx) => {
      const palm = createPalmTreeMesh(sc);
      palm.group.position.set(x, 0, z);
      palm.group.rotation.y = (idx * 1.7) % (Math.PI * 2);
      this.scene.add(palm.group);
      this.palmCrowns.push({ obj: palm.crown, phase: idx * 0.8 });
    });

    // Subtle traffic signal poles at key intersections
    const signalPts: Array<[number, number]> = [
      [18, -36],
      [18, 48],
      [-86, -36],
      [-86, 48],
      [-86, 126],
      [-176, 48],
    ];
    signalPts.forEach(([sx, sz]) => {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.2, 6), poleMat);
      post.position.y = 2.6;
      g.add(post);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.45), new THREE.MeshStandardMaterial({ color: '#111827' }));
      box.position.y = 4.9;
      g.add(box);
      const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
      rDot.position.set(0, 5.25, 0.24);
      const gDot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
      gDot.position.set(0, 4.55, 0.24);
      g.add(rDot, gDot);
      g.position.set(sx + 8, 0, sz + 8);
      this.scene.add(g);
    });
  }

  private addCollider(
    id: string,
    cx: number,
    cz: number,
    w: number,
    d: number,
    height: number,
    kind: BuildingCollider['kind'],
    label?: string
  ): void {
    this.colliders.push({
      id,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      height,
      kind,
      label,
    });
  }

  private buildOcean(): void {
    // Expansive Bay of Bengal water surface stretching to the eastern horizon
    const geo = new THREE.PlaneGeometry(1100, 1400, 42, 42);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#0e6f8f',
      roughness: 0.14,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.92,
    });
    this.oceanMesh = new THREE.Mesh(geo, mat);
    this.oceanMesh.position.set(COASTLINE_X + 545, -0.55, 0);
    this.oceanBasePos = new Float32Array(geo.attributes.position.array);
    this.scene.add(this.oceanMesh);

    // Subtle shoreline foam ribbon along Rock Beach
    const foam = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 560),
      new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.36 })
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(206, -0.25, -40);
    this.scene.add(foam);
  }

  private buildRain(): void {
    const count = 1200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 140;
      positions[i * 3 + 1] = Math.random() * 65;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#cfe8ff',
      size: 0.35,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  private buildMissionMarkers(): void {
    // Tall translucent golden sky beacon pointing to active mission objective
    const beaconGeo = new THREE.CylinderGeometry(1.1, 2.2, 65, 16, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: '#f2a93b',
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.missionBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    this.missionBeacon.position.y = 32.5;
    this.scene.add(this.missionBeacon);

    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.5, 0.38, 10, 28),
        new THREE.MeshBasicMaterial({ color: '#f2a93b', transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.visible = false;
      this.scene.add(ring);
      this.checkpointRings.push(ring);
    }
  }

  private buildRelics(): void {
    SECRET_RELIC_POSITIONS.forEach((pt, idx) => {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshPhysicalMaterial({
          color: '#facc15',
          emissive: '#f59e0b',
          emissiveIntensity: 0.75,
          metalness: 0.9,
          roughness: 0.15,
        })
      );
      mesh.position.set(pt.x, 1.8, pt.z);
      this.scene.add(mesh);
      this.relicMeshes.push({ mesh, collected: false, x: pt.x, z: pt.z, id: `relic_${idx}` });
    });
  }

  private rebuildHero(): void {
    if (this.heroRig) {
      this.scene.remove(this.heroRig.root);
    }
    this.heroRig = createAnimeHero(this.state.character, this.textures);
    this.heroRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.heroRig.root.rotation.y = this.playerYaw;
    this.heroRig.root.visible = !this.activeVehicle;
    this.scene.add(this.heroRig.root);
  }

  private spawnVehiclesAndTraffic(): void {
    // Parked / hero vehicles across Pondicherry
    for (const spawn of INITIAL_VEHICLES) {
      const spec = VEHICLE_SPECS[spawn.type];
      const rig = createVehicleMesh(spawn.type, spawn.color, spec.secondaryColor, 'sport', this.textures);
      const y = spec.isWater ? -0.3 : 0;
      rig.root.position.set(spawn.x, y, spawn.z);
      rig.root.rotation.y = spawn.yaw;
      this.scene.add(rig.root);
      this.vehicles.push({
        id: spawn.id,
        type: spawn.type,
        rig,
        x: spawn.x,
        y,
        z: spawn.z,
        yaw: spawn.yaw,
        speed: 0,
        steer: 0,
        health: 100,
        isTraffic: false,
        color: spawn.color,
      });
    }

    // Living city AI traffic on major Pondicherry roads
    const trafficDefs: Array<{ type: VehicleType; axis: 'h' | 'v'; coord: number; pos: number; dir: 1 | -1; color: string; speed: number }> = [
      { type: 'auto', axis: 'v', coord: 168, pos: -120, dir: 1, color: '#eab308', speed: 8.5 },
      { type: 'indiancar', axis: 'v', coord: 168, pos: 60, dir: -1, color: '#e11d48', speed: 12 },
      { type: 'scooter', axis: 'v', coord: 132, pos: -80, dir: 1, color: '#38bdf8', speed: 9.5 },
      { type: 'sportscar', axis: 'v', coord: 18, pos: -140, dir: 1, color: '#2563eb', speed: 14 },
      { type: 'auto', axis: 'v', coord: -28, pos: 40, dir: -1, color: '#eab308', speed: 8 },
      { type: 'bus', axis: 'v', coord: -86, pos: -40, dir: 1, color: '#f4c542', speed: 8.2 },
      { type: 'indiancar', axis: 'v', coord: -176, pos: 90, dir: -1, color: '#f8fafc', speed: 11.5 },
      { type: 'truck', axis: 'v', coord: -280, pos: -160, dir: 1, color: '#d97706', speed: 11 },
      { type: 'supercar', axis: 'v', coord: -280, pos: 120, dir: -1, color: '#f97316', speed: 19 },
      { type: 'auto', axis: 'h', coord: -36, pos: 40, dir: -1, color: '#eab308', speed: 7.5 },
      { type: 'indiancar', axis: 'h', coord: 48, pos: -140, dir: 1, color: '#10b981', speed: 11 },
      { type: 'bus', axis: 'h', coord: 126, pos: -120, dir: 1, color: '#f4c542', speed: 8.5 },
      { type: 'motorcycle', axis: 'h', coord: -102, pos: 20, dir: -1, color: '#ef4444', speed: 12.5 },
      { type: 'suv', axis: 'h', coord: -180, pos: -100, dir: 1, color: '#334155', speed: 13 },
    ];

    trafficDefs.forEach((t, i) => {
      const spec = VEHICLE_SPECS[t.type];
      const rig = createVehicleMesh(t.type, t.color, spec.secondaryColor, 'classic', this.textures);
      const laneOff = t.dir === 1 ? -2.8 : 2.8;
      const x = t.axis === 'v' ? t.coord + laneOff : t.pos;
      const z = t.axis === 'v' ? t.pos : t.coord + laneOff;
      const yaw = t.axis === 'v' ? (t.dir === 1 ? 0 : Math.PI) : t.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = yaw;
      this.scene.add(rig.root);
      this.vehicles.push({
        id: `traffic_${i}`,
        type: t.type,
        rig,
        x,
        y: 0,
        z,
        yaw,
        speed: t.speed,
        steer: 0,
        health: 100,
        isTraffic: true,
        trafficAxis: t.axis,
        trafficDir: t.dir,
        trafficSpeed: t.speed,
        roadCoord: t.coord,
        color: t.color,
      });
    });
  }

  private spawnNpcs(): void {
    // Key story & shop NPCs
    NPC_SPAWN_POINTS.forEach((sp, i) => {
      const mesh = createSimpleNpcMesh(sp.role);
      mesh.position.set(sp.x, sp.x > 170 ? 0.18 : 0, sp.z);
      mesh.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(mesh);
      this.npcs.push({
        id: `npc_${i}`,
        name: sp.name,
        nameTa: sp.nameTa,
        role: sp.role,
        mesh,
        x: sp.x,
        z: sp.z,
        yaw: mesh.rotation.y,
        lineEn: sp.lineEn,
        lineTa: sp.lineTa,
      });
    });

    // Strolling pedestrians along Promenade Beach, White Town & MG Road
    const walkers: Array<{ x: number; z: number; axis: 'h' | 'v'; min: number; max: number; role: NpcEntity['role'] }> = [
      { x: 181, z: -20, axis: 'v', min: -160, max: 120, role: 'tourist' },
      { x: 190, z: -90, axis: 'v', min: -170, max: 140, role: 'tourist' },
      { x: 186, z: 45, axis: 'v', min: -130, max: 150, role: 'tourist' },
      { x: 142, z: -40, axis: 'v', min: -130, max: 110, role: 'police' },
      { x: 64, z: -36, axis: 'h', min: 10, max: 140, role: 'shopkeeper' },
      { x: -34, z: 20, axis: 'v', min: -120, max: 140, role: 'tourist' },
      { x: -94, z: -10, axis: 'v', min: -150, max: 150, role: 'racer' },
    ];
    walkers.forEach((w, i) => {
      const mesh = createSimpleNpcMesh(w.role);
      mesh.position.set(w.x, w.x > 170 ? 0.2 : 0, w.z);
      this.scene.add(mesh);
      this.npcs.push({
        id: `walker_${i}`,
        name: w.role === 'police' ? 'Constable Ravi' : 'Pondy Local',
        nameTa: 'புதுச்சேரி நபர்',
        role: w.role,
        mesh,
        x: w.x,
        z: w.z,
        yaw: 0,
        lineEn: 'Enjoying the coastal weather in Pondicherry!',
        lineTa: 'புதுச்சேரியின் கடற்கரை காற்று அருமை!',
        walker: true,
        walkAxis: w.axis,
        walkDir: i % 2 === 0 ? 1 : -1,
        walkMin: w.min,
        walkMax: w.max,
      });
    });
  }

  private getActiveMission(): MissionDef | null {
    return getMissionById(this.state.currentMissionId) ?? ALL_MISSIONS[0] ?? null;
  }

  private setupActiveMissionRuntime(announce: boolean): void {
    const m = this.getActiveMission();
    if (!m) {
      this.missionStage = 'idle';
      this.missionBeacon.visible = false;
      this.checkpointRings.forEach((r) => (r.visible = false));
      return;
    }
    this.checkpointIndex = 0;
    this.missionTimerSec = m.timeLimitSec ?? null;
    this.missionStage = m.checkpoints?.length ? 'race' : 'active';
    this.refreshMissionMarkers();
    if (announce) {
      this.showDialog({
        speaker: `Level ${m.id}: ${m.title}`,
        speakerTa: m.titleTa,
        textEn: m.briefEn,
        textTa: m.briefTa,
        durationMs: 6500,
        tone: 'mission',
      });
    }
  }

  private refreshMissionMarkers(): void {
    const m = this.getActiveMission();
    this.checkpointRings.forEach((r) => (r.visible = false));
    if (!m) {
      this.missionBeacon.visible = false;
      return;
    }
    const target = this.getCurrentObjectivePos(m);
    if (target) {
      this.missionBeacon.visible = true;
      this.missionBeacon.position.set(target.x, 32.5, target.z);
      const ring = this.checkpointRings[0];
      if (ring) {
        ring.visible = true;
        ring.position.set(target.x, 1.4, target.z);
      }
    }
  }

  private getCurrentObjectivePos(m: MissionDef): Vec2 | null {
    if (m.checkpoints && this.checkpointIndex < m.checkpoints.length) {
      return m.checkpoints[this.checkpointIndex];
    }
    return { x: m.targetX, z: m.targetZ };
  }

  private completeActiveMission(): void {
    const m = this.getActiveMission();
    if (!m) return;
    if (!this.state.completedMissionIds.includes(m.id)) {
      this.state.completedMissionIds.push(m.id);
    }
    this.state.money += m.rewardMoney;
    this.addXp(m.rewardXp);
    this.audio.playSuccess();
    this.showDialog({
      speaker: `Mission ${m.id} Complete!`,
      speakerTa: m.titleTa,
      textEn: `${m.completeEn} (+₹${m.rewardMoney.toLocaleString()}, +${m.rewardXp} XP)`,
      textTa: m.completeTa,
      durationMs: 6500,
      tone: 'reward',
    });

    // Advance automatically to next unlocked mission up to 100
    const nextId = m.id < 100 ? m.id + 1 : 100;
    this.state.currentMissionId = nextId;
    this.setupActiveMissionRuntime(false);
    this.callbacks.onSaveChange(structuredClone(this.state));
  }

  private addXp(amount: number): void {
    this.state.xp += amount;
    while (this.state.xp >= xpNeededForLevel(this.state.level)) {
      this.state.xp -= xpNeededForLevel(this.state.level);
      this.state.level += 1;
      this.state.maxHealth = Math.min(200, 100 + (this.state.level - 1) * 5);
      this.state.health = this.state.maxHealth;
    }
  }

  private showDialog(msg: Omit<DialogMessage, 'id'>): void {
    this.dialog = { ...msg, id: this.dialogSeq++ };
    this.dialogExpiresAt = performance.now() + msg.durationMs;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    if (!this.started || this.paused) return;

    if (e.code === 'KeyF') this.toggleVehicle();
    else if (e.code === 'KeyE') this.triggerInteract();
    else if (e.code === 'KeyC') this.toggleCameraMode();
    else if (e.code === 'KeyH') this.toggleHeadlights();
    else if (e.code === 'KeyX') this.triggerHorn();
    else if (e.code === 'KeyP') this.capturePhoto();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.started) return;
    this.audio.unlock();
    this.isDraggingCam = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingCam || !this.started || this.paused) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0055;
    const inv = this.state.settings.invertCameraY ? -1 : 1;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004 * inv, -0.05, 0.92);
  };

  private onPointerUp = (): void => {
    this.isDraggingCam = false;
  };

  private resolveCollisions(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    let nx = THREE.MathUtils.clamp(x, -WORLD_HALF_SIZE + 25, WORLD_HALF_SIZE + 120);
    let nz = THREE.MathUtils.clamp(z, -WORLD_HALF_SIZE + 30, WORLD_HALF_SIZE - 30);
    let hit = false;

    for (const c of this.colliders) {
      const closestX = THREE.MathUtils.clamp(nx, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(nz, c.minZ, c.maxZ);
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          nx = closestX + (dx / dist) * radius;
          nz = closestZ + (dz / dist) * radius;
        } else {
          nx += radius;
        }
      }
    }
    return { x: nx, z: nz, hit };
  }

  private findNearestInteractable(): InteractPrompt | null {
    // 1. Check nearby secret relics
    for (const r of this.relicMeshes) {
      if (!r.collected && Math.hypot(r.x - this.playerX, r.z - this.playerZ) < 6) {
        return { key: 'E', label: 'Collect Relic', labelTa: 'சின்னம் எடு', kind: 'relic', id: r.id };
      }
    }
    // 2. If not driving, check nearby vehicle
    if (!this.activeVehicle) {
      for (const v of this.vehicles) {
        const range = v.type === 'boat' ? 14 : 6.2;
        if (Math.hypot(v.x - this.playerX, v.z - this.playerZ) < range) {
          const spec = VEHICLE_SPECS[v.type];
          return {
            key: 'F',
            label: v.type === 'boat' ? `Board ${spec.name}` : `Drive ${spec.name}`,
            labelTa: spec.nameTa,
            kind: 'vehicle',
            id: v.id,
          };
        }
      }
    }
    // 3. Check nearby shops / cafes
    for (const lm of LANDMARKS) {
      if (lm.shopItems && Math.hypot(lm.x - this.playerX, lm.z - this.playerZ) < 14) {
        return { key: 'E', label: `Visit ${lm.name}`, labelTa: lm.nameTa, kind: 'shop', id: lm.id };
      }
    }
    // 4. Check nearby NPCs
    for (const npc of this.npcs) {
      if (!npc.walker && Math.hypot(npc.x - this.playerX, npc.z - this.playerZ) < 6.5) {
        return { key: 'E', label: `Talk to ${npc.name}`, labelTa: npc.nameTa, kind: 'npc', id: npc.id };
      }
    }
    // 5. Check nearby iconic landmarks
    for (const lm of LANDMARKS) {
      if (Math.hypot(lm.x - this.playerX, lm.z - this.playerZ) < 13) {
        return { key: 'E', label: `Inspect ${lm.name}`, labelTa: lm.nameTa, kind: 'landmark', id: lm.id };
      }
    }
    return null;
  }

  private updateLightingAndWeather(dt: number): void {
    const s = this.state.settings;
    if (this.started && s.autoCycleTime) {
      s.timeOfDay = (s.timeOfDay + dt * 0.08) % 24;
    }

    const t = s.weather === 'sunset' ? 17.85 : s.timeOfDay;
    const sunAngle = ((t - 6) / 12) * Math.PI;
    const sunElev = Math.sin(sunAngle);
    const isNight = sunElev < -0.08;
    const isGolden = sunElev >= -0.08 && sunElev < 0.34;
    const isStorm = s.weather === 'storm';
    const isRain = s.weather === 'rain' || isStorm;

    // Position sun relative to player for tight shadows
    const sunX = this.playerX + Math.cos(sunAngle) * 140;
    const sunY = Math.max(18, sunElev * 150);
    const sunZ = this.playerZ + 65;
    this.sunLight.position.set(sunX, sunY, sunZ);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);

    const skyCol = this.scene.background as THREE.Color;
    const fog = this.scene.fog as THREE.FogExp2;

    if (isStorm) {
      skyCol.set('#283444');
      fog.color.set('#283444');
      fog.density = 0.0052;
      this.sunLight.intensity = 0.45;
      this.hemiLight.intensity = 0.45;
      this.thunderCooldown -= dt;
      if (this.thunderCooldown <= 0) {
        this.lightningLight.intensity = 4.5;
        this.lightningLight.position.set(this.playerX + (Math.random() - 0.5) * 160, 140, this.playerZ + (Math.random() - 0.5) * 160);
        this.audio.playThunder();
        this.thunderCooldown = 5 + Math.random() * 8;
      }
      this.lightningLight.intensity = THREE.MathUtils.damp(this.lightningLight.intensity, 0, 8, dt);
    } else if (isRain) {
      skyCol.set('#5a6d82');
      fog.color.set('#5a6d82');
      fog.density = 0.0042;
      this.sunLight.intensity = 0.72;
      this.hemiLight.intensity = 0.65;
      this.lightningLight.intensity = 0;
    } else if (isNight) {
      skyCol.set('#0e172a');
      fog.color.set('#0e172a');
      fog.density = 0.0032;
      this.sunLight.color.set('#93c5fd');
      this.sunLight.intensity = 0.48;
      this.hemiLight.color.set('#1e3a5f');
      this.hemiLight.intensity = 0.35;
      this.lightningLight.intensity = 0;
    } else if (isGolden) {
      skyCol.set('#f09d67');
      fog.color.set('#e8a378');
      fog.density = 0.0024;
      this.sunLight.color.set('#ffbc7d');
      this.sunLight.intensity = 1.85;
      this.hemiLight.color.set('#ffbe88');
      this.hemiLight.intensity = 0.72;
      this.lightningLight.intensity = 0;
    } else {
      skyCol.set('#7fb5d9');
      fog.color.set('#a7cbe2');
      fog.density = 0.0019;
      this.sunLight.color.set('#fff4dc');
      this.sunLight.intensity = 2.05;
      this.hemiLight.color.set('#b6d9f5');
      this.hemiLight.intensity = 0.85;
      this.lightningLight.intensity = 0;
    }

    // Auto streetlamps & headlights intensity at night
    this.lampBulbs.forEach((m) => {
      m.emissiveIntensity = isNight || isStorm ? 2.4 : isGolden ? 1.1 : 0.2;
    });

    // Update rain particles around player
    this.rainPoints.visible = isRain;
    if (isRain) {
      this.rainPoints.position.set(this.playerX, 0, this.playerZ);
      const posAttr = this.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dt * (isStorm ? 46 : 32);
        if (y < 0) y = 62;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Gentle ocean wave animation
    const pos = this.oceanMesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const bx = this.oceanBasePos[i * 3];
      const bz = this.oceanBasePos[i * 3 + 2];
      const wave = Math.sin(bx * 0.05 + this.elapsed * 1.4) * 0.38 + Math.cos(bz * 0.06 + this.elapsed * 1.1) * 0.28;
      pos.setY(i, wave);
    }
    pos.needsUpdate = true;

    // Swaying coastal palm crowns
    for (const p of this.palmCrowns) {
      p.obj.rotation.z = Math.sin(this.elapsed * 1.1 + p.phase) * 0.08;
      p.obj.rotation.x = Math.cos(this.elapsed * 0.9 + p.phase) * 0.05;
    }

    // Rotate lighthouse beacon
    if (this.lighthouseBeam) {
      this.lighthouseBeam.rotation.y = this.elapsed * 0.85;
    }

    // Bobbing relics & NPC quest icons
    for (const r of this.relicMeshes) {
      if (!r.collected) {
        r.mesh.rotation.y += dt * 1.8;
        r.mesh.position.y = 1.8 + Math.sin(this.elapsed * 2.6) * 0.28;
      }
    }
    for (const npc of this.npcs) {
      npc.mesh.traverse((child) => {
        if (child.userData.isBobbingIcon) {
          child.rotation.y += dt * 2.1;
          child.position.y = 2.38 + Math.sin(this.elapsed * 3) * 0.12;
        }
      });
      if (npc.walker && npc.walkAxis && npc.walkMin !== undefined && npc.walkMax !== undefined) {
        const speed = 1.6;
        if (npc.walkAxis === 'v') {
          npc.z += (npc.walkDir ?? 1) * speed * dt;
          npc.yaw = npc.walkDir === 1 ? 0 : Math.PI;
          if (npc.z > npc.walkMax) npc.walkDir = -1;
          if (npc.z < npc.walkMin) npc.walkDir = 1;
        } else {
          npc.x += (npc.walkDir ?? 1) * speed * dt;
          npc.yaw = npc.walkDir === 1 ? Math.PI / 2 : -Math.PI / 2;
          if (npc.x > npc.walkMax) npc.walkDir = -1;
          if (npc.x < npc.walkMin) npc.walkDir = 1;
        }
        npc.mesh.position.set(npc.x, npc.x > 170 ? 0.2 : 0, npc.z);
        npc.mesh.rotation.y = npc.yaw;
      }
    }

    // Update AI traffic vehicles gliding along Pondicherry roads
    for (const v of this.vehicles) {
      if (!v.isTraffic || !v.trafficAxis || !v.trafficDir) continue;
      const spd = v.trafficSpeed ?? 9;
      if (v.trafficAxis === 'v') {
        v.z += v.trafficDir * spd * dt;
        if (v.z > 245) v.z = -245;
        if (v.z < -245) v.z = 245;
      } else {
        v.x += v.trafficDir * spd * dt;
        if (v.x > 152) v.x = -265;
        if (v.x < -265) v.x = 152;
      }
      v.rig.root.position.set(v.x, v.y, v.z);
      v.rig.wheels.forEach((w) => (w.rotation.x += spd * dt * 2.1));
    }

    // If still on cinematic title screen, slowly orbit Rock Beach & White Town!
    if (!this.started) {
      const a = this.elapsed * 0.14;
      this.camera.position.set(184 + Math.cos(a) * 58, 22 + Math.sin(a * 0.7) * 5, -38 + Math.sin(a) * 58);
      this.camera.lookAt(140, 6, -34);
      this.updateLightingAndWeather(dt);
      return;
    }

    if (this.paused) return;

    // Gather movement input (PC + Mobile Virtual Joystick)
    let moveFwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    let moveRight = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    if (Math.abs(this.virtualInput.moveY) > 0.08) moveFwd = -this.virtualInput.moveY;
    if (Math.abs(this.virtualInput.moveX) > 0.08) moveRight = this.virtualInput.moveX;
    const sprintHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualInput.sprint;
    const spaceHeld = this.keys.has('Space') || this.virtualInput.jump || this.virtualInput.brake;

    let speedRatio = 0;

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const spec = VEHICLE_SPECS[v.type];
      const nitroActive = sprintHeld && this.nitro > 1 && moveFwd > 0;
      const tierMult = 1 + (this.state.vehicleCustom.nitroTier - 1) * 0.12;
      const maxSpd = spec.maxSpeed * (nitroActive ? spec.nitroMult * tierMult : 1);

      if (nitroActive) {
        this.nitro = Math.max(0, this.nitro - dt * 24);
      } else {
        this.nitro = Math.min(100, this.nitro + dt * 9);
      }

      if (moveFwd > 0) {
        v.speed += spec.accel * (nitroActive ? 1.45 : 1) * moveFwd * dt;
      } else if (moveFwd < 0) {
        v.speed += spec.brake * moveFwd * dt;
      } else {
        v.speed = THREE.MathUtils.damp(v.speed, 0, 1.8, dt);
      }
      if (spaceHeld && !spec.isWater) {
        v.speed = THREE.MathUtils.damp(v.speed, 0, 2.8, dt);
      }
      v.speed = THREE.MathUtils.clamp(v.speed, -maxSpd * 0.35, maxSpd);

      this.isDrifting = spaceHeld && Math.abs(v.speed) > 9 && Math.abs(moveRight) > 0.1 && !spec.isWater;
      const steerTarget = -moveRight * 0.48;
      v.steer = THREE.MathUtils.damp(v.steer, steerTarget, 10, dt);

      const speedTurnFactor = Math.min(1, Math.abs(v.speed) / 8) * (v.speed >= 0 ? 1 : -1);
      v.yaw += -moveRight * spec.turnRate * (this.isDrifting ? 1.42 : 1) * speedTurnFactor * dt;

      const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
      const nz = v.z + Math.cos(v.yaw) * v.speed * dt;

      if (spec.isWater) {
        // Keep boats floating strictly on the Bay of Bengal water
        if (isWaterAt(nx, nz)) {
          v.x = nx;
          v.z = nz;
        } else {
          v.speed *= -0.25;
        }
        v.y = -0.3 + Math.sin(this.elapsed * 2.2) * 0.16;
      } else {
        const col = this.resolveCollisions(nx, nz, spec.width * 0.58);
        if (isWaterAt(col.x, col.z)) {
          v.speed *= -0.3;
        } else {
          if (col.hit && Math.abs(v.speed) > 8) {
            v.health = Math.max(10, v.health - Math.abs(v.speed) * 0.35);
            v.speed *= -0.3;
            this.audio.playBump();
          }
          v.x = col.x;
          v.z = col.z;
        }
        v.y = 0;
      }

      v.rig.root.position.set(v.x, v.y, v.z);
      v.rig.root.rotation.y = v.yaw;
      v.rig.wheels.forEach((w) => (w.rotation.x += v.speed * dt * 2.4));
      v.rig.frontPivots.forEach((p) => (p.rotation.y = v.steer));
      // Dynamic lean / suspension tilt while turning or accelerating
      v.rig.chassis.rotation.z = THREE.MathUtils.damp(v.rig.chassis.rotation.z, -moveRight * Math.min(0.14, Math.abs(v.speed) * 0.004), 8, dt);
      v.rig.chassis.rotation.x = THREE.MathUtils.damp(v.rig.chassis.rotation.x, moveFwd * -0.025, 8, dt);

      // Headlights, taillights & nitro flames
      const hlIntensity = this.headlightsOn || this.state.settings.timeOfDay > 18 || this.state.settings.timeOfDay < 6 ? 2.4 : 0.25;
      v.rig.headlights.forEach((h) => ((h.material as THREE.MeshStandardMaterial).emissiveIntensity = hlIntensity));
      v.rig.taillights.forEach((t) => ((t.material as THREE.MeshStandardMaterial).emissiveIntensity = spaceHeld || moveFwd < 0 ? 2.8 : 0.35));
      v.rig.nitroFlames.forEach((f) => {
        f.visible = nitroActive;
        if (nitroActive) f.scale.set(1, 0.8 + Math.random() * 0.6, 1);
      });

      this.playerX = v.x;
      this.playerZ = v.z;
      this.playerYaw = v.yaw;
      if (!this.isDraggingCam) {
        this.camYaw = THREE.MathUtils.damp(this.camYaw, v.yaw, 3.5, dt);
      }
      speedRatio = Math.abs(v.speed) / spec.maxSpeed;
      // Smooth dynamic FOV widening for exhilarating speed sense!
      const targetFov = 62 + speedRatio * 14 + (nitroActive ? 8 : 0);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }
    } else {
      // On-foot anime hero movement relative to camera facing
      this.isDrifting = false;
      const moveLen = Math.hypot(moveFwd, moveRight);
      const sprinting = sprintHeld && moveLen > 0.1 && this.stamina > 1;
      const baseSpeed = sprinting ? 11.5 : 6.4;

      if (sprinting) this.stamina = Math.max(0, this.stamina - dt * 18);
      else this.stamina = Math.min(100, this.stamina + dt * 14);

      if (moveLen > 0.08) {
        const forwardX = Math.sin(this.camYaw);
        const forwardZ = Math.cos(this.camYaw);
        const rightX = -Math.cos(this.camYaw);
        const rightZ = Math.sin(this.camYaw);

        const dirX = (forwardX * moveFwd + rightX * moveRight) / Math.max(1, moveLen);
        const dirZ = (forwardZ * moveFwd + rightZ * moveRight) / Math.max(1, moveLen);

        const nx = this.playerX + dirX * baseSpeed * dt;
        const nz = this.playerZ + dirZ * baseSpeed * dt;
        const col = this.resolveCollisions(nx, nz, 0.55);
        if (!isWaterAt(col.x, col.z)) {
          this.playerX = col.x;
          this.playerZ = col.z;
        }
        const targetYaw = Math.atan2(dirX, dirZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 11);

        // Articulated walk/sprint limb swing
        const freq = sprinting ? 13 : 8.5;
        const swing = Math.sin(this.elapsed * freq) * (sprinting ? 0.8 : 0.52);
        this.heroRig.leftLeg.rotation.x = swing;
        this.heroRig.rightLeg.rotation.x = -swing;
        this.heroRig.leftArm.rotation.x = -swing * 0.7;
        this.heroRig.rightArm.rotation.x = swing * 0.7;

        this.stepTimer -= dt;
        if (this.stepTimer <= 0 && this.playerY < 0.05) {
          this.audio.playStep();
          this.stepTimer = sprinting ? 0.28 : 0.42;
        }
      } else {
        this.heroRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.x, 0, 12, dt);
        this.heroRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.x, 0, 12, dt);
        this.heroRig.leftArm.rotation.x = THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, 0, 12, dt);
        this.heroRig.rightArm.rotation.x = THREE.MathUtils.damp(this.heroRig.rightArm.rotation.x, 0, 12, dt);
      }

      // Jump & gravity
      if (spaceHeld && this.playerY <= 0.02) {
        this.playerVy = 8.4;
      }
      this.playerVy -= 22 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY < 0) {
        this.playerY = 0;
        this.playerVy = 0;
      }

      const groundOffset = this.playerX > 175 && this.playerX < 198 && this.playerZ > -320 && this.playerZ < 220 ? 0.2 : 0;
      this.heroRig.root.position.set(this.playerX, this.playerY + groundOffset, this.playerZ);
      this.heroRig.root.rotation.y = this.playerYaw;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 62, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    // Smooth damped Third-Person / First-Person Camera Choreography
    if (this.cameraMode === 'first') {
      const eyeY = this.activeVehicle ? (this.activeVehicle.type === 'bus' ? 2.4 : 1.5) : 1.72 + this.playerY;
      _camTarget.set(this.playerX, eyeY, this.playerZ);
      this.camera.position.lerp(_camTarget, Math.min(1, dt * 16));
      _camLook.set(
        this.playerX + Math.sin(this.camYaw) * 14,
        eyeY - this.camPitch * 4,
        this.playerZ + Math.cos(this.camYaw) * 14
      );
      this.camera.lookAt(_camLook);
    } else {
      const dist = this.activeVehicle ? (this.activeVehicle.type === 'bus' ? 14 : 9.6) : 6.8;
      const heightOff = this.activeVehicle ? 4.4 : 3.2;
      _camTarget.set(
        this.playerX - Math.sin(this.camYaw) * dist * Math.cos(this.camPitch),
        heightOff + Math.sin(this.camPitch) * dist * 0.55 + this.playerY,
        this.playerZ - Math.cos(this.camYaw) * dist * Math.cos(this.camPitch)
      );
      this.camera.position.lerp(_camTarget, Math.min(1, dt * 7.5));
      _camLook.set(this.playerX, this.activeVehicle ? 1.4 : 1.6 + this.playerY, this.playerZ);
      this.camera.lookAt(_camLook);
    }

    // Check active mission checkpoint / objective completion
    const m = this.getActiveMission();
    if (m) {
      if (this.missionTimerSec !== null) {
        this.missionTimerSec = Math.max(0, this.missionTimerSec - dt);
        if (this.missionTimerSec <= 0) {
          this.showDialog({
            speaker: 'Mission Timer',
            textEn: 'Time ran out! Retrying mission from current position.',
            durationMs: 3600,
            tone: 'warning',
          });
          this.setupActiveMissionRuntime(false);
        }
      }
      const target = this.getCurrentObjectivePos(m);
      if (target) {
        const d = Math.hypot(target.x - this.playerX, target.z - this.playerZ);
        if (d < m.radius) {
          if (m.checkpoints && this.checkpointIndex < m.checkpoints.length - 1) {
            this.checkpointIndex += 1;
            this.audio.playSuccess();
            this.refreshMissionMarkers();
          } else {
            this.completeActiveMission();
          }
        }
      }
    }

    // Discover landmarks automatically when walking/driving close
    for (const lm of LANDMARKS) {
      if (!this.state.discoveredLandmarks.includes(lm.id) && Math.hypot(lm.x - this.playerX, lm.z - this.playerZ) < 18) {
        this.state.discoveredLandmarks.push(lm.id);
        this.addXp(60);
        this.state.money += 100;
        this.showDialog({
          speaker: `Discovered: ${lm.name}`,
          speakerTa: lm.nameTa,
          textEn: `${lm.description} (+₹100, +60 XP)`,
          textTa: lm.descriptionTa,
          durationMs: 4200,
          tone: 'info',
        });
      }
    }

    // Dynamic audio ambience
    const distToOcean = Math.max(0, COASTLINE_X - this.playerX);
    const rainInt = this.state.settings.weather === 'storm' ? 1 : this.state.settings.weather === 'rain' ? 0.65 : 0;
    this.audio.updateAmbience(distToOcean, rainInt, !!this.activeVehicle, speedRatio, this.activeVehicle?.type ?? null, this.elapsed);

    this.updateLightingAndWeather(dt);
  }

  private emitHud(): void {
    const now = performance.now();
    if (this.dialog && now > this.dialogExpiresAt) {
      this.dialog = null;
    }

    const { lat, lng } = worldToLatLng(this.playerX, this.playerZ);
    const m = this.getActiveMission();
    const missionTarget = m ? this.getCurrentObjectivePos(m) : null;
    const gpsTarget = this.state.customWaypoint ?? missionTarget;
    const dist = missionTarget ? Math.round(Math.hypot(missionTarget.x - this.playerX, missionTarget.z - this.playerZ)) : 0;

    const entities: MinimapEntity[] = [];
    for (const lm of LANDMARKS) {
      if (lm.category === 'secret') continue;
      entities.push({
        x: lm.x,
        z: lm.z,
        yaw: 0,
        kind: lm.shopItems ? 'shop' : 'landmark',
        label: lm.name,
      });
    }
    for (const r of this.relicMeshes) {
      if (!r.collected) entities.push({ x: r.x, z: r.z, yaw: 0, kind: 'relic' });
    }
    for (const v of this.vehicles) {
      if (v === this.activeVehicle) continue;
      entities.push({
        x: v.x,
        z: v.z,
        yaw: v.yaw,
        kind: v.type === 'boat' ? 'boat' : v.isTraffic ? 'traffic' : 'parked',
      });
    }
    for (const npc of this.npcs) {
      entities.push({
        x: npc.x,
        z: npc.z,
        yaw: npc.yaw,
        kind: npc.role === 'police' ? 'police' : 'npc',
      });
    }
    if (missionTarget) {
      entities.push({ x: missionTarget.x, z: missionTarget.z, yaw: 0, kind: 'mission' });
    }
    if (this.state.customWaypoint) {
      entities.push({ x: this.state.customWaypoint.x, z: this.state.customWaypoint.z, yaw: 0, kind: 'waypoint' });
    }

    const v = this.activeVehicle;
    const speedKmh = v ? Math.round(Math.abs(v.speed) * 3.6) : 0;
    const gear = !v ? 'N' : v.speed < -0.5 ? 'R' : speedKmh === 0 ? 'P' : String(Math.min(6, Math.ceil(speedKmh / 28)));
    const nearestShop = LANDMARKS.find((l) => l.shopItems && Math.hypot(l.x - this.playerX, l.z - this.playerZ) < 16) ?? null;

    this.callbacks.onHudUpdate({
      started: this.started,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      lat,
      lng,
      district: getDistrictAt(this.playerX, this.playerZ).en,
      health: Math.round(this.state.health),
      maxHealth: this.state.maxHealth,
      money: this.state.money,
      xp: this.state.xp,
      level: this.state.level,
      xpToNext: xpNeededForLevel(this.state.level),
      stamina: Math.round(this.stamina),
      inVehicle: !!v,
      vehicleName: v ? VEHICLE_SPECS[v.type].name : '',
      vehicleType: v ? v.type : null,
      speedKmh,
      gear,
      nitro: Math.round(this.nitro),
      vehicleHealth: v ? Math.round(v.health) : 100,
      headlightsOn: this.headlightsOn,
      drifting: this.isDrifting,
      cameraMode: this.cameraMode,
      timeOfDay: this.state.settings.timeOfDay,
      weather: this.state.settings.weather,
      activeMission: m,
      missionStage: this.missionStage,
      missionDistanceM: dist,
      missionTimerSec: this.missionTimerSec,
      checkpointIndex: this.checkpointIndex,
      checkpointTotal: m?.checkpoints?.length ?? 1,
      interactPrompt: this.findNearestInteractable(),
      dialog: this.dialog,
      completedCount: this.state.completedMissionIds.length,
      discoveredCount: this.state.discoveredLandmarks.length,
      photosTaken: this.state.photosTaken,
      fps: this.fps,
      minimapEntities: entities,
      gpsTarget,
      isNight: this.state.settings.timeOfDay < 6 || this.state.settings.timeOfDay > 18.5,
      nearestShop,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private loop = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.fps = Math.round(THREE.MathUtils.damp(this.fps, 1 / dt, 4, dt));

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (now - this.lastHudEmit > 95) {
      this.lastHudEmit = now;
      this.emitHud();
    }
    if (this.started && now - this.lastSaveEmit > 12000) {
      this.lastSaveEmit = now;
      this.callbacks.onSaveChange(this.getSaveSnapshot());
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export { _v3, _v3b };
