import { Car, Package, Shirt, X } from 'lucide-react';
import { useState } from 'react';
import type { CharacterCustomization, InventoryItem, VehicleCustomization, VehicleType } from '../game/types';
import { VEHICLE_SPECS } from '../game/worldData';

interface CustomizeModalProps {
  character: CharacterCustomization;
  vehicleCustom: VehicleCustomization;
  ownedVehicles: VehicleType[];
  inventory: InventoryItem[];
  money: number;
  onClose: () => void;
  onUpdateCharacter: (c: CharacterCustomization) => void;
  onUpdateVehicle: (v: VehicleCustomization) => void;
  onSpawnVehicle: (type: VehicleType) => void;
  onUseItem: (id: string) => void;
}

const SWATCHES = ['#e85d3f', '#f2a93b', '#0ea5e9', '#10b981', '#e11d48', '#f8fafc', '#1e293b', '#8b5cf6'];
const HAIR_SWATCHES = ['#1c2333', '#3b2418', '#92400e', '#dc2626', '#0284c7', '#e5e7eb'];

export function CustomizeModal({
  character,
  vehicleCustom,
  ownedVehicles,
  inventory,
  money,
  onClose,
  onUpdateCharacter,
  onUpdateVehicle,
  onSpawnVehicle,
  onUseItem,
}: CustomizeModalProps) {
  const [tab, setTab] = useState<'garage' | 'hero' | 'bag'>('garage');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060c16]/80 p-4">
      <div className="w-full max-w-4xl rounded-xl bg-[#0e1726] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-2xl font-bold text-white">Garage & Wardrobe</h2>
            <span className="font-mono text-xs text-[#34d399] tabular-nums">₹{money.toLocaleString()}</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-md hover:bg-white/10 text-[#cbd5e1] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1 px-5 py-2.5 border-b border-white/10">
          <TabButton active={tab === 'garage'} icon={<Car className="w-3.5 h-3.5" />} label="Vehicles & Tuning" onClick={() => setTab('garage')} />
          <TabButton active={tab === 'hero'} icon={<Shirt className="w-3.5 h-3.5" />} label="Anime Hero Style" onClick={() => setTab('hero')} />
          <TabButton active={tab === 'bag'} icon={<Package className="w-3.5 h-3.5" />} label={`Inventory (${inventory.reduce((s, i) => s + i.qty, 0)})`} onClick={() => setTab('bag')} />
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'garage' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-4 bg-white/5 p-3 rounded-lg">
                <div>
                  <div className="text-[11px] text-[#94a3b8] mb-1">Paint Color</div>
                  <div className="flex gap-1.5">
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() => onUpdateVehicle({ ...vehicleCustom, primaryColor: hex })}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          vehicleCustom.primaryColor === hex ? 'border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-[#94a3b8] mb-1">Wheel Rim Finish</div>
                  <div className="flex gap-1.5">
                    {(['classic', 'sport', 'gold'] as const).map((ws) => (
                      <button
                        key={ws}
                        onClick={() => onUpdateVehicle({ ...vehicleCustom, wheelStyle: ws })}
                        className={`px-2.5 py-1 rounded text-xs capitalize cursor-pointer ${
                          vehicleCustom.wheelStyle === ws ? 'bg-[#f2a93b] text-[#0b1320] font-semibold' : 'bg-white/10 text-[#cbd5e1]'
                        }`}
                      >
                        {ws}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-[#94a3b8] mb-1">Nitro Tier</div>
                  <div className="flex gap-1.5">
                    {([1, 2, 3] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => onUpdateVehicle({ ...vehicleCustom, nitroTier: t })}
                        className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                          vehicleCustom.nitroTier === t ? 'bg-[#38bdf8] text-[#0b1320] font-semibold' : 'bg-white/10 text-[#cbd5e1]'
                        }`}
                      >
                        Stage {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(Object.keys(VEHICLE_SPECS) as VehicleType[]).map((type) => {
                  const spec = VEHICLE_SPECS[type];
                  const owned = ownedVehicles.includes(type);
                  return (
                    <div key={type} className="rounded-lg bg-white/5 border border-white/10 p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-[#94a3b8]">
                          <span>{spec.category}</span>
                          <span className="font-mono text-white tabular-nums">{Math.round(spec.maxSpeed * 3.6)} km/h</span>
                        </div>
                        <div className="text-sm font-bold text-white mt-0.5">{spec.name}</div>
                        <div className="text-[11px] text-[#f2c478]">{spec.nameTa}</div>
                        <p className="text-[11px] text-[#94a3b8] mt-1 leading-snug">{spec.description}</p>
                      </div>
                      <button
                        onClick={() => {
                          onSpawnVehicle(type);
                          onClose();
                        }}
                        className={`w-full py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                          owned
                            ? 'bg-[#e85d3f] hover:bg-[#d94d2f] text-white'
                            : 'bg-[#f2a93b] hover:bg-[#e59824] text-[#0b1320]'
                        }`}
                      >
                        {owned ? 'Deliver & Drive' : `Unlock · ₹${spec.price.toLocaleString()}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'hero' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-[#94a3b8] mb-1.5">Playable Anime Hero</div>
                  <div className="flex gap-2">
                    {(['karthik', 'ananya'] as const).map((h) => (
                      <button
                        key={h}
                        onClick={() => onUpdateCharacter({ ...character, heroId: h })}
                        className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                          character.heroId === h ? 'bg-[#f2a93b] text-[#0b1320]' : 'bg-white/10 text-white'
                        }`}
                      >
                        {h === 'karthik' ? 'Karthik · கார்த்திக்' : 'Ananya · அனன்யா'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#94a3b8] mb-1.5">Hairstyle</div>
                  <div className="flex flex-wrap gap-2">
                    {(['spiky', 'ponytail', 'bob', 'wave'] as const).map((hs) => (
                      <button
                        key={hs}
                        onClick={() => onUpdateCharacter({ ...character, hairStyle: hs })}
                        className={`px-3 py-1.5 rounded text-xs capitalize cursor-pointer ${
                          character.hairStyle === hs ? 'bg-[#e85d3f] text-white font-semibold' : 'bg-white/10 text-[#cbd5e1]'
                        }`}
                      >
                        {hs}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#94a3b8] mb-1.5">Hair Color</div>
                  <div className="flex gap-2">
                    {HAIR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() => onUpdateCharacter({ ...character, hairColor: hex })}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          character.hairColor === hex ? 'border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs text-[#94a3b8] mb-1.5">Jacket / Outfit Color</div>
                  <div className="flex flex-wrap gap-2">
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() => onUpdateCharacter({ ...character, outfitColor: hex })}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          character.outfitColor === hex ? 'border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#94a3b8] mb-1.5">Sneaker Color</div>
                  <div className="flex flex-wrap gap-2">
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() => onUpdateCharacter({ ...character, shoeColor: hex })}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          character.shoeColor === hex ? 'border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#94a3b8] mb-1.5">Accessory</div>
                  <div className="flex flex-wrap gap-2">
                    {(['none', 'sunglasses', 'scarf', 'backpack', 'headband'] as const).map((acc) => (
                      <button
                        key={acc}
                        onClick={() => onUpdateCharacter({ ...character, accessory: acc })}
                        className={`px-3 py-1.5 rounded text-xs capitalize cursor-pointer ${
                          character.accessory === acc ? 'bg-[#f2a93b] text-[#0b1320] font-semibold' : 'bg-white/10 text-[#cbd5e1]'
                        }`}
                      >
                        {acc}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'bag' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {inventory.length === 0 ? (
                <div className="text-sm text-[#94a3b8]">
                  Your bag is empty. Visit Coromandel Heritage Café or Mission Street Bazaar to pick up food and gear!
                </div>
              ) : (
                inventory.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg bg-white/5 border border-white/10 p-3">
                    <div>
                      <div className="text-sm font-semibold text-white">{item.name}</div>
                      <div className="text-[11px] text-[#f2c478]">
                        {item.nameTa} · Qty {item.qty}
                      </div>
                    </div>
                    {item.heal ? (
                      <button
                        onClick={() => onUseItem(item.id)}
                        className="px-3 py-1.5 rounded-md bg-[#10b981] hover:bg-[#059669] text-xs font-semibold text-white cursor-pointer"
                      >
                        Use (+{item.heal} HP)
                      </button>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
        active ? 'bg-[#f2a93b] text-[#0b1320]' : 'text-[#cbd5e1] hover:bg-white/10'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
