import { Compass, Play, RotateCcw } from 'lucide-react';
import type { HeroId } from '../game/types';

interface TitleScreenProps {
  hasSave: boolean;
  selectedHero: HeroId;
  onSelectHero: (hero: HeroId) => void;
  onStart: (mode: 'continue' | 'new') => void;
}

export function TitleScreen({ hasSave, selectedHero, onSelectHero, onStart }: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-10 bg-gradient-to-t from-[#08101c]/90 via-[#08101c]/35 to-[#08101c]/45 pointer-events-auto">
      <div className="flex items-center justify-between text-xs text-[#f4f1ea]/85">
        <div className="font-mono tabular-nums tracking-wide">
          11.9416° N · 79.8083° E
        </div>
        <div>
          Puducherry, India · புதுச்சேரி
        </div>
      </div>

      <div className="max-w-xl">
        <h1
          className="font-display text-6xl md:text-8xl font-bold tracking-tight text-[#fffaf0] leading-none"
          style={{ textShadow: '0 4px 28px rgba(8,16,28,0.65)' }}
        >
          PONDYVERSE
        </h1>
        <p className="mt-2 text-lg md:text-xl font-medium text-[#f2c478]">
          The Ultimate Open World · புதுச்சேரி திறந்த உலகம்
        </p>
        <p className="mt-3 text-sm md:text-base text-[#e5e0d5]/90 leading-relaxed max-w-md">
          Explore White Town’s French colonial streets, Rock Beach, Bharathi Park, MG Road, Auroville, and Paradise Beach with 100 missions, boats, autos, and supercars.
        </p>

        {/* Playable Anime Hero Picker */}
        <div className="mt-6 flex items-center gap-2">
          <span className="text-xs text-[#d6d0c4] mr-1">Play as:</span>
          {(['karthik', 'ananya'] as HeroId[]).map((id) => {
            const active = selectedHero === id;
            return (
              <button
                key={id}
                onClick={() => onSelectHero(id)}
                className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#f2a93b] text-[#0b1320]'
                    : 'bg-[#0b1320]/80 text-[#f4f1ea] border border-white/20 hover:bg-[#162235]'
                }`}
              >
                {id === 'karthik' ? 'Karthik · கார்த்திக்' : 'Ananya · அனன்யா'}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {hasSave ? (
            <>
              <button
                onClick={() => onStart('continue')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#e85d3f] hover:bg-[#d94d2f] text-white font-semibold text-sm transition-colors shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Continue Adventure
              </button>
              <button
                onClick={() => onStart('new')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#0b1320]/85 hover:bg-[#162235] text-[#f4f1ea] border border-white/25 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                New Game
              </button>
            </>
          ) : (
            <button
              onClick={() => onStart('new')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md bg-[#e85d3f] hover:bg-[#d94d2f] text-white font-semibold text-sm transition-colors shadow-lg cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              Enter Pondicherry
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#d6d0c4]/80">
        <span>WASD Move / Drive</span>
        <span>·</span>
        <span>Mouse Drag Look</span>
        <span>·</span>
        <span>F Enter / Exit Vehicle</span>
        <span>·</span>
        <span>E Interact / Talk</span>
        <span>·</span>
        <span>M World Map</span>
        <span>·</span>
        <span>Tab 100 Missions</span>
      </div>
    </div>
  );
}
