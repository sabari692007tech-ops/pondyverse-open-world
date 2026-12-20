import type { SaveState } from './types';
import { PLAYER_SPAWN } from './worldData';

const SAVE_KEY = 'pondyverse_save_v1';

export function createDefaultSave(heroId: 'karthik' | 'ananya' = 'karthik'): SaveState {
  return {
    version: 1,
    money: 2500,
    xp: 0,
    level: 1,
    health: 100,
    maxHealth: 100,
    currentMissionId: 1,
    completedMissionIds: [],
    discoveredLandmarks: ['rock_beach'],
    photosTaken: 0,
    ownedVehicles: ['scooter', 'motorcycle', 'auto', 'indiancar'],
    inventory: [
      { id: 'filter_coffee', name: 'Madras Filter Coffee', nameTa: 'பில்டர் காபி', category: 'drink', qty: 2, heal: 25 },
      { id: 'tender_coconut', name: 'Tender Coconut', nameTa: 'இளநீர்', category: 'drink', qty: 2, heal: 30 },
    ],
    character: {
      heroId,
      hairStyle: heroId === 'karthik' ? 'spiky' : 'ponytail',
      hairColor: heroId === 'karthik' ? '#1c2333' : '#2d1c2e',
      outfitColor: heroId === 'karthik' ? '#e85d3f' : '#0ea5e9',
      pantsColor: '#1f2937',
      shoeColor: '#f8fafc',
      accessory: 'sunglasses',
    },
    vehicleCustom: {
      selectedType: 'motorcycle',
      primaryColor: '#f2a93b',
      accentColor: '#1e293b',
      nitroTier: 1,
      wheelStyle: 'sport',
    },
    settings: {
      graphics: 'high',
      weather: 'clear',
      timeOfDay: 16.5, // Warm golden coastal afternoon
      autoCycleTime: true,
      language: 'both',
      voiceActing: false,
      masterVolume: 0.7,
      musicVolume: 0.35,
      sfxVolume: 0.75,
      showMobileControls: false,
      invertCameraY: false,
    },
    playerX: PLAYER_SPAWN.x,
    playerZ: PLAYER_SPAWN.z,
    playerYaw: PLAYER_SPAWN.yaw,
    customWaypoint: null,
  };
}

export function loadSave(): SaveState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const base = createDefaultSave(parsed.character?.heroId ?? 'karthik');
    return {
      ...base,
      ...parsed,
      character: { ...base.character, ...(parsed.character ?? {}) },
      vehicleCustom: { ...base.vehicleCustom, ...(parsed.vehicleCustom ?? {}) },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
      completedMissionIds: Array.isArray(parsed.completedMissionIds) ? parsed.completedMissionIds : [],
      discoveredLandmarks: Array.isArray(parsed.discoveredLandmarks) ? parsed.discoveredLandmarks : ['rock_beach'],
      ownedVehicles: Array.isArray(parsed.ownedVehicles) ? parsed.ownedVehicles : base.ownedVehicles,
    };
  } catch {
    return null;
  }
}

export function persistSave(state: SaveState): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in sandboxed browsers
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function xpNeededForLevel(level: number): number {
  return 200 + (level - 1) * 140;
}
