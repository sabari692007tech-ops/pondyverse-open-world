import { RotateCcw, Save, X } from 'lucide-react';
import type { GameSettings, GraphicsQuality, WeatherMode } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onClose: () => void;
  onChange: (partial: Partial<GameSettings>) => void;
  onManualSave: () => void;
  onResetGame: () => void;
}

export function SettingsModal({ settings, onClose, onChange, onManualSave, onResetGame }: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060c16]/80 p-4">
      <div className="w-full max-w-xl rounded-xl bg-[#0e1726] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <h2 className="font-display text-2xl font-bold text-white">Settings · அமைப்புகள்</h2>
          <button onClick={onClose} className="p-2 rounded-md hover:bg-white/10 text-[#cbd5e1] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto text-xs">
          {/* Graphics Quality */}
          <div>
            <div className="text-[#94a3b8] mb-1.5">Graphics Quality</div>
            <div className="grid grid-cols-4 gap-2">
              {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((g) => (
                <button
                  key={g}
                  onClick={() => onChange({ graphics: g })}
                  className={`py-2 rounded-md capitalize font-semibold cursor-pointer ${
                    settings.graphics === g ? 'bg-[#f2a93b] text-[#0b1320]' : 'bg-white/10 text-[#cbd5e1]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Weather */}
          <div>
            <div className="text-[#94a3b8] mb-1.5">Weather & Atmosphere</div>
            <div className="grid grid-cols-4 gap-2">
              {(['clear', 'sunset', 'rain', 'storm'] as WeatherMode[]).map((w) => (
                <button
                  key={w}
                  onClick={() => onChange({ weather: w })}
                  className={`py-2 rounded-md capitalize font-semibold cursor-pointer ${
                    settings.weather === w ? 'bg-[#e85d3f] text-white' : 'bg-white/10 text-[#cbd5e1]'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Time of Day */}
          <div>
            <div className="flex items-center justify-between text-[#94a3b8] mb-1">
              <span>Time of Day</span>
              <span className="font-mono text-white tabular-nums">{settings.timeOfDay.toFixed(1)} hrs</span>
            </div>
            <input
              type="range"
              min={0}
              max={23.9}
              step={0.2}
              value={settings.timeOfDay}
              onChange={(e) => onChange({ timeOfDay: Number(e.target.value) })}
              className="w-full accent-[#f2a93b]"
            />
            <label className="mt-1.5 flex items-center gap-2 text-[#cbd5e1] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoCycleTime}
                onChange={(e) => onChange({ autoCycleTime: e.target.checked })}
                className="accent-[#f2a93b]"
              />
              Auto Day/Night Cycle
            </label>
          </div>

          {/* Audio Levels */}
          <div className="space-y-2.5">
            <div className="text-[#94a3b8]">Audio & Tamil Ambience</div>
            <SliderRow label="Master Volume" value={settings.masterVolume} onChange={(v) => onChange({ masterVolume: v })} />
            <SliderRow label="Music Volume" value={settings.musicVolume} onChange={(v) => onChange({ musicVolume: v })} />
            <SliderRow label="SFX & Ocean" value={settings.sfxVolume} onChange={(v) => onChange({ sfxVolume: v })} />
          </div>

          {/* Accessibility & Controls */}
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-[#cbd5e1] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.voiceActing}
                onChange={(e) => onChange({ voiceActing: e.target.checked })}
                className="accent-[#f2a93b]"
              />
              Optional Tamil / English Voice Acting (Web Speech)
            </label>
            <label className="flex items-center gap-2 text-[#cbd5e1] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showMobileControls}
                onChange={(e) => onChange({ showMobileControls: e.target.checked })}
                className="accent-[#f2a93b]"
              />
              Show On-Screen Touch Driving Controls
            </label>
          </div>

          {/* Save / Reset */}
          <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
            <button
              onClick={onManualSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#10b981] hover:bg-[#059669] text-white font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Progress
            </button>
            <button
              onClick={onResetGame}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-rose-600/80 hover:bg-rose-600 text-white font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SliderRow({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 text-[#cbd5e1]">{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 accent-[#f2a93b]"
      />
      <span className="w-8 text-right font-mono tabular-nums text-[#e5e0d5]">{Math.round(value * 100)}%</span>
    </div>
  );
}
