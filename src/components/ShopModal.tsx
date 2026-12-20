import { X } from 'lucide-react';
import type { LandmarkDef, ShopItem } from '../game/types';

interface ShopModalProps {
  landmark: LandmarkDef;
  money: number;
  onClose: () => void;
  onBuy: (item: ShopItem) => void;
}

export function ShopModal({ landmark, money, onClose, onBuy }: ShopModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060c16]/75 p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#0e1726] border border-white/15 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">{landmark.name}</h2>
            <div className="text-xs text-[#f2c478]">
              {landmark.nameTa} · Wallet: <span className="font-mono text-[#34d399]">₹{money.toLocaleString()}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-md hover:bg-white/10 text-[#cbd5e1] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          {(landmark.shopItems ?? []).map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg bg-white/5 border border-white/10 p-3">
              <div>
                <div className="text-sm font-semibold text-white">{item.name}</div>
                <div className="text-[11px] text-[#f2c478]">{item.nameTa}</div>
                <div className="text-[11px] text-[#94a3b8] mt-0.5">{item.description}</div>
              </div>
              <button
                onClick={() => onBuy(item)}
                className="shrink-0 px-3.5 py-2 rounded-md bg-[#e85d3f] hover:bg-[#d94d2f] text-xs font-semibold text-white font-mono cursor-pointer"
              >
                ₹{item.price}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
