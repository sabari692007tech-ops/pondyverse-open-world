import { ExternalLink, MapPin, Navigation, X } from 'lucide-react';
import { useState } from 'react';
import type { HudSnapshot, LandmarkDef, Vec2 } from '../game/types';
import { COASTLINE_X, LANDMARKS, ROADS, STREET_VIEW_URL } from '../game/worldData';

interface WorldMapModalProps {
  hud: HudSnapshot;
  discoveredIds: string[];
  onClose: () => void;
  onFastTravel: (x: number, z: number, label: string) => void;
  onSetWaypoint: (pt: Vec2 | null) => void;
}

export function WorldMapModal({ hud, discoveredIds, onClose, onFastTravel, onSetWaypoint }: WorldMapModalProps) {
  const [selected, setSelected] = useState<LandmarkDef>(LANDMARKS[0]);

  const mapW = 560;
  const mapH = 480;
  const toSvg = (wx: number, wz: number): [number, number] => [
    ((wx + 360) / 680) * mapW,
    ((wz + 360) / 720) * mapH,
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060c16]/80 p-4">
      <div className="w-full max-w-5xl rounded-xl bg-[#0e1726] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Pondicherry GPS Map · புதுச்சேரி வரைபடம்
            </h2>
            <p className="text-xs text-[#94a3b8] font-mono tabular-nums">
              Starting Anchor: 11.9416469° N, 79.8083150° E · Discovered {discoveredIds.length}/{LANDMARKS.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={STREET_VIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-medium text-[#f4f1ea] whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Street View Ref
            </a>
            <button onClick={onClose} className="p-2 rounded-md hover:bg-white/10 text-[#cbd5e1] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          <div className="flex-1 bg-[#14202e] p-3 flex items-center justify-center overflow-auto">
            <svg
              viewBox={`0 0 ${mapW} ${mapH}`}
              className="w-full max-w-[560px] h-auto rounded-lg border border-white/10 bg-[#1e293b] cursor-crosshair"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = ((e.clientX - rect.left) / rect.width) * mapW;
                const sy = ((e.clientY - rect.top) / rect.height) * mapH;
                const wx = (sx / mapW) * 680 - 360;
                const wz = (sy / mapH) * 720 - 360;
                onSetWaypoint({ x: wx, z: wz });
              }}
            >
              {/* Bay of Bengal */}
              <polygon
                points={`${toSvg(COASTLINE_X, -360).join(',')} ${mapW},0 ${mapW},${mapH} ${toSvg(COASTLINE_X + 22, 360).join(',')}`}
                fill="#0e4c6b"
              />
              {/* Paradise Beach sandbar */}
              <ellipse
                cx={toSvg(206, 258)[0]}
                cy={toSvg(206, 258)[1]}
                rx={42}
                ry={54}
                fill="#8f7e58"
              />
              {/* Bharathi Park */}
              <rect
                x={toSvg(72, -32)[0]}
                y={toSvg(72, -32)[1]}
                width={52}
                height={52}
                fill="#25523b"
                rx={4}
              />
              {/* Auroville Sanctuary */}
              <circle cx={toSvg(-206, -255)[0]} cy={toSvg(-206, -255)[1]} r={62} fill="#6c4034" />

              {/* Real Pondicherry Roads */}
              {ROADS.map((r) => {
                const [x1, y1] = toSvg(r.x1, r.z1);
                const [x2, y2] = toSvg(r.x2, r.z2);
                return (
                  <line
                    key={r.id}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={r.isPromenade ? '#f2a93b' : '#64748b'}
                    strokeWidth={r.isCoastalHighway ? 5 : 3.5}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* District Labels */}
              <text x={toSvg(95, -90)[0]} y={toSvg(95, -90)[1]} fill="#f8fafc" fontSize="10" fontWeight="600" opacity="0.7" textAnchor="middle">
                White Town
              </text>
              <text x={toSvg(-58, -10)[0]} y={toSvg(-58, -10)[1]} fill="#f8fafc" fontSize="10" fontWeight="600" opacity="0.7" textAnchor="middle">
                Mission / MG Rd
              </text>
              <text x={toSvg(-206, -260)[0]} y={toSvg(-206, -260)[1]} fill="#fde68a" fontSize="10" fontWeight="600" textAnchor="middle">
                Auroville
              </text>
              <text x={toSvg(265, 20)[0]} y={toSvg(265, 20)[1]} fill="#bae6fd" fontSize="11" fontWeight="600" textAnchor="middle">
                Bay of Bengal
              </text>

              {/* Active Mission Beacon */}
              {hud.activeMission && (
                <circle
                  cx={toSvg(hud.activeMission.targetX, hud.activeMission.targetZ)[0]}
                  cy={toSvg(hud.activeMission.targetX, hud.activeMission.targetZ)[1]}
                  r={9}
                  fill="rgba(242,169,59,0.28)"
                  stroke="#f2a93b"
                  strokeWidth={2}
                />
              )}

              {/* Custom GPS Waypoint */}
              {hud.gpsTarget && (
                <circle
                  cx={toSvg(hud.gpsTarget.x, hud.gpsTarget.z)[0]}
                  cy={toSvg(hud.gpsTarget.x, hud.gpsTarget.z)[1]}
                  r={5}
                  fill="#38bdf8"
                />
              )}

              {/* Landmarks */}
              {LANDMARKS.map((lm) => {
                const [lx, ly] = toSvg(lm.x, lm.z);
                const isSel = selected.id === lm.id;
                return (
                  <g
                    key={lm.id}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(lm);
                    }}
                  >
                    <circle
                      cx={lx}
                      cy={ly}
                      r={isSel ? 7 : 5}
                      fill={lm.shopItems ? '#34d399' : lm.category === 'secret' ? '#facc15' : '#f4f1ea'}
                      stroke="#0b1320"
                      strokeWidth={1.5}
                    />
                  </g>
                );
              })}

              {/* Player Pin */}
              <circle
                cx={toSvg(hud.playerX, hud.playerZ)[0]}
                cy={toSvg(hud.playerX, hud.playerZ)[1]}
                r={6}
                fill="#e85d3f"
                stroke="#ffffff"
                strokeWidth={2}
              />
            </svg>
          </div>

          <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-white/10 p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="rounded-lg bg-white/5 p-3">
              <div className="text-[11px] text-[#f2a93b] font-semibold">
                {selected.district}
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">{selected.name}</h3>
              <div className="text-xs text-[#cbd5e1]">{selected.nameTa}</div>
              <p className="text-xs text-[#94a3b8] mt-2 leading-relaxed">{selected.description}</p>
              <div className="mt-2 font-mono text-[10px] text-[#94a3b8] tabular-nums">
                {selected.lat.toFixed(4)}° N · {selected.lng.toFixed(4)}° E
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => {
                    onFastTravel(selected.x, selected.z, selected.name);
                    onClose();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#e85d3f] hover:bg-[#d94d2f] text-xs font-semibold text-white cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Fast Travel
                </button>
                <button
                  onClick={() => onSetWaypoint({ x: selected.x, z: selected.z })}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-md bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Pin GPS
                </button>
              </div>
            </div>

            <div className="text-xs font-semibold text-[#cbd5e1]">Quick Landmarks</div>
            <div className="flex flex-col gap-1">
              {LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  onClick={() => setSelected(lm)}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded text-left text-xs transition-colors cursor-pointer ${
                    selected.id === lm.id ? 'bg-[#f2a93b]/20 text-white' : 'hover:bg-white/5 text-[#cbd5e1]'
                  }`}
                >
                  <span className="truncate">{lm.name}</span>
                  <span className="text-[10px] text-[#94a3b8] ml-2 shrink-0">
                    {discoveredIds.includes(lm.id) ? 'Visited' : ''}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
