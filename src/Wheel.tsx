import React, { useRef, useEffect, useState, useCallback } from "react";
import { soundManager } from "./soundManager";

// ---- Kiểu dữ liệu ----
export interface Entry {
  id?: string;
  stt?: string | number; // Số thứ tự (hiển thị chữ nhỏ)
  label: string;          // Tên (hiển thị chữ to)
  weight: number;         // trọng số; mặc định 1 (chia đều)
  color?: string;
  icon?: string;          // Biểu tượng Emoji bổ sung
}

export type PointerPosition = "top" | "bottom" | "left" | "right";

export type WheelDesignStyle = "modern" | "neon" | "gold" | "pastel" | "carnival";

export const STYLE_PALETTES: Record<WheelDesignStyle, string[]> = {
  modern: [
    "#E63946", "#F4A261", "#2A9D8F", "#264653", "#E9C46A", "#8338EC", "#3A86FF", "#FF006E"
  ],
  neon: [
    "#FF007F", "#00F0FF", "#7000FF", "#FFE600", "#00FF66", "#FF5500", "#D000FF", "#00E5FF"
  ],
  gold: [
    "#D4AF37", "#800020", "#1A365D", "#004B23", "#7209B7", "#B7094C", "#C19A6B", "#D97706"
  ],
  pastel: [
    "#FFB5A7", "#FCD5CE", "#F8EDEB", "#D8E2DC", "#ECE4DB", "#E8DFF5", "#B5E2FA", "#F72585"
  ],
  carnival: [
    "#DC2626", "#F59E0B", "#2563EB", "#059669", "#7C3AED", "#DB2777", "#EA580C", "#0284C7"
  ],
};

export const DESIGN_STYLE_DESCRIPTIONS: Record<WheelDesignStyle, { name: string; icon: string; desc: string }> = {
  modern: { name: "Hiện Đại", icon: "✨", desc: "Tối giản, tinh tế & hiện đại" },
  neon: { name: "Cyber Neon", icon: "⚡", desc: "Rực rỡ phát sáng phong cách Cyberpunk" },
  gold: { name: "Hoàng Gia Gold", icon: "👑", desc: "Sang trọng, đẳng cấp hoàng gia vàng kim" },
  pastel: { name: "Kẹo Ngọt Pastel", icon: "🍬", desc: "Nhẹ nhàng, mộng mơ & đáng yêu" },
  carnival: { name: "Hội Chợ Vui Nhộn", icon: "🎪", desc: "Cổ điển, đèn LED sặc sỡ phong cách rạp xiếc" },
};

export interface WheelProps {
  entries: Entry[];
  duration?: number;                 // thời gian quay (ms)
  onResult?: (entry: Entry, index: number) => void;
  soundEnabled?: boolean;
  pointerPosition?: PointerPosition;
  designStyle?: WheelDesignStyle;
}

// Bảng màu mặc định
export const DEFAULT_COLORS = STYLE_PALETTES.modern;

// Hàm easing: giảm tốc mượt khi vòng quay dừng lại
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const getPointerAngleRadian = (pos: PointerPosition = "top") => {
  switch (pos) {
    case "top": return -Math.PI / 2;
    case "bottom": return Math.PI / 2;
    case "left": return Math.PI;
    case "right": return 0;
    default: return -Math.PI / 2;
  }
};

const getPointerStyle = (pos: PointerPosition = "top"): React.CSSProperties => {
  switch (pos) {
    case "top":
      return {
        top: -4,
        left: "50%",
        transform: "translateX(-50%)",
        filter: "drop-shadow(0px 4px 6px rgba(0,0,0,0.4))",
      };
    case "bottom":
      return {
        bottom: -4,
        left: "50%",
        transform: "translateX(-50%) rotate(180deg)",
        filter: "drop-shadow(0px -4px 6px rgba(0,0,0,0.4))",
      };
    case "left":
      return {
        left: -4,
        top: "50%",
        transform: "translateY(-50%) rotate(-90deg)",
        filter: "drop-shadow(4px 0px 6px rgba(0,0,0,0.4))",
      };
    case "right":
      return {
        right: -4,
        top: "50%",
        transform: "translateY(-50%) rotate(90deg)",
        filter: "drop-shadow(-4px 0px 6px rgba(0,0,0,0.4))",
      };
  }
};

export default function Wheel({
  entries,
  duration = 5000,
  onResult,
  soundEnabled = true,
  pointerPosition = "top",
  designStyle = "modern",
}: WheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerInnerRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef(0);          // góc hiện tại (radian), giữ giữa các frame
  const lastSectorRef = useRef<number>(-1);
  const [spinning, setSpinning] = useState(false);
  const SIZE = 600;
  const RADIUS = SIZE / 2;

  // ---- Vẽ vòng quay tại một góc rotation cho trước ----
  const draw = useCallback(
    (rotation: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== SIZE * dpr) {
        canvas.width = SIZE * dpr;
        canvas.height = SIZE * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, SIZE, SIZE);

      // Shadow cho bánh xe
      ctx.save();
      ctx.translate(RADIUS, RADIUS);

      if (entries.length === 0) {
        // Vẽ vòng quay trống
        ctx.beginPath();
        ctx.arc(0, 0, RADIUS - 10, 0, Math.PI * 2);
        ctx.fillStyle = "#f3f4f6";
        ctx.fill();
        ctx.strokeStyle = "#d1d5db";
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#9ca3af";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("Thêm ô để bắt đầu quay", 0, 0);
        ctx.restore();
        ctx.restore();
        return;
      }

      // Viền ngoài theo phong cách thiết kế
      if (designStyle === "neon") {
        ctx.save();
        ctx.shadowColor = "#00f0ff";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(0, 0, RADIUS - 2, 0, Math.PI * 2);
        ctx.fillStyle = "#09090b";
        ctx.fill();
        ctx.strokeStyle = "#00f0ff";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      } else if (designStyle === "gold") {
        ctx.save();
        const goldGrad = ctx.createRadialGradient(0, 0, RADIUS - 20, 0, 0, RADIUS - 2);
        goldGrad.addColorStop(0, "#fef08a");
        goldGrad.addColorStop(0.5, "#d97706");
        goldGrad.addColorStop(1, "#78350f");
        ctx.beginPath();
        ctx.arc(0, 0, RADIUS - 2, 0, Math.PI * 2);
        ctx.fillStyle = goldGrad;
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      } else if (designStyle === "pastel") {
        ctx.beginPath();
        ctx.arc(0, 0, RADIUS - 2, 0, Math.PI * 2);
        ctx.fillStyle = "#fff0f5";
        ctx.fill();
        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 5;
        ctx.stroke();
      } else if (designStyle === "carnival") {
        ctx.beginPath();
        ctx.arc(0, 0, RADIUS - 2, 0, Math.PI * 2);
        ctx.fillStyle = "#7f1d1d";
        ctx.fill();
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 6;
        ctx.stroke();
      } else {
        // Modern default
        ctx.beginPath();
        ctx.arc(0, 0, RADIUS - 2, 0, Math.PI * 2);
        ctx.fillStyle = "#1e293b";
        ctx.fill();
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      ctx.rotate(rotation);

      // Bảng màu cho phong cách được chọn
      const palette = STYLE_PALETTES[designStyle] || DEFAULT_COLORS;

      // Góc mỗi ô tỉ lệ theo trọng số
      const totalWeight = entries.reduce((s, e) => s + Math.max(0.001, e.weight || 1), 0);
      let startAngle = 0;

      entries.forEach((entry, i) => {
        const slice = (Math.max(0.001, entry.weight || 1) / totalWeight) * Math.PI * 2;
        const endAngle = startAngle + slice;

        // Vẽ cung
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, RADIUS - 14, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = entry.color || palette[i % palette.length];
        ctx.fill();

        // Đường phân cách giữa các ô
        if (designStyle === "neon") {
          ctx.strokeStyle = "rgba(0, 240, 255, 0.6)";
          ctx.lineWidth = 2;
        } else if (designStyle === "gold") {
          ctx.strokeStyle = "rgba(254, 240, 138, 0.8)";
          ctx.lineWidth = 2.5;
        } else if (designStyle === "pastel") {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
          ctx.lineWidth = 3;
        } else {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
          ctx.lineWidth = 2.5;
        }
        ctx.stroke();

        // Vẽ nhãn (xoay chữ nằm dọc theo cung)
        ctx.save();
        ctx.rotate(startAngle + slice / 2);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";

        if (designStyle === "pastel") {
          ctx.fillStyle = "#1e293b";
          ctx.shadowColor = "rgba(255, 255, 255, 0.8)";
          ctx.shadowBlur = 3;
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
          ctx.shadowBlur = 5;
        }
        
        const rawText = entry.icon ? `${entry.icon} ${entry.label}` : entry.label;
        const maxLen = entries.length > 12 ? 14 : 18;
        const label = rawText.length > maxLen ? rawText.slice(0, maxLen - 1) + "…" : rawText;

        const hasStt = entry.stt !== undefined && entry.stt !== null && String(entry.stt).trim() !== "";

        if (hasStt) {
          // TÊN (Chữ TO)
          const fontSizeName = entries.length > 16 ? 12 : entries.length > 10 ? 15 : 17;
          ctx.font = `bold ${fontSizeName}px sans-serif`;
          ctx.fillText(label, RADIUS - 32, -7);

          // SỐ THỨ TỰ (Chữ NHỎ)
          const fontSizeStt = Math.max(9, Math.round(fontSizeName * 0.68));
          ctx.font = `normal ${fontSizeStt}px sans-serif`;
          
          // Đổi màu STT dịu hơn
          if (designStyle === "pastel") {
            ctx.fillStyle = "#475569";
          } else if (designStyle === "neon") {
            ctx.fillStyle = "#00f0ff";
          } else if (designStyle === "gold") {
            ctx.fillStyle = "#fef08a";
          } else {
            ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          }
          ctx.fillText(`STT: ${entry.stt}`, RADIUS - 32, 8);
        } else {
          // Không có STT -> vẽ 1 dòng TÊN chữ TO như bình thường
          const fontSize = entries.length > 16 ? 13 : entries.length > 10 ? 16 : 18;
          ctx.font = `bold ${fontSize}px sans-serif`;
          ctx.fillText(label, RADIUS - 32, 0);
        }

        ctx.restore();

        startAngle = endAngle;
      });

      // Restore góc quay để vẽ hạt bóng/chi tiết đèn quanh viền bánh xe
      ctx.restore();

      // Vẽ các hạt đèn trang trí viền ngoài (Bulb dots)
      ctx.save();
      ctx.translate(RADIUS, RADIUS);
      const dotCount = designStyle === "gold" || designStyle === "carnival" || designStyle === "neon" ? 16 : 12;
      for (let d = 0; d < dotCount; d++) {
        const dotAngle = (d / dotCount) * Math.PI * 2;
        const dx = Math.cos(dotAngle) * (RADIUS - 7);
        const dy = Math.sin(dotAngle) * (RADIUS - 7);

        ctx.beginPath();
        ctx.arc(dx, dy, designStyle === "carnival" ? 4.5 : 3.5, 0, Math.PI * 2);

        if (designStyle === "neon") {
          ctx.fillStyle = d % 2 === 0 ? "#00f0ff" : "#ff007f";
        } else if (designStyle === "gold") {
          ctx.fillStyle = "#fef08a";
        } else if (designStyle === "pastel") {
          ctx.fillStyle = "#f472b6";
        } else if (designStyle === "carnival") {
          ctx.fillStyle = d % 2 === 0 ? "#fef08a" : "#f97316";
        } else {
          ctx.fillStyle = "#ffffff";
        }
        ctx.fill();
      }
      ctx.restore();

      // Vẽ vòng tròn trung tâm cố định viền
      ctx.save();
      ctx.translate(RADIUS, RADIUS);
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);

      if (designStyle === "neon") {
        ctx.fillStyle = "#000000";
        ctx.fill();
        ctx.strokeStyle = "#00f0ff";
        ctx.lineWidth = 4;
        ctx.stroke();
      } else if (designStyle === "gold") {
        const goldCap = ctx.createRadialGradient(0, 0, 5, 0, 0, 52);
        goldCap.addColorStop(0, "#fef08a");
        goldCap.addColorStop(0.7, "#d97706");
        goldCap.addColorStop(1, "#78350f");
        ctx.fillStyle = goldCap;
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 4;
        ctx.stroke();
      } else if (designStyle === "pastel") {
        ctx.fillStyle = "#fff1f2";
        ctx.fill();
        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 4;
        ctx.stroke();
      } else if (designStyle === "carnival") {
        ctx.fillStyle = "#991b1b";
        ctx.fill();
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 5;
        ctx.stroke();
      } else {
        ctx.fillStyle = "#0f172a";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
    },
    [entries, designStyle]
  );

  // Vẽ lại mỗi khi danh sách thay đổi
  useEffect(() => {
    draw(rotationRef.current);
  }, [draw]);

  // ---- Chọn ô trúng theo trọng số (QUYẾT ĐỊNH TRƯỚC khi quay) ----
  const pickWeightedIndex = () => {
    const total = entries.reduce((s, e) => s + Math.max(0.001, e.weight || 1), 0);
    let r = Math.random() * total;
    for (let i = 0; i < entries.length; i++) {
      r -= Math.max(0.001, entries[i].weight || 1);
      if (r <= 0) return i;
    }
    return entries.length - 1;
  };

  // Xác định ô hiện tại đang dưới kim theo vị trí mũi kim được cấu hình
  const getCurrentSectorIndex = useCallback((currentRotation: number) => {
    if (entries.length === 0) return -1;
    const total = entries.reduce((s, e) => s + Math.max(0.001, e.weight || 1), 0);
    const pointerAngle = getPointerAngleRadian(pointerPosition);
    // Góc tương đối trong vòng tròn [0, 2π)
    let relativeAngle = (pointerAngle - currentRotation) % (Math.PI * 2);
    if (relativeAngle < 0) relativeAngle += Math.PI * 2;

    let acc = 0;
    for (let i = 0; i < entries.length; i++) {
      const slice = (Math.max(0.001, entries[i].weight || 1) / total) * Math.PI * 2;
      if (relativeAngle >= acc && relativeAngle < acc + slice) {
        return i;
      }
      acc += slice;
    }
    return entries.length - 1;
  }, [entries, pointerPosition]);

  // ---- Quay ----
  const spin = () => {
    if (spinning || entries.length === 0) return;
    setSpinning(true);

    if (soundEnabled) {
      soundManager.startBgm();
    }

    // 1. Chọn kết quả TRƯỚC — animation chỉ để trình diễn
    const winnerIndex = pickWeightedIndex();

    // 2. Tính góc tâm của ô trúng
    const total = entries.reduce((s, e) => s + Math.max(0.001, e.weight || 1), 0);
    let acc = 0;
    for (let i = 0; i < winnerIndex; i++) acc += Math.max(0.001, entries[i].weight || 1);
    const winnerCenter =
      (acc + Math.max(0.001, entries[winnerIndex].weight || 1) / 2) / total * Math.PI * 2;

    // 3. Mũi kim theo góc pointerPosition. Tính góc đích để ô trúng dừng dưới kim,
    //    cộng thêm 6-8 vòng đầy đủ cho hiệu ứng.
    const pointerAngle = getPointerAngleRadian(pointerPosition);
    const fullTurns = (6 + Math.floor(Math.random() * 3)) * Math.PI * 2;
    const currentMod = rotationRef.current % (Math.PI * 2);
    
    // Thêm một chút ngẫu nhiên nhỏ trong phạm vi lòng ô trúng để kim không luôn dừng ở đúng giữa
    const sliceWidth = (Math.max(0.001, entries[winnerIndex].weight || 1) / total) * Math.PI * 2;
    const randomOffset = (Math.random() - 0.5) * sliceWidth * 0.7;

    const targetAngle =
      rotationRef.current - currentMod + fullTurns + (pointerAngle - (winnerCenter + randomOffset));

    // 4. Animation với easeOutCubic
    const startAngle = rotationRef.current;
    const startTime = performance.now();
    lastSectorRef.current = getCurrentSectorIndex(startAngle);

    const frame = (now: number) => {
      const t = Math.min((now - startTime) / duration, 1);
      const eased = easeOutCubic(t);
      const currentRot = startAngle + (targetAngle - startAngle) * eased;
      rotationRef.current = currentRot;
      
      draw(currentRot);

      // Kiểm tra chuyển ô để phát tiếng tạch và tạo hiệu ứng nảy (bounce) tactile cho mũi kim
      const activeSector = getCurrentSectorIndex(currentRot);
      if (activeSector !== lastSectorRef.current && activeSector !== -1) {
        // Tự động kích hoạt lại animation nảy cho mũi kim
        if (pointerInnerRef.current) {
          pointerInnerRef.current.classList.remove("animate-pointer-bounce");
          void pointerInnerRef.current.offsetWidth; // ép trình duyệt reflow
          pointerInnerRef.current.classList.add("animate-pointer-bounce");
        }

        if (soundEnabled) {
          // Tính toán tốc độ hiện tại (t từ 0 đến 1, tốc độ giảm dần theo đường cong easeOut)
          const speedProgress = Math.max(0, 1 - t);
          const speedRatio = Math.pow(speedProgress, 1.2);
          // Cao độ dao động từ 0.75x (khi sắp dừng) đến 1.35x (khi quay nhanh nhất)
          const pitch = 0.75 + speedRatio * 0.6;

          soundManager.playTick(pitch);
        }

        lastSectorRef.current = activeSector;
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        setSpinning(false);
        soundManager.stopBgm();
        if (soundEnabled) {
          soundManager.playWin();
        }
        onResult?.(entries[winnerIndex], winnerIndex);
      }
    };
    requestAnimationFrame(frame);
  };

  return (
    <div className="wheel-container relative flex flex-col items-center justify-center select-none my-2">
      <div 
        style={{ width: SIZE, maxWidth: "100%" }} 
        className="relative aspect-square flex items-center justify-center p-2 rounded-full bg-slate-900/10 shadow-2xl backdrop-blur-sm border border-slate-200/20"
      >
        {/* Mũi kim tùy chỉnh vị trí với bóng đổ & thiết kế hiện đại + hiệu ứng bounce khi quay */}
        <div
          className="pointer-element absolute z-30 transition-all duration-300"
          style={getPointerStyle(pointerPosition)}
        >
          <div ref={pointerInnerRef} className="origin-center transition-transform">
            <svg width="38" height="46" viewBox="0 0 38 46" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19 46L0 0H38L19 46Z" fill="#DC2626" />
              <path d="M19 40L4 2H34L19 40Z" fill="#EF4444" />
              <circle cx="19" cy="10" r="5" fill="#FEF08A" />
            </svg>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          style={{ width: "100%", height: "100%", borderRadius: "50%" }}
          className="shadow-inner"
        />

        {/* Nút QUAY ở tâm */}
        <button
          id="spin-button"
          onClick={spin}
          disabled={spinning || entries.length === 0}
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 
            w-20 h-20 sm:w-24 sm:h-24 rounded-full font-extrabold text-lg sm:text-xl
            flex items-center justify-center tracking-wider text-white transition-all duration-200 shadow-xl
            ${spinning || entries.length === 0 
              ? "bg-slate-700 opacity-80 cursor-not-allowed scale-95 border-4 border-slate-500" 
              : "bg-gradient-to-br from-red-500 via-rose-600 to-red-700 hover:from-red-400 hover:to-rose-600 active:scale-95 cursor-pointer border-4 border-white shadow-red-500/30 hover:shadow-red-500/50"
            }`}
        >
          {spinning ? (
            <span className="animate-pulse">QUAY...</span>
          ) : (
            <span className="drop-shadow-md">QUAY</span>
          )}
        </button>
      </div>
    </div>
  );
}
