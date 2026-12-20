export type HeroId = 'karthik' | 'ananya';

export type WeatherMode = 'clear' | 'sunset' | 'rain' | 'storm';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type LanguageMode = 'both' | 'en' | 'ta';

export type CameraMode = 'third' | 'first';

export type VehicleType =
  | 'supercar'
  | 'sportscar'
  | 'suv'
  | 'indiancar'
  | 'motorcycle'
  | 'scooter'
  | 'auto'
  | 'bus'
  | 'truck'
  | 'boat';

export type MissionCategory =
  | 'story'
  | 'race'
  | 'explore'
  | 'hunt'
  | 'rescue'
  | 'rival'
  | 'photo'
  | 'puzzle'
  | 'boat'
  | 'boss';

export interface Vec2 {
  x: number;
  z: number;
}

export interface BuildingCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  kind: 'building' | 'landmark' | 'wall' | 'water' | 'market';
  label?: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  nameTa: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  orientation: 'h' | 'v';
  hasMedian?: boolean;
  isPromenade?: boolean;
  isCoastalHighway?: boolean;
}

export interface LandmarkDef {
  id: string;
  name: string;
  nameTa: string;
  district: string;
  x: number;
  z: number;
  lat: number;
  lng: number;
  category: 'beach' | 'heritage' | 'park' | 'temple' | 'church' | 'transit' | 'market' | 'cafe' | 'auroville' | 'secret';
  description: string;
  descriptionTa: string;
  fastTravel?: boolean;
  shopItems?: ShopItem[];
  enterable?: boolean;
  interiorTip?: string;
}

export interface ShopItem {
  id: string;
  name: string;
  nameTa: string;
  price: number;
  heal: number;
  xpBoost: number;
  description: string;
  category: 'food' | 'drink' | 'gear' | 'accessory';
}

export interface MissionDef {
  id: number;
  title: string;
  titleTa: string;
  category: MissionCategory;
  district: string;
  giver: string;
  giverTa: string;
  briefEn: string;
  briefTa: string;
  completeEn: string;
  completeTa: string;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  checkpoints?: Vec2[];
  rewardMoney: number;
  rewardXp: number;
  recommendedVehicle?: VehicleType;
  requiresBoat?: boolean;
  timeLimitSec?: number;
  radius: number;
}

export interface VehicleSpec {
  type: VehicleType;
  name: string;
  nameTa: string;
  category: string;
  maxSpeed: number; // m/s
  accel: number;
  brake: number;
  turnRate: number;
  driftGrip: number;
  nitroMult: number;
  length: number;
  width: number;
  height: number;
  wheelRadius: number;
  defaultColor: string;
  secondaryColor: string;
  price: number;
  isWater?: boolean;
  description: string;
}

export interface CharacterCustomization {
  heroId: HeroId;
  hairStyle: 'spiky' | 'bob' | 'ponytail' | 'wave';
  hairColor: string;
  outfitColor: string;
  pantsColor: string;
  shoeColor: string;
  accessory: 'none' | 'sunglasses' | 'scarf' | 'backpack' | 'headband';
}

export interface VehicleCustomization {
  selectedType: VehicleType;
  primaryColor: string;
  accentColor: string;
  nitroTier: 1 | 2 | 3;
  wheelStyle: 'classic' | 'sport' | 'gold';
}

export interface GameSettings {
  graphics: GraphicsQuality;
  weather: WeatherMode;
  timeOfDay: number; // 0..24
  autoCycleTime: boolean;
  language: LanguageMode;
  voiceActing: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  showMobileControls: boolean;
  invertCameraY: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  nameTa: string;
  category: 'food' | 'drink' | 'gear' | 'accessory' | 'photo' | 'relic';
  qty: number;
  heal?: number;
}

export interface SaveState {
  version: number;
  money: number;
  xp: number;
  level: number;
  health: number;
  maxHealth: number;
  currentMissionId: number;
  completedMissionIds: number[];
  discoveredLandmarks: string[];
  photosTaken: number;
  ownedVehicles: VehicleType[];
  inventory: InventoryItem[];
  character: CharacterCustomization;
  vehicleCustom: VehicleCustomization;
  settings: GameSettings;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  customWaypoint: Vec2 | null;
}

export interface DialogMessage {
  id: number;
  speaker: string;
  speakerTa?: string;
  textEn: string;
  textTa?: string;
  durationMs: number;
  tone?: 'info' | 'mission' | 'reward' | 'shop' | 'warning';
}

export interface InteractPrompt {
  key: string;
  label: string;
  labelTa?: string;
  kind: 'vehicle' | 'npc' | 'landmark' | 'shop' | 'mission' | 'photo' | 'relic';
  id: string;
}

export interface MinimapEntity {
  x: number;
  z: number;
  yaw: number;
  kind: 'player' | 'traffic' | 'parked' | 'npc' | 'police' | 'boat' | 'mission' | 'checkpoint' | 'waypoint' | 'landmark' | 'shop' | 'relic';
  color?: string;
  label?: string;
}

export interface HudSnapshot {
  started: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  lat: number;
  lng: number;
  district: string;
  health: number;
  maxHealth: number;
  money: number;
  xp: number;
  level: number;
  xpToNext: number;
  stamina: number;
  inVehicle: boolean;
  vehicleName: string;
  vehicleType: VehicleType | null;
  speedKmh: number;
  gear: string;
  nitro: number;
  vehicleHealth: number;
  headlightsOn: boolean;
  drifting: boolean;
  cameraMode: CameraMode;
  timeOfDay: number;
  weather: WeatherMode;
  activeMission: MissionDef | null;
  missionStage: 'idle' | 'goto-start' | 'active' | 'race';
  missionDistanceM: number;
  missionTimerSec: number | null;
  checkpointIndex: number;
  checkpointTotal: number;
  interactPrompt: InteractPrompt | null;
  dialog: DialogMessage | null;
  completedCount: number;
  discoveredCount: number;
  photosTaken: number;
  fps: number;
  minimapEntities: MinimapEntity[];
  gpsTarget: Vec2 | null;
  isNight: boolean;
  nearestShop: LandmarkDef | null;
}
