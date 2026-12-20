import { CheckCircle2, Navigation, Play, X } from 'lucide-react';
import { useState } from 'react';
import { ALL_MISSIONS, MISSION_CATEGORY_LABELS } from '../game/missions';
import type { MissionCategory } from '../game/types';

interface MissionsModalProps {
  currentMissionId: number;
  completedIds: number[];
  onClose: () => void;
  onSelectMission: (id: number, teleport: boolean) => void;
}

export function MissionsModal({ currentMissionId, completedIds, onClose, onSelectMission }: MissionsModalProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'done' | MissionCategory>('all');
  const [selectedId, setSelectedId] = useState<number>(currentMissionId);

  const filtered = ALL_MISSIONS.filter((m) => {
    const done = completedIds.includes(m.id);
    if (filter === 'all') return true;
    if (filter === 'pending') return !done;
    if (filter === 'done') return done;
    return m.category === filter;
  });

  const selected = ALL_MISSIONS.find((m) => m.id === selectedId) ?? filtered[0] ?? ALL_MISSIONS[0];
  const isDone = completedIds.includes(selected.id);
  const progressPct = Math.round((completedIds.length / 100) * 100);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060c16]/80 p-4">
      <div className="w-full max-w-5xl rounded-xl bg-[#0e1726] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              100 Missions · 100 பணிகள்
            </h2>
            <div className="flex items-center gap-3 text-xs text-[#94a3b8] tabular-nums">
              <span>{completedIds.length} / 100 completed ({progressPct}%)</span>
              <div className="w-32 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-[#f2a93b]" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-md hover:bg-white/10 text-[#cbd5e1] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category filter bar */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/10 overflow-x-auto">
          {(['all', 'pending', 'done', 'story', 'race', 'explore', 'hunt', 'rescue', 'rival', 'photo', 'boat', 'boss'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === cat ? 'bg-[#f2a93b] text-[#0b1320]' : 'bg-white/5 text-[#cbd5e1] hover:bg-white/10'
              }`}
            >
              {cat === 'all'
                ? 'All (100)'
                : cat === 'pending'
                  ? 'Active'
                  : cat === 'done'
                    ? 'Completed'
                    : MISSION_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            {filtered.map((m) => {
              const done = completedIds.includes(m.id);
              const active = m.id === currentMissionId;
              const isSel = m.id === selected.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                    isSel ? 'bg-[#f2a93b]/15' : 'hover:bg-white/5'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] text-[#94a3b8]">
                      <span className="font-mono text-[#f2a93b] tabular-nums">Lv {m.id}</span>
                      <span>·</span>
                      <span>{MISSION_CATEGORY_LABELS[m.category]}</span>
                      <span>·</span>
                      <span className="truncate">{m.district}</span>
                    </div>
                    <div className="text-sm font-semibold text-white truncate">
                      {m.title}
                      {active ? ' (Tracking)' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
                    <span className="text-[#34d399] font-mono">₹{m.rewardMoney.toLocaleString()}</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-[#34d399]" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-white/10 p-4 flex flex-col gap-3 bg-[#0b1320]/60">
            <div>
              <div className="text-xs text-[#f2a93b] font-semibold">
                Level {selected.id} · {MISSION_CATEGORY_LABELS[selected.category]}
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">{selected.title}</h3>
              <div className="text-xs text-[#cbd5e1]">{selected.titleTa}</div>
            </div>

            <div className="text-xs text-[#e5e0d5] leading-relaxed">{selected.briefEn}</div>
            <div className="text-xs text-[#94a3b8] leading-relaxed">{selected.briefTa}</div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-white/10 tabular-nums">
              <div>
                <div className="text-[#94a3b8]">Reward Cash</div>
                <div className="font-mono font-semibold text-[#34d399]">₹{selected.rewardMoney.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[#94a3b8]">Reward XP</div>
                <div className="font-mono font-semibold text-[#f2a93b]">+{selected.rewardXp} XP</div>
              </div>
              <div>
                <div className="text-[#94a3b8]">Quest Giver</div>
                <div className="text-white">{selected.giver}</div>
              </div>
              <div>
                <div className="text-[#94a3b8]">Status</div>
                <div className="text-white">{isDone ? 'Completed' : 'Available'}</div>
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-2 pt-3">
              <button
                onClick={() => {
                  onSelectMission(selected.id, false);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#f2a93b] hover:bg-[#e59824] text-[#0b1320] text-xs font-bold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Track Mission
              </button>
              <button
                onClick={() => {
                  onSelectMission(selected.id, true);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#e85d3f] hover:bg-[#d94d2f] text-white text-xs font-semibold cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                Start & Fast Travel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
