import { useEffect, useRef } from 'react';
import type { HudSnapshot } from '../game/types';
import { COASTLINE_X, ROADS } from '../game/worldData';

interface MinimapProps {
  hud: HudSnapshot;
  onOpenFullMap: () => void;
}

export function Minimap({ hud, onOpenFullMap }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const scale = 0.62; // world meters -> px
    const cx = w / 2;
    const cy = h / 2;

    const toPx = (wx: number, wz: number): [number, number] => [
      cx + (wx - hud.playerX) * scale,
      cy + (wz - hud.playerZ) * scale,
    ];

    // Base land color
    ctx.fillStyle = '#1b2630';
    ctx.fillRect(0, 0, w, h);

    // Bay of Bengal ocean east of coastline
    ctx.fillStyle = '#0e4c6b';
    ctx.beginPath();
    ctx.moveTo(w, 0);
    for (let wz = -460; wz <= 460; wz += 24) {
      const coastX = COASTLINE_X + Math.sin(wz * 0.008) * 14 + (wz > 180 ? (wz - 180) * 0.08 : 0);
      const [px, py] = toPx(coastX, wz);
      if (wz === -460) ctx.lineTo(px, 0);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Paradise Beach sandbar
    const [pbx, pby] = toPx(206, 258);
    ctx.fillStyle = '#7c6f52';
    ctx.beginPath();
    ctx.ellipse(pbx, pby, 50 * scale, 82 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bharathi Park green square
    const [bpx, bpy] = toPx(102, 6);
    ctx.fillStyle = '#25523b';
    ctx.fillRect(bpx - 29 * scale, bpy - 36 * scale, 58 * scale, 72 * scale);

    // Auroville red-earth sanctuary
    const [ax, ay] = toPx(-206, -255);
    ctx.fillStyle = '#5c382e';
    ctx.beginPath();
    ctx.arc(ax, ay, 82 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Draw real Pondicherry roads
    ctx.strokeStyle = '#64748b';
    ctx.lineCap = 'round';
    for (const r of ROADS) {
      ctx.lineWidth = Math.max(2.5, r.width * scale * 0.65);
      const [x1, y1] = toPx(r.x1, r.z1);
      const [x2, y2] = toPx(r.x2, r.z2);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // GPS route line to active target
    if (hud.gpsTarget) {
      const [tx, ty] = toPx(hud.gpsTarget.x, hud.gpsTarget.z);
      ctx.strokeStyle = '#f2a93b';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw entities
    for (const ent of hud.minimapEntities) {
      const [ex, ey] = toPx(ent.x, ent.z);
      if (ex < -8 || ex > w + 8 || ey < -8 || ey > h + 8) continue;

      if (ent.kind === 'mission') {
        ctx.fillStyle = '#f2a93b';
        ctx.beginPath();
        ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (ent.kind === 'waypoint') {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(ex, ey, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'shop') {
        ctx.fillStyle = '#34d399';
        ctx.fillRect(ex - 2.5, ey - 2.5, 5, 5);
      } else if (ent.kind === 'landmark') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(ex - 2, ey - 2, 4, 4);
      } else if (ent.kind === 'traffic' || ent.kind === 'parked') {
        ctx.fillStyle = ent.kind === 'parked' ? '#cbd5e1' : '#94a3b8';
        ctx.fillRect(ex - 1.5, ey - 1.5, 3, 3);
      } else if (ent.kind === 'boat') {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'relic') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(ex - 2.5, ey - 2.5, 5, 5);
      }
    }

    // Player facing arrow at center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0b1320';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Clean North label
    ctx.fillStyle = '#f2a93b';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', w / 2, 12);
  }, [hud]);

  return (
    <button
      onClick={onOpenFullMap}
      title="Open Pondicherry World Map (M)"
      className="group relative block rounded-lg overflow-hidden border border-white/25 bg-[#0e1726]/90 shadow-lg transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#f2a93b] cursor-pointer"
    >
      <canvas ref={canvasRef} width={176} height={132} className="block" />
      <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[#0b1320]/95 text-[10px] text-[#e5e0d5]">
        <span className="truncate font-semibold max-w-[118px]">{hud.district}</span>
        <span className="font-mono text-[#f2a93b] shrink-0">M</span>
      </div>
    </button>
  );
}
