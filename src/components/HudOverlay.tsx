import {
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  Flag,
  Lightbulb,
  Map as MapIcon,
  Settings,
  Shirt,
  Sun,
  CloudRain,
  CloudLightning,
  Sunset,
  Volume2,
  Eye,
} from 'lucide-react';
import { useState } from 'react';
import type { HudSnapshot } from '../game/types';
import { Minimap } from './Minimap';

interface HudOverlayProps {
  hud: HudSnapshot;
  showMobileControls: boolean;
  onOpenMap: () => void;
  onOpenMissions: () => void;
  onOpenCustomize: () => void;
  onOpenSettings: () => void;
  onCapturePhoto: () => void;
  onToggleCamera: () => void;
  onToggleLights: () => void;
  onHorn: () => void;
  onInteract: () => void;
  onToggleVehicle: () => void;
  onVirtualMove: (x: number, y: number) => void;
  onVirtualButton: (btn: 'sprint' | 'jump' | 'brake', down: boolean) => void;
}

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function HudOverlay({
  hud,
  showMobileControls,
  onOpenMap,
  onOpenMissions,
  onOpenCustomize,
  onOpenSettings,
  onCapturePhoto,
  onToggleCamera,
  onToggleLights,
  onHorn,
  onInteract,
  onToggleVehicle,
  onVirtualMove,
  onVirtualButton,
}: HudOverlayProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const weatherIcon =
    hud.weather === 'storm' ? (
      <CloudLightning className="w-3.5 h-3.5 text-amber-300" />
    ) : hud.weather === 'rain' ? (
      <CloudRain className="w-3.5 h-3.5 text-sky-300" />
    ) : hud.weather === 'sunset' ? (
      <Sunset className="w-3.5 h-3.5 text-orange-300" />
    ) : (
      <Sun className="w-3.5 h-3.5 text-amber-300" />
    );

  const hpPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Top Row: Left Minimap + Mission Tracker | Right Compact Player Vitals */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2 pointer-events-auto">
          <Minimap hud={hud} onOpenFullMap={onOpenMap} />

          {hud.activeMission && (
            <button
              onClick={onOpenMissions}
              className="w-[176px] text-left rounded-md bg-[#0b1320]/88 border border-white/15 px-2.5 py-2 hover:border-[#f2a93b]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[10px] text-[#f2a93b] font-semibold">
                <span>Level {hud.activeMission.id} / 100</span>
                <span className="font-mono tabular-nums">{hud.missionDistanceM}m</span>
              </div>
              <div className="text-xs font-semibold text-[#f8f5ef] truncate mt-0.5">
                {hud.activeMission.title}
              </div>
              {hud.missionTimerSec !== null && (
                <div className="text-[11px] font-mono tabular-nums text-rose-300 mt-0.5">
                  Time {Math.ceil(hud.missionTimerSec)}s
                </div>
              )}
              {hud.checkpointTotal > 1 && (
                <div className="text-[10px] text-[#cbd5e1] mt-0.5 tabular-nums">
                  CP {hud.checkpointIndex + 1} / {hud.checkpointTotal}
                </div>
              )}
            </button>
          )}
        </div>

        {/* Right Top Corner: Clean Numeric Vitals */}
        <div className="flex flex-col items-end gap-1.5 bg-[#0b1320]/88 border border-white/15 rounded-lg px-3 py-2 pointer-events-auto">
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 text-[#e5e0d5] tabular-nums">
              {weatherIcon}
              {formatClock(hud.timeOfDay)}
            </span>
            <span className="text-white/25">·</span>
            <span className="font-mono font-semibold text-[#34d399] tabular-nums">
              ₹{hud.money.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#d6d0c4] tabular-nums">
            <span>Lv {hud.level}</span>
            <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full bg-[#f2a93b]" style={{ width: `${xpPct}%` }} />
            </div>
            <span className="text-white/25">·</span>
            <span>{hud.completedCount}/100</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#d6d0c4] tabular-nums">
            <span>HP</span>
            <div className="w-24 h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full transition-all"
                style={{
                  width: `${hpPct}%`,
                  backgroundColor: hpPct > 40 ? '#10b981' : '#ef4444',
                }}
              />
            </div>
            <span className="font-mono w-7 text-right">{hud.health}</span>
          </div>
        </div>
      </div>

      {/* Contextual Interact Prompt + Dialog Banner */}
      <div className="flex flex-col items-center gap-2 mt-auto mb-2">
        {hud.interactPrompt && (
          <button
            onClick={hud.interactPrompt.kind === 'vehicle' ? onToggleVehicle : onInteract}
            className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0b1320]/92 border border-[#f2a93b]/70 text-xs font-semibold text-[#fffaf0] shadow-lg cursor-pointer hover:bg-[#162235]"
          >
            <span className="font-mono text-[#0b1320] bg-[#f2a93b] px-1.5 py-0.5 rounded text-[11px]">
              {hud.interactPrompt.key}
            </span>
            <span>{hud.interactPrompt.label}</span>
          </button>
        )}

        {hud.dialog && (
          <div className="max-w-lg w-[92vw] rounded-lg bg-[#0b1320]/92 border border-white/15 px-4 py-2.5 shadow-xl text-center">
            <div className="text-[11px] font-semibold text-[#f2a93b]">
              {hud.dialog.speaker}
              {hud.dialog.speakerTa ? ` · ${hud.dialog.speakerTa}` : ''}
            </div>
            <p className="text-xs md:text-sm text-[#f4f1ea] mt-0.5 leading-snug">
              {hud.dialog.textEn}
            </p>
            {hud.dialog.textTa && (
              <p className="text-[11px] text-[#cbd5e1] mt-0.5">
                {hud.dialog.textTa}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Row: Unified Collapsible Bottom Dock + Speedometer */}
      <div className="flex items-end justify-between gap-3">
        {/* Left: Optional Mobile Touch D-Pad */}
        <div className="pointer-events-auto">
          {showMobileControls && (
            <div className="grid grid-cols-3 gap-1 w-28">
              <div />
              <button
                onPointerDown={() => onVirtualMove(0, -1)}
                onPointerUp={() => onVirtualMove(0, 0)}
                onPointerLeave={() => onVirtualMove(0, 0)}
                className="h-9 rounded bg-[#0b1320]/85 border border-white/25 text-xs font-bold"
              >
                W
              </button>
              <div />
              <button
                onPointerDown={() => onVirtualMove(-1, 0)}
                onPointerUp={() => onVirtualMove(0, 0)}
                onPointerLeave={() => onVirtualMove(0, 0)}
                className="h-9 rounded bg-[#0b1320]/85 border border-white/25 text-xs font-bold"
              >
                A
              </button>
              <button
                onPointerDown={() => onVirtualMove(0, 1)}
                onPointerUp={() => onVirtualMove(0, 0)}
                onPointerLeave={() => onVirtualMove(0, 0)}
                className="h-9 rounded bg-[#0b1320]/85 border border-white/25 text-xs font-bold"
              >
                S
              </button>
              <button
                onPointerDown={() => onVirtualMove(1, 0)}
                onPointerUp={() => onVirtualMove(0, 0)}
                onPointerLeave={() => onVirtualMove(0, 0)}
                className="h-9 rounded bg-[#0b1320]/85 border border-white/25 text-xs font-bold"
              >
                D
              </button>
            </div>
          )}
        </div>

        {/* Center: Sleek Collapsible Bottom Dock */}
        <div className="flex flex-col items-center pointer-events-auto">
          <button
            onClick={() => setDockCollapsed((c) => !c)}
            className="mb-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-t bg-[#0b1320]/85 border border-b-0 border-white/15 text-[10px] text-[#d6d0c4] hover:text-white cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {dockCollapsed ? 'Show Menu' : 'Hide Menu'}
          </button>

          {!dockCollapsed && (
            <div className="flex items-center gap-1 bg-[#0b1320]/90 border border-white/15 rounded-lg px-2 py-1.5 shadow-xl">
              <DockBtn icon={<MapIcon className="w-3.5 h-3.5" />} label="Map" onClick={onOpenMap} />
              <DockBtn icon={<Flag className="w-3.5 h-3.5" />} label="Missions" onClick={onOpenMissions} />
              <DockBtn icon={<Shirt className="w-3.5 h-3.5" />} label="Garage" onClick={onOpenCustomize} />
              <DockBtn icon={<Camera className="w-3.5 h-3.5" />} label="Photo" onClick={onCapturePhoto} />
              <DockBtn icon={<Eye className="w-3.5 h-3.5" />} label={hud.cameraMode === 'third' ? '3rd' : '1st'} onClick={onToggleCamera} />
              {hud.inVehicle && (
                <>
                  <DockBtn icon={<Lightbulb className={`w-3.5 h-3.5 ${hud.headlightsOn ? 'text-amber-300' : ''}`} />} label="Lights" onClick={onToggleLights} />
                  <DockBtn icon={<Volume2 className="w-3.5 h-3.5" />} label="Horn" onClick={onHorn} />
                </>
              )}
              <DockBtn icon={<Settings className="w-3.5 h-3.5" />} label="Settings" onClick={onOpenSettings} />
            </div>
          )}
        </div>

        {/* Right: Vehicle Speedometer OR Mobile Action Buttons */}
        <div className="flex items-end gap-2 pointer-events-auto">
          {showMobileControls && (
            <div className="flex flex-col gap-1.5">
              <button
                onClick={onToggleVehicle}
                className="px-3 py-2 rounded bg-[#e85d3f]/90 text-xs font-semibold text-white"
              >
                {hud.inVehicle ? 'Exit' : 'Drive'}
              </button>
              <button
                onPointerDown={() => onVirtualButton('sprint', true)}
                onPointerUp={() => onVirtualButton('sprint', false)}
                onPointerLeave={() => onVirtualButton('sprint', false)}
                className="px-3 py-2 rounded bg-[#f2a93b]/90 text-xs font-semibold text-[#0b1320]"
              >
                {hud.inVehicle ? 'Nitro' : 'Run'}
              </button>
            </div>
          )}

          {hud.inVehicle ? (
            <div className="min-w-[144px] rounded-lg bg-[#0b1320]/90 border border-white/15 px-3 py-2">
              <div className="flex items-center justify-between text-[10px] text-[#cbd5e1]">
                <span className="truncate max-w-[100px] inline-flex items-center gap-1">
                  <Car className="w-3 h-3 text-[#f2a93b]" />
                  {hud.vehicleName}
                </span>
                <span className="font-mono text-[#f2a93b]">G{hud.gear}</span>
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="font-display text-4xl font-bold leading-none tabular-nums text-white">
                  {hud.speedKmh}
                </span>
                <span className="text-[10px] text-[#cbd5e1]">km/h</span>
                {hud.drifting && (
                  <span className="ml-auto text-[10px] font-semibold text-amber-300">DRIFT</span>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-[#94a3b8]">
                <span>N2O</span>
                <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full bg-[#38bdf8]" style={{ width: `${hud.nitro}%` }} />
                </div>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#94a3b8]">
                <span>DMG</span>
                <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${hud.vehicleHealth}%`,
                      backgroundColor: hud.vehicleHealth > 45 ? '#10b981' : '#ef4444',
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="hidden md:block text-right text-[10px] text-[#d6d0c4]/80 font-mono tabular-nums bg-[#0b1320]/70 px-2 py-1 rounded">
              {hud.lat.toFixed(4)}°N, {hud.lng.toFixed(4)}°E
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DockBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#e5e0d5] hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
