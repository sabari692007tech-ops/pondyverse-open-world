import { Download, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CustomizeModal } from './components/CustomizeModal';
import { HudOverlay } from './components/HudOverlay';
import { MissionsModal } from './components/MissionsModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';
import { PondyverseEngine } from './game/engine';
import { clearSave, createDefaultSave, loadSave, persistSave } from './game/save';
import type { HeroId, HudSnapshot, LandmarkDef, SaveState } from './game/types';

type ActiveModal = 'none' | 'map' | 'missions' | 'customize' | 'settings' | 'shop';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PondyverseEngine | null>(null);

  const [initialSave] = useState<SaveState | null>(() => loadSave());
  const [saveState, setSaveState] = useState<SaveState>(() => initialSave ?? createDefaultSave('karthik'));
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [modal, setModal] = useState<ActiveModal>('none');
  const [activeShop, setActiveShop] = useState<LandmarkDef | null>(null);
  const [photoPreview, setPhotoPreview] = useState<{ url: string; place: string } | null>(null);
  const [selectedHero, setSelectedHero] = useState<HeroId>(() => (initialSave?.character.heroId ?? 'karthik'));

  // Stable WebGL mount once — React state updates never recreate the 3D scene
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const startSave = loadSave() ?? createDefaultSave(selectedHero);
    const engine = new PondyverseEngine(el, startSave, {
      onHudUpdate: (snap) => setHud(snap),
      onSaveChange: (next) => {
        setSaveState(next);
        persistSave(next);
      },
      onOpenShop: (lm) => {
        setActiveShop(lm);
        setModal('shop');
      },
      onPhotoCaptured: (dataUrl, place) => {
        setPhotoPreview({ url: dataUrl, place });
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause simulation while full-screen modal is open
  useEffect(() => {
    engineRef.current?.setPaused(modal !== 'none');
  }, [modal]);

  // Global keyboard shortcuts (M = Map, Tab = Missions, Esc = Close)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!hud?.started) return;
      if (e.code === 'KeyM') {
        e.preventDefault();
        setModal((m) => (m === 'map' ? 'none' : 'map'));
      } else if (e.code === 'Tab') {
        e.preventDefault();
        setModal((m) => (m === 'missions' ? 'none' : 'missions'));
      } else if (e.code === 'Escape') {
        setModal('none');
        setPhotoPreview(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud?.started]);

  const handleHeroSelect = (hero: HeroId) => {
    setSelectedHero(hero);
    const updated = {
      ...saveState.character,
      heroId: hero,
      hairStyle: hero === 'karthik' ? ('spiky' as const) : ('ponytail' as const),
      outfitColor: hero === 'karthik' ? '#e85d3f' : '#0ea5e9',
    };
    engineRef.current?.updateCharacter(updated);
  };

  const handleStart = (mode: 'continue' | 'new') => {
    if (mode === 'new') {
      const fresh = createDefaultSave(selectedHero);
      persistSave(fresh);
      setSaveState(fresh);
      engineRef.current?.loadFromSave(fresh);
    }
    engineRef.current?.startGame();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1320]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen over live orbiting 3D Rock Beach */}
      {hud && !hud.started && (
        <TitleScreen
          hasSave={!!initialSave}
          selectedHero={selectedHero}
          onSelectHero={handleHeroSelect}
          onStart={handleStart}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && hud.started && (
        <HudOverlay
          hud={hud}
          showMobileControls={saveState.settings.showMobileControls || (typeof window !== 'undefined' && window.innerWidth < 768)}
          onOpenMap={() => setModal('map')}
          onOpenMissions={() => setModal('missions')}
          onOpenCustomize={() => setModal('customize')}
          onOpenSettings={() => setModal('settings')}
          onCapturePhoto={() => engineRef.current?.capturePhoto()}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onToggleLights={() => engineRef.current?.toggleHeadlights()}
          onHorn={() => engineRef.current?.triggerHorn()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onToggleVehicle={() => engineRef.current?.toggleVehicle()}
          onVirtualMove={(x, y) => engineRef.current?.setVirtualInput({ moveX: x, moveY: y })}
          onVirtualButton={(btn, down) => engineRef.current?.setVirtualInput({ [btn]: down })}
        />
      )}

      {/* World GPS Map Modal */}
      {hud && modal === 'map' && (
        <WorldMapModal
          hud={hud}
          discoveredIds={saveState.discoveredLandmarks}
          onClose={() => setModal('none')}
          onFastTravel={(x, z, label) => engineRef.current?.fastTravel(x, z, label)}
          onSetWaypoint={(pt) => engineRef.current?.setCustomWaypoint(pt)}
        />
      )}

      {/* 100 Missions Modal */}
      {modal === 'missions' && (
        <MissionsModal
          currentMissionId={saveState.currentMissionId}
          completedIds={saveState.completedMissionIds}
          onClose={() => setModal('none')}
          onSelectMission={(id, tp) => engineRef.current?.selectMission(id, tp)}
        />
      )}

      {/* Garage, Vehicle Tuning & Anime Hero Customization */}
      {modal === 'customize' && (
        <CustomizeModal
          character={saveState.character}
          vehicleCustom={saveState.vehicleCustom}
          ownedVehicles={saveState.ownedVehicles}
          inventory={saveState.inventory}
          money={saveState.money}
          onClose={() => setModal('none')}
          onUpdateCharacter={(c) => engineRef.current?.updateCharacter(c)}
          onUpdateVehicle={(v) => engineRef.current?.updateVehicleCustom(v)}
          onSpawnVehicle={(type) => engineRef.current?.spawnSelectedVehicle(type)}
          onUseItem={(id) => engineRef.current?.useInventoryItem(id)}
        />
      )}

      {/* Settings Modal */}
      {modal === 'settings' && (
        <SettingsModal
          settings={saveState.settings}
          onClose={() => setModal('none')}
          onChange={(partial) => engineRef.current?.updateSettings(partial)}
          onManualSave={() => {
            const snap = engineRef.current?.getSaveSnapshot();
            if (snap) {
              persistSave(snap);
              setSaveState(snap);
            }
            setModal('none');
          }}
          onResetGame={() => {
            clearSave();
            const fresh = createDefaultSave(selectedHero);
            persistSave(fresh);
            setSaveState(fresh);
            engineRef.current?.loadFromSave(fresh);
            setModal('none');
          }}
        />
      )}

      {/* Shop / Café Modal */}
      {modal === 'shop' && activeShop && (
        <ShopModal
          landmark={activeShop}
          money={saveState.money}
          onClose={() => setModal('none')}
          onBuy={(item) => engineRef.current?.buyShopItem(item)}
        />
      )}

      {/* In-Game Photograph Preview & Download */}
      {photoPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060c16]/85 p-4">
          <div className="max-w-lg w-full rounded-xl bg-[#0e1726] border border-white/20 p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-bold text-white">Postcard: {photoPreview.place}</div>
              <button onClick={() => setPhotoPreview(null)} className="p-1.5 rounded hover:bg-white/10 text-[#cbd5e1] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={photoPreview.url} alt={`Pondicherry photo at ${photoPreview.place}`} className="w-full rounded-lg border border-white/10" />
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-[#f2a93b]">+50 XP Photo Bonus!</span>
              <a
                href={photoPreview.url}
                download={`pondyverse_${Date.now()}.jpg`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#e85d3f] text-white font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Save JPG
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
