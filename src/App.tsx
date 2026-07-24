import React, { useState, useCallback, useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import * as XLSX from "xlsx";
import Wheel, { Entry, DEFAULT_COLORS, PointerPosition, WheelDesignStyle, DESIGN_STYLE_DESCRIPTIONS } from "./Wheel";
import { soundManager, SoundConfig, TickType, WinType, BgmType } from "./soundManager";
import {
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Shuffle,
  History,
  Award,
  List,
  X,
  Settings,
  Check,
  Zap,
  Music,
  Upload,
  Play,
  Sliders,
  BellRing,
  Maximize,
  Minimize,
  Trophy,
  FileSpreadsheet,
  Download,
  Crown
} from "lucide-react";

// Danh sách biểu tượng emoji phổ biến gợi ý
const POPULAR_EMOJIS = [
  "🍜", "🍕", "🍔", "🎁", "🎯", "🔥", "🏆", "💎",
  "🎲", "⭐", "🍦", "☕", "🍻", "🎉", "⚡", "🍀", "🚗", "💖"
];

// Các danh sách mẫu sẵn có
const PRESETS: { name: string; icon: string; entries: Entry[] }[] = [
  {
    name: "Món ăn hôm nay",
    icon: "🍜",
    entries: [
      { id: "1", stt: 1, label: "Phở", weight: 1, color: "#E63946", icon: "🍜" },
      { id: "2", stt: 2, label: "Cơm tấm", weight: 1, color: "#F4A261", icon: "🍚" },
      { id: "3", stt: 3, label: "Bún bò", weight: 1, color: "#2A9D8F", icon: "🍲" },
      { id: "4", stt: 4, label: "Bánh mì", weight: 2, color: "#E9C46A", icon: "🥖" }, // Trọng số 2 -> gấp đôi cơ hội
      { id: "5", stt: 5, label: "Mì Quảng", weight: 1, color: "#264653", icon: "🍜" },
      { id: "6", stt: 6, label: "Bún chả", weight: 1, color: "#8338EC", icon: "🍢" },
    ],
  },
  {
    name: "Quyết định Yes / No",
    icon: "🎲",
    entries: [
      { id: "1", stt: 1, label: "Có / Đồng ý", weight: 1, color: "#10B981", icon: "✅" },
      { id: "2", stt: 2, label: "Không / Từ chối", weight: 1, color: "#EF4444", icon: "❌" },
      { id: "3", stt: 3, label: "Làm ngay bây giờ", weight: 1, color: "#3B82F6", icon: "⚡" },
      { id: "4", stt: 4, label: "Xem xét lại sau", weight: 1, color: "#F59E0B", icon: "⏳" },
    ],
  },
  {
    name: "Ai trả tiền hôm nay?",
    icon: "💳",
    entries: [
      { id: "1", stt: 1, label: "Bạn A", weight: 1, color: "#EC4899", icon: "👨" },
      { id: "2", stt: 2, label: "Bạn B", weight: 1, color: "#8B5CF6", icon: "👩" },
      { id: "3", stt: 3, label: "Bạn C", weight: 1, color: "#06B6D4", icon: "🧑" },
      { id: "4", stt: 4, label: "Bạn D", weight: 1, color: "#F97316", icon: "👱" },
      { id: "5", stt: 5, label: "Chia đều", weight: 2, color: "#10B981", icon: "💳" },
    ],
  },
  {
    name: "Con số may mắn (1-10)",
    icon: "🔢",
    entries: Array.from({ length: 10 }, (_, i) => ({
      id: String(i + 1),
      stt: i + 1,
      label: `Số ${i + 1}`,
      weight: 1,
      color: DEFAULT_COLORS[i % DEFAULT_COLORS.length],
      icon: ["1️⃣","2️⃣","3️⃣","4️⃣","5️⃣","6️⃣","7️⃣","8️⃣","9️⃣","🔟"][i],
    })),
  },
  {
    name: "Thật hay Thách",
    icon: "🔥",
    entries: [
      { id: "1", stt: 1, label: "Thật: Kể bí mật", weight: 1, color: "#8338EC", icon: "💬" },
      { id: "2", stt: 2, label: "Thách: Hát 1 bài", weight: 1, color: "#FF006E", icon: "🎤" },
      { id: "3", stt: 3, label: "Thật: Kể kỷ niệm vui", weight: 1, color: "#3A86FF", icon: "🌟" },
      { id: "4", stt: 4, label: "Thách: Nhảy 1 điệu", weight: 1, color: "#FB5607", icon: "💃" },
      { id: "5", stt: 5, label: "Thách: Gọi điện cho ai đó", weight: 1, color: "#FFBE0B", icon: "📞" },
    ],
  },
];

interface HistoryItem {
  id: string;
  stt?: string | number;
  label: string;
  timestamp: string;
  color?: string;
  icon?: string;
}

export interface WinStat {
  label: string;
  icon?: string;
  wins: number;
  lastWin: string;
}

export default function App() {
  const [entries, setEntries] = useState<Entry[]>([
    { id: "1", stt: 1, label: "Phở", weight: 1, color: "#E63946", icon: "🍜" },
    { id: "2", stt: 2, label: "Cơm tấm", weight: 1, color: "#F4A261", icon: "🍚" },
    { id: "3", stt: 3, label: "Bún bò", weight: 1, color: "#2A9D8F", icon: "🍲" },
    { id: "4", stt: 4, label: "Bánh mì", weight: 2, color: "#E9C46A", icon: "🥖" }, // Trọng số 2 -> gấp đôi cơ hội
    { id: "5", stt: 5, label: "Mì Quảng", weight: 1, color: "#264653", icon: "🍜" },
    { id: "6", stt: 6, label: "Bún chả", weight: 1, color: "#8338EC", icon: "🍢" },
  ]);

  const [result, setResult] = useState<Entry | null>(null);
  const [resultIndex, setResultIndex] = useState<number | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showSoundModal, setShowSoundModal] = useState(false);

  // Cấu hình âm thanh Howler
  const [soundConfig, setSoundConfig] = useState<SoundConfig>({
    soundEnabled: true,
    tickType: "mechanical",
    winType: "fanfare",
    bgmType: "none",
    tickVolume: 0.8,
    winVolume: 1.0,
    bgmVolume: 0.5,
  });

  // Tên tệp upload hiển thị
  const [customTickFileName, setCustomTickFileName] = useState<string>("");
  const [customWinFileName, setCustomWinFileName] = useState<string>("");
  const [customBgmFileName, setCustomBgmFileName] = useState<string>("");

  const [duration, setDuration] = useState(5000);
  const [pointerPosition, setPointerPosition] = useState<PointerPosition>("top");
  const [designStyle, setDesignStyle] = useState<WheelDesignStyle>("modern");
  const [removeAfterSpin, setRemoveAfterSpin] = useState(false);
  const [autoRemoveWinner, setAutoRemoveWinner] = useState(false);

  // Nhập liệu mới
  const [newStt, setNewStt] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newIcon, setNewIcon] = useState("🍜");
  const [newWeight, setNewWeight] = useState<number>(1);
  const [selectedColor, setSelectedColor] = useState(DEFAULT_COLORS[0]);

  // Lịch sử quay
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Thống kê trúng thưởng (Lưu trong localStorage)
  const [winStats, setWinStats] = useState<Record<string, WinStat>>(() => {
    try {
      const saved = localStorage.getItem("wheel_win_stats");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [activeTab, setActiveTab] = useState<"items" | "leaderboard" | "presets" | "history">("items");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Trạng thái Toàn màn hình (Fullscreen)
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn("Không thể bật chế độ toàn màn hình:", err);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch((err) => {
          console.warn("Không thể thoát chế độ toàn màn hình:", err);
        });
      }
    }
  };

  // Đồng bộ SoundManager với soundConfig
  useEffect(() => {
    soundManager.updateConfig(soundConfig);
  }, [soundConfig]);

  // Tổng trọng số
  const totalWeight = entries.reduce((s, e) => s + Math.max(0.001, e.weight || 1), 0);

  // Xóa bảng xếp hạng
  const handleClearWinStats = () => {
    if (confirm("Bạn có chắc chắn muốn xóa tất cả dữ liệu thống kê xếp hạng may mắn không?")) {
      setWinStats({});
      localStorage.removeItem("wheel_win_stats");
    }
  };

  // Xử lý khi có kết quả quay
  const handleResult = useCallback(
    (winningEntry: Entry, index: number) => {
      setResult(winningEntry);
      setResultIndex(index);
      setShowResultModal(true);

      // Tự động xóa kết quả khỏi danh sách nếu bật tùy chọn
      if (autoRemoveWinner) {
        setEntries((prev) =>
          prev.filter((item, i) => (winningEntry.id ? item.id !== winningEntry.id : i !== index))
        );
      }

      // Thêm vào lịch sử
      const now = new Date();
      const timeString = now.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      setHistory((prev) => [
        {
          id: Date.now().toString(),
          stt: winningEntry.stt,
          label: winningEntry.label,
          timestamp: timeString,
          color: winningEntry.color,
          icon: winningEntry.icon,
        },
        ...prev,
      ]);

      // Cập nhật số lần trúng thưởng vào localStorage để làm Bảng xếp hạng
      setWinStats((prev) => {
        const key = winningEntry.label.trim();
        const existing = prev[key] || {
          label: winningEntry.label.trim(),
          icon: winningEntry.icon,
          wins: 0,
          lastWin: "",
        };
        const updated = {
          ...prev,
          [key]: {
            label: winningEntry.label.trim(),
            icon: winningEntry.icon || existing.icon,
            wins: existing.wins + 1,
            lastWin: timeString,
          },
        };
        try {
          localStorage.setItem("wheel_win_stats", JSON.stringify(updated));
        } catch (e) {
          console.warn("Lỗi khi lưu bảng xếp hạng vào localStorage:", e);
        }
        return updated;
      });

      // Pháo hoa pháo giấy chúc mừng
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    },
    [autoRemoveWinner]
  );

  // Nhập danh sách từ Excel / CSV
  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        const jsonData = XLSX.utils.sheet_to_json<any>(worksheet, { header: 1 });
        if (!jsonData || jsonData.length === 0) {
          alert("Tệp Excel/CSV rỗng hoặc không đúng định dạng!");
          return;
        }

        const importedEntries: Entry[] = [];
        let startRow = 0;
        let sttCol = -1;
        let labelCol = -1;
        let weightCol = -1;
        let iconCol = -1;
        let colorCol = -1;

        if (Array.isArray(jsonData[0])) {
          const header = (jsonData[0] as any[]).map((col) => String(col || "").toLowerCase().trim());
          header.forEach((colStr, idx) => {
            if (colStr.includes("stt") || colStr.includes("thứ tự") || colStr.includes("số tt") || colStr === "no" || colStr === "no." || colStr === "#" || colStr === "id") {
              sttCol = idx;
              startRow = 1;
            } else if (colStr.includes("tên") || colStr.includes("label") || colStr.includes("lựa chọn") || colStr.includes("nội dung") || colStr.includes("name") || colStr.includes("họ tên")) {
              labelCol = idx;
              startRow = 1;
            } else if (colStr.includes("trọng số") || colStr.includes("weight") || colStr.includes("tỷ lệ") || colStr.includes("cơ hội")) {
              weightCol = idx;
              startRow = 1;
            } else if (colStr.includes("icon") || colStr.includes("emoji") || colStr.includes("biểu tượng")) {
              iconCol = idx;
              startRow = 1;
            } else if (colStr.includes("màu") || colStr.includes("color")) {
              colorCol = idx;
              startRow = 1;
            }
          });
        }

        if (labelCol === -1) {
          labelCol = (sttCol === 0) ? 1 : 0;
        }

        for (let i = startRow; i < jsonData.length; i++) {
          const row = jsonData[i] as any[];
          if (!row || row.length === 0) continue;

          const labelRaw = String(row[labelCol] || "").trim();
          if (!labelRaw) continue;

          let sttVal: string | number | undefined = undefined;
          if (sttCol !== -1 && row[sttCol] !== undefined && row[sttCol] !== null && String(row[sttCol]).trim() !== "") {
            sttVal = String(row[sttCol]).trim();
          } else if (sttCol === -1 && labelCol !== 0 && row[0] !== undefined && row[0] !== null && String(row[0]).trim() !== "") {
            sttVal = String(row[0]).trim();
          } else {
            sttVal = importedEntries.length + 1;
          }

          let weightVal = 1;
          if (weightCol !== -1 && row[weightCol] !== undefined) {
            const parsedW = parseFloat(row[weightCol]);
            if (!isNaN(parsedW) && parsedW > 0) weightVal = parsedW;
          }

          let iconVal: string | undefined = undefined;
          if (iconCol !== -1 && row[iconCol]) {
            iconVal = String(row[iconCol]).trim();
          } else {
            const emojiMatch = labelRaw.match(/^(\p{Extended_Pictographic})/u);
            if (emojiMatch) {
              iconVal = emojiMatch[1];
            }
          }

          let colorVal: string | undefined = undefined;
          if (colorCol !== -1 && row[colorCol]) {
            colorVal = String(row[colorCol]).trim();
          }
          if (!colorVal || !colorVal.startsWith("#")) {
            colorVal = DEFAULT_COLORS[importedEntries.length % DEFAULT_COLORS.length];
          }

          importedEntries.push({
            id: (Date.now() + i).toString(),
            stt: sttVal,
            label: labelRaw,
            weight: weightVal,
            icon: iconVal,
            color: colorVal,
          });
        }

        if (importedEntries.length === 0) {
          alert("Không đọc được lựa chọn nào từ tệp Excel/CSV!");
          return;
        }

        setEntries(importedEntries);
        setResult(null);
      } catch (err) {
        console.error("Lỗi đọc file Excel:", err);
        alert("Không thể đọc tệp Excel/CSV. Vui lòng kiểm tra lại định dạng tệp!");
      }
    };

    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  // Tải tệp mẫu Excel
  const handleDownloadSampleExcel = () => {
    const sampleData = [
      { "Số thứ tự": 1, "Tên lựa chọn": "Phở Bò", "Biểu tượng": "🍜", "Trọng số": 1, "Màu sắc": "#E63946" },
      { "Số thứ tự": 2, "Tên lựa chọn": "Cơm Tấm", "Biểu tượng": "🍚", "Trọng số": 1, "Màu sắc": "#F4A261" },
      { "Số thứ tự": 3, "Tên lựa chọn": "Bún Bò Huế", "Biểu tượng": "🍲", "Trọng số": 1, "Màu sắc": "#2A9D8F" },
      { "Số thứ tự": 4, "Tên lựa chọn": "Bánh Mì Đặc Biệt", "Biểu tượng": "🥖", "Trọng số": 2, "Màu sắc": "#E9C46A" },
      { "Số thứ tự": 5, "Tên lựa chọn": "Mì Quảng", "Biểu tượng": "🍜", "Trọng số": 1, "Màu sắc": "#264653" },
      { "Số thứ tự": 6, "Tên lựa chọn": "Trà Sữa Matcha", "Biểu tượng": "🧋", "Trọng số": 1, "Màu sắc": "#8338EC" },
    ];
    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "MauVongQuay");
    XLSX.writeFile(workbook, "mau_danh_sach_vong_quay.xlsx");
  };

  // Thêm ô mới
  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;

    const newEntry: Entry = {
      id: Date.now().toString(),
      stt: newStt.trim() || (entries.length + 1).toString(),
      label: newLabel.trim(),
      weight: Math.max(1, newWeight),
      color: selectedColor,
      icon: newIcon.trim() || undefined,
    };

    setEntries((prev) => [...prev, newEntry]);
    setNewLabel("");
    setNewStt("");
    setNewWeight(1);
    // Tự động đổi màu ngẫu nhiên tiếp theo
    const nextColorIndex = (entries.length + 1) % DEFAULT_COLORS.length;
    setSelectedColor(DEFAULT_COLORS[nextColorIndex]);
  };

  // Xóa ô
  const handleDeleteEntry = (id?: string, index?: number) => {
    setEntries((prev) => prev.filter((item, i) => (id ? item.id !== id : i !== index)));
  };

  // Cập nhật trọng số của 1 ô
  const handleUpdateWeight = (id: string, delta: number) => {
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id === id || (!item.id && id === item.label)) {
          const newW = Math.max(1, (item.weight || 1) + delta);
          return { ...item, weight: newW };
        }
        return item;
      })
    );
  };

  // Đổi ngẫu nhiên màu cho tất cả các ô
  const handleShuffleColors = () => {
    setEntries((prev) =>
      prev.map((item, i) => ({
        ...item,
        color: DEFAULT_COLORS[i % DEFAULT_COLORS.length],
      }))
    );
  };

  // Nạp danh sách mẫu
  const handleLoadPreset = (presetEntries: Entry[]) => {
    setEntries(
      presetEntries.map((e, i) => ({
        ...e,
        id: Date.now().toString() + i,
      }))
    );
  };

  // Xóa phần thưởng vừa trúng khỏi vòng quay
  const handleRemoveWinner = () => {
    if (resultIndex !== null && resultIndex >= 0 && resultIndex < entries.length) {
      handleDeleteEntry(entries[resultIndex].id, resultIndex);
      setShowResultModal(false);
      setResult(null);
      setResultIndex(null);
    }
  };

  // Tải tệp âm thanh tích tắc tùy chỉnh
  const handleTickFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCustomTickFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          setSoundConfig((prev) => ({
            ...prev,
            tickType: "custom",
            customTickUrl: reader.result as string,
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Tải tệp âm thanh chiến thắng tùy chỉnh
  const handleWinFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCustomWinFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          setSoundConfig((prev) => ({
            ...prev,
            winType: "custom",
            customWinUrl: reader.result as string,
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Tải tệp nhạc nền tùy chỉnh
  const handleBgmFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCustomBgmFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          setSoundConfig((prev) => ({
            ...prev,
            bgmType: "custom",
            customBgmUrl: reader.result as string,
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-rose-500 selection:text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 p-0.5 shadow-lg shadow-rose-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
              </div>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                Vòng Quay May Mắn
              </h1>
              <p className="text-xs text-slate-400 hidden sm:block">
                Quay ngẫu nhiên có trọng số • Tích hợp âm thanh Howler.js tùy chỉnh
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Nút bật/tắt nhanh âm thanh */}
            <button
              onClick={() =>
                setSoundConfig((prev) => ({
                  ...prev,
                  soundEnabled: !prev.soundEnabled,
                }))
              }
              className={`p-2.5 rounded-xl border text-sm font-medium transition-all flex items-center space-x-1.5 ${
                soundConfig.soundEnabled
                  ? "bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700 shadow-sm"
                  : "bg-slate-900 border-slate-800 text-slate-500 hover:bg-slate-800"
              }`}
              title={soundConfig.soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
            >
              {soundConfig.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden md:inline">{soundConfig.soundEnabled ? "Bật âm" : "Tắt âm"}</span>
            </button>

            {/* Nút mở Modal Cài Đặt Âm Thanh chi tiết */}
            <button
              onClick={() => setShowSoundModal(true)}
              className="px-3 py-2 rounded-xl border border-slate-700 bg-gradient-to-r from-rose-900/40 via-purple-900/30 to-slate-800 hover:from-rose-800/60 hover:to-slate-700 text-rose-300 font-semibold text-xs transition flex items-center space-x-1.5 shadow-md cursor-pointer"
            >
              <Sliders className="w-4 h-4 text-rose-400" />
              <span className="hidden sm:inline">Cài đặt âm thanh</span>
            </button>

            {/* Nút Toàn màn hình (Fullscreen) */}
            <button
              onClick={toggleFullscreen}
              className={`p-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center space-x-1.5 cursor-pointer ${
                isFullscreen
                  ? "bg-rose-900/50 border-rose-500 text-rose-200 hover:bg-rose-900/70 shadow-md"
                  : "bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700 shadow-sm"
              }`}
              title={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
            >
              {isFullscreen ? (
                <>
                  <Minimize className="w-4 h-4 text-rose-400" />
                  <span className="hidden md:inline">Thoát toàn màn hình</span>
                </>
              ) : (
                <>
                  <Maximize className="w-4 h-4 text-amber-400" />
                  <span className="hidden md:inline">Toàn màn hình</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cột Trái / Trung tâm: Vòng quay & Kết quả */}
        <section className="lg:col-span-7 flex flex-col items-center">
          {/* Card Bánh xe */}
          <div className="w-full bg-slate-900/60 border border-slate-800/80 rounded-3xl p-4 sm:p-8 flex flex-col items-center shadow-xl relative overflow-hidden backdrop-blur-sm">
            {/* Vòng Quay Component */}
            <Wheel
              entries={entries}
              duration={duration}
              pointerPosition={pointerPosition}
              designStyle={designStyle}
              soundEnabled={soundConfig.soundEnabled}
              onResult={handleResult}
            />

            {/* Thông báo kết quả trực tiếp dưới bánh xe */}
            {result && !showResultModal && (
              <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-rose-900/40 via-amber-900/30 to-slate-900 border border-rose-500/30 text-center animate-fade-in w-full max-w-md shadow-lg">
                <p className="text-xs font-semibold text-rose-300 uppercase tracking-wider">
                  Kết quả mới nhất
                </p>
                <h2 className="text-2xl font-black text-amber-300 mt-0.5">
                  🎉 {result.icon ? `${result.icon} ` : ""}{result.label}
                </h2>
              </div>
            )}

            {/* Cấu hình nhanh thời gian quay, vị trí mũi kim & phong cách thiết kế */}
            <div className="mt-6 pt-4 border-t border-slate-800/80 w-full flex flex-col space-y-4 text-xs text-slate-400">
              {/* Chọn phong cách thiết kế vòng quay */}
              <div className="w-full">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-extrabold text-slate-200 text-xs uppercase tracking-wider flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Phong cách thiết kế vòng quay:</span>
                  </span>
                  <span className="text-[11px] text-amber-400 font-medium hidden sm:inline">
                    {DESIGN_STYLE_DESCRIPTIONS[designStyle].desc}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {(Object.keys(DESIGN_STYLE_DESCRIPTIONS) as WheelDesignStyle[]).map((stKey) => {
                    const st = DESIGN_STYLE_DESCRIPTIONS[stKey];
                    const isSelected = designStyle === stKey;
                    return (
                      <button
                        key={stKey}
                        type="button"
                        onClick={() => setDesignStyle(stKey)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center space-y-1 border ${
                          isSelected
                            ? "bg-gradient-to-r from-rose-600 via-amber-600 to-rose-600 text-white border-rose-400/80 shadow-md shadow-rose-500/20 scale-[1.02]"
                            : "bg-slate-950/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:bg-slate-800/60"
                        }`}
                      >
                        <span className="text-base">{st.icon}</span>
                        <span className="truncate w-full text-center">{st.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/50">
                {/* Chọn thời gian quay */}
                <div className="flex items-center space-x-2">
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>Thời gian quay:</span>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-rose-500"
                  >
                    <option value={3000}>3 giây (Nhanh)</option>
                    <option value={5000}>5 giây (Tiêu chuẩn)</option>
                    <option value={8000}>8 giây (Hồi hộp)</option>
                  </select>
                </div>

                {/* Chọn vị trí mũi kim */}
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-slate-300">Vị trí mũi kim:</span>
                  <div className="inline-flex bg-slate-950 border border-slate-800 rounded-lg p-0.5 space-x-0.5">
                    {(
                      [
                        { id: "top", label: "Đỉnh", icon: "⬆️" },
                        { id: "bottom", label: "Đáy", icon: "⬇️" },
                        { id: "left", label: "Trái", icon: "⬅️" },
                        { id: "right", label: "Phải", icon: "➡️" },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPointerPosition(p.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center space-x-1 ${
                          pointerPosition === p.id
                            ? "bg-rose-600 text-white shadow-sm font-bold"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        }`}
                        title={`Đổi vị trí mũi kim ở ${p.label}`}
                      >
                        <span className="text-xs">{p.icon}</span>
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-800/50">
                <label
                  className="flex items-center space-x-2 cursor-pointer hover:text-slate-200 transition"
                  title="Tự động xóa kết quả vừa trúng thưởng khỏi danh sách ngay lập tức mà không cần xác nhận"
                >
                  <input
                    type="checkbox"
                    checked={autoRemoveWinner}
                    onChange={(e) => setAutoRemoveWinner(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-rose-500 focus:ring-0 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-200">Tự động xóa ô trúng</span>
                </label>

                <button
                  onClick={() => setShowSoundModal(true)}
                  className="text-rose-400 hover:underline text-[11px] font-semibold flex items-center space-x-1"
                >
                  <Music className="w-3 h-3" />
                  <span>Âm thanh ({soundConfig.tickType})</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Cột Phải: Bảng quản lý danh sách ô / Lịch sử / Mẫu sẵn */}
        <section className="lg:col-span-5 w-full flex flex-col space-y-4">
          {/* Tabs Navigation */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-1 grid grid-cols-4 gap-1">
            <button
              onClick={() => setActiveTab("items")}
              className={`py-2 px-1 sm:px-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center space-x-1 ${
                activeTab === "items"
                  ? "bg-rose-600 text-white shadow-md"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <List className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Ô ({entries.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("leaderboard")}
              className={`py-2 px-1 sm:px-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center space-x-1 ${
                activeTab === "leaderboard"
                  ? "bg-rose-600 text-white shadow-md"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Trophy className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />
              <span className="truncate">Xếp hạng</span>
            </button>

            <button
              onClick={() => setActiveTab("presets")}
              className={`py-2 px-1 sm:px-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center space-x-1 ${
                activeTab === "presets"
                  ? "bg-rose-600 text-white shadow-md"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Zap className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Mẫu sẵn</span>
            </button>

            <button
              onClick={() => setActiveTab("history")}
              className={`py-2 px-1 sm:px-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center space-x-1 ${
                activeTab === "history"
                  ? "bg-rose-600 text-white shadow-md"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <History className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Lịch sử</span>
            </button>
          </div>

          {/* TAB 1: Quản lý các ô trong vòng quay */}
          {activeTab === "items" && (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-5 flex flex-col space-y-5">
              {/* Nhập dữ liệu từ Excel & Tải tệp mẫu */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span className="text-xs font-bold text-slate-200">Nhập danh sách từ Excel:</span>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleExcelImport}
                    accept=".xlsx, .xls, .csv"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-sm"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Chọn file Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSampleExcel}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium px-2.5 py-1.5 rounded-xl border border-slate-700 transition flex items-center space-x-1 cursor-pointer"
                    title="Tải tệp mẫu Excel chuẩn định dạng"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    <span>Tải mẫu</span>
                  </button>
                </div>
              </div>

              {/* Form thêm ô mới */}
              <form onSubmit={handleAddEntry} className="flex flex-col space-y-3">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                  <span>Thêm lựa chọn mới</span>
                  <span className="text-[10px] text-slate-400 font-normal">Có biểu tượng Emoji & trọng số</span>
                </label>

                <div className="flex space-x-2">
                  {/* Số thứ tự (STT) */}
                  <input
                    type="text"
                    value={newStt}
                    onChange={(e) => setNewStt(e.target.value)}
                    placeholder="STT"
                    className="w-14 text-center bg-slate-950 border border-slate-800 rounded-xl px-1.5 py-2 text-xs text-amber-300 placeholder-slate-500 focus:outline-none focus:border-rose-500 font-mono font-bold"
                    title="Số thứ tự (STT) - Chữ nhỏ (Tự động gán nếu để trống)"
                  />

                  {/* Ô nhập/chọn Emoji */}
                  <input
                    type="text"
                    value={newIcon}
                    onChange={(e) => setNewIcon(e.target.value)}
                    placeholder="😃"
                    maxLength={4}
                    className="w-12 text-center bg-slate-950 border border-slate-800 rounded-xl px-1 py-2 text-base text-slate-100 focus:outline-none focus:border-rose-500 font-bold"
                    title="Nhập biểu tượng Emoji (Ví dụ: 🍜, 🎁, 🍕...)"
                  />

                  {/* Tên ô (Chữ to) */}
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="Tên lựa chọn (VD: Nguyễn Văn A, Phở...)"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 font-medium placeholder-slate-500 focus:outline-none focus:border-rose-500"
                  />
                  <button
                    type="submit"
                    disabled={!newLabel.trim()}
                    className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-bold transition flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">Thêm</span>
                  </button>
                </div>

                {/* Chọn Emoji nhanh */}
                <div className="flex items-center space-x-1.5 overflow-x-auto py-1 scrollbar-none">
                  <span className="text-[10px] text-slate-400 font-semibold flex-shrink-0">Gợi ý Emoji:</span>
                  {POPULAR_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setNewIcon(emoji)}
                      className={`text-xs px-1.5 py-0.5 rounded-lg border transition-all flex-shrink-0 cursor-pointer ${
                        newIcon === emoji
                          ? "bg-rose-500/20 border-rose-500 scale-110 shadow-sm"
                          : "bg-slate-950/60 border-slate-800 hover:bg-slate-800 hover:border-slate-700"
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {/* Tùy chỉnh trọng số & màu sắc khi thêm */}
                <div className="flex items-center justify-between bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="text-slate-400 font-medium">Trọng số:</span>
                    <button
                      type="button"
                      onClick={() => setNewWeight(Math.max(1, newWeight - 1))}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
                    >
                      -
                    </button>
                    <span className="font-bold text-amber-400 px-1">{newWeight}</span>
                    <button
                      type="button"
                      onClick={() => setNewWeight(newWeight + 1)}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
                    >
                      +
                    </button>
                  </div>

                  {/* Picker màu nhanh */}
                  <div className="flex items-center space-x-1.5 overflow-x-auto py-1">
                    {DEFAULT_COLORS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                          selectedColor === c ? "scale-125 border-white ring-2 ring-rose-500" : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </form>

              {/* Danh sách các ô hiện có */}
              <div className="flex flex-col space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400 pb-1">
                  <span>Danh sách ô ({entries.length})</span>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleShuffleColors}
                      className="hover:text-slate-200 flex items-center space-x-1 cursor-pointer"
                      title="Đổi màu ngẫu nhiên"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Đổi màu</span>
                    </button>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto pr-1 space-y-2">
                  {entries.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-sm italic">
                      Chưa có ô nào. Hãy thêm lựa chọn bên trên!
                    </div>
                  ) : (
                    entries.map((entry, idx) => {
                      const weight = entry.weight || 1;
                      const chance = totalWeight > 0 ? ((weight / totalWeight) * 100).toFixed(1) : "0";

                      return (
                        <div
                          key={entry.id || idx}
                          className="flex items-center justify-between bg-slate-950/80 border border-slate-800/80 rounded-2xl p-2.5 transition-all hover:border-slate-700"
                        >
                          <div className="flex items-center space-x-3 min-w-0">
                            {/* Chấm màu & Icon đại diện */}
                            <div
                              className="w-8 h-8 rounded-xl flex items-center justify-center text-base shadow-sm border border-white/20 font-bold flex-shrink-0"
                              style={{ backgroundColor: entry.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length] }}
                            >
                              {entry.icon || "✨"}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center space-x-1.5 min-w-0">
                                {entry.stt !== undefined && entry.stt !== "" && (
                                  <span className="text-[10px] bg-slate-800 text-amber-300 font-mono font-bold px-1.5 py-0.5 rounded border border-slate-700/80 flex-shrink-0" title="Số thứ tự">
                                    #{entry.stt}
                                  </span>
                                )}
                                <p className="text-sm font-bold text-slate-100 truncate">
                                  {entry.icon ? `${entry.icon} ${entry.label}` : entry.label}
                                </p>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Trọng số: <span className="font-bold text-amber-400">{weight}</span> ({chance}%)
                              </p>
                            </div>
                          </div>

                          {/* Điều khiển Trọng số + Nút xóa */}
                          <div className="flex items-center space-x-1.5 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => handleUpdateWeight(entry.id || entry.label, -1)}
                              disabled={weight <= 1}
                              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 font-bold text-xs flex items-center justify-center"
                              title="Giảm trọng số"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateWeight(entry.id || entry.label, 1)}
                              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center"
                              title="Tăng trọng số"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEntry(entry.id, idx)}
                              className="w-7 h-7 rounded-lg hover:bg-rose-900/50 text-slate-500 hover:text-rose-400 flex items-center justify-center transition-colors ml-1"
                              title="Xóa ô này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Bảng Xếp Hạng Lựa Chọn May Mắn */}
          {activeTab === "leaderboard" && (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-5 flex flex-col space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center space-x-2">
                  <Trophy className="w-5 h-5 text-amber-400 animate-pulse" />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-100">Bảng Xếp Hạng Ô May Mắn</h3>
                    <p className="text-[11px] text-slate-400">
                      Thống kê số lần trúng thưởng tự động lưu trong localStorage
                    </p>
                  </div>
                </div>

                {Object.keys(winStats).length > 0 && (
                  <button
                    onClick={handleClearWinStats}
                    className="text-xs text-rose-400 hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Xóa bảng</span>
                  </button>
                )}
              </div>

              {(() => {
                const statsArray = (Object.values(winStats) as WinStat[]).sort((a, b) => b.wins - a.wins);
                const totalWins = statsArray.reduce((acc, curr) => acc + curr.wins, 0);

                if (statsArray.length === 0) {
                  return (
                    <div className="text-center py-12 flex flex-col items-center justify-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                        <Crown className="w-6 h-6" />
                      </div>
                      <p className="text-slate-400 text-xs italic max-w-xs">
                        Chưa có dữ liệu trúng thưởng. Hãy bắt đầu quay bánh xe để tạo bảng xếp hạng ô may mắn nhất!
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {statsArray.map((stat, idx) => {
                      const percentage = totalWins > 0 ? ((stat.wins / totalWins) * 100).toFixed(1) : "0";

                      let rankBadge = null;
                      let itemBg = "bg-slate-950/80 border-slate-800/80";
                      if (idx === 0) {
                        rankBadge = (
                          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 font-black text-xs flex items-center justify-center shadow-md shadow-amber-500/20">
                            🥇
                          </div>
                        );
                        itemBg = "bg-gradient-to-r from-amber-950/40 via-slate-950 to-slate-950 border-amber-500/40";
                      } else if (idx === 1) {
                        rankBadge = (
                          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-slate-300 to-slate-100 text-slate-950 font-black text-xs flex items-center justify-center shadow-md">
                            🥈
                          </div>
                        );
                        itemBg = "bg-gradient-to-r from-slate-800/40 via-slate-950 to-slate-950 border-slate-600/40";
                      } else if (idx === 2) {
                        rankBadge = (
                          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-amber-700 to-orange-500 text-white font-black text-xs flex items-center justify-center shadow-md">
                            🥉
                          </div>
                        );
                        itemBg = "bg-gradient-to-r from-orange-950/30 via-slate-950 to-slate-950 border-orange-500/30";
                      } else {
                        rankBadge = (
                          <div className="w-7 h-7 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs flex items-center justify-center">
                            #{idx + 1}
                          </div>
                        );
                      }

                      return (
                        <div
                          key={stat.label}
                          className={`p-3 rounded-2xl border transition-all ${itemBg}`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center space-x-2.5">
                              {rankBadge}
                              <div className="flex items-center space-x-1.5">
                                <span className="text-base">{stat.icon || "🎯"}</span>
                                <span className="font-extrabold text-sm text-slate-100">{stat.label}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-sm font-black text-amber-400">{stat.wins} lần</span>
                              <span className="text-[10px] text-slate-400 ml-1.5">({percentage}%)</span>
                            </div>
                          </div>

                          {/* Win progress bar */}
                          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-amber-500 to-rose-500 h-1.5 rounded-full transition-all duration-500"
                              style={{ width: `${Math.max(4, parseFloat(percentage))}%` }}
                            />
                          </div>

                          {stat.lastWin && (
                            <p className="text-[10px] text-slate-500 text-right mt-1">
                              Trúng gần nhất: {stat.lastWin}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 3: Danh sách mẫu có sẵn */}
          {activeTab === "presets" && (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-5 flex flex-col space-y-4">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Chọn danh sách mẫu nhanh
              </h3>
              <div className="space-y-3">
                {PRESETS.map((preset, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-3.5 flex items-center justify-between hover:border-rose-500/50 transition-all group"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{preset.icon}</span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-100 group-hover:text-rose-400 transition-colors">
                          {preset.name}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {preset.entries.length} lựa chọn • Ví dụ: {preset.entries.slice(0, 3).map(e => e.label).join(", ")}...
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleLoadPreset(preset.entries)}
                      className="bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-bold px-3 py-2 rounded-xl transition flex items-center space-x-1 cursor-pointer"
                    >
                      <span>Sử dụng</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: Lịch sử quay */}
          {activeTab === "history" && (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-5 flex flex-col space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Lịch sử kết quả ({history.length})
                </h3>
                {history.length > 0 && (
                  <button
                    onClick={() => setHistory([])}
                    className="text-xs text-rose-400 hover:underline flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Xóa lịch sử</span>
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-sm italic">
                  Chưa có lượt quay nào. Hãy bấm "QUAY" trên vòng quay!
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-3 flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <span className="text-lg flex-shrink-0">{item.icon || "🏆"}</span>
                        {item.stt !== undefined && item.stt !== "" && (
                          <span className="text-[10px] bg-slate-800 text-amber-300 font-mono font-bold px-1.5 py-0.5 rounded border border-slate-700/80 flex-shrink-0" title="Số thứ tự">
                            #{item.stt}
                          </span>
                        )}
                        <span className="text-sm font-bold text-slate-100 truncate">
                          {item.icon ? `${item.icon} ${item.label}` : item.label}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 font-mono">{item.timestamp}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Modal Cài Đặt Âm Thanh (Howler.js Audio Settings) */}
      {showSoundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative flex flex-col space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                  <Music className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-white">Tùy Chỉnh Âm Thanh (Howler.js)</h3>
                  <p className="text-xs text-slate-400">Chọn mẫu âm thanh có sẵn hoặc tải tệp .mp3/.wav từ máy</p>
                </div>
              </div>
              <button
                onClick={() => setShowSoundModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Bật/tắt âm master */}
            <div className="flex items-center justify-between bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
              <div className="flex items-center space-x-3">
                <BellRing className="w-5 h-5 text-amber-400" />
                <div>
                  <p className="text-sm font-bold text-white">Âm thanh ứng dụng</p>
                  <p className="text-xs text-slate-400">Bật hoặc tắt tất cả hiệu ứng tiếng</p>
                </div>
              </div>
              <button
                onClick={() =>
                  setSoundConfig((prev) => ({
                    ...prev,
                    soundEnabled: !prev.soundEnabled,
                  }))
                }
                className={`w-12 h-6 rounded-full transition-colors relative ${
                  soundConfig.soundEnabled ? "bg-rose-600" : "bg-slate-800"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform transform absolute top-0.5 left-0.5 ${
                    soundConfig.soundEnabled ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* SECTION 1: Tiếng Tích Tắc khi quay (Tick Sound) */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Volume2 className="w-4 h-4" />
                  <span>1. Tiếng tích tắc qua từng ô (Tick)</span>
                </label>
                <button
                  type="button"
                  onClick={() => soundManager.playTick()}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center space-x-1 cursor-pointer"
                >
                  <Play className="w-3 h-3 text-emerald-400 fill-emerald-400" />
                  <span>Nghe thử</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: "mechanical", name: "⚙️ Cơ học (Mặc định)" },
                  { id: "woodblock", name: "🪵 Phách gỗ (Woodblock)" },
                  { id: "digital", name: "📻 Bíp kỹ thuật số" },
                  { id: "retro", name: "🕹️ Game 8-bit" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSoundConfig((prev) => ({ ...prev, tickType: item.id as TickType }))
                    }
                    className={`p-2.5 rounded-xl border text-left font-medium transition ${
                      soundConfig.tickType === item.id
                        ? "bg-rose-950/40 border-rose-500 text-white shadow"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>

              {/* Tải tệp tùy chỉnh */}
              <div className="pt-1">
                <label className="flex items-center justify-between p-2.5 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 hover:bg-slate-900 cursor-pointer text-xs">
                  <div className="flex items-center space-x-2 text-slate-300">
                    <Upload className="w-4 h-4 text-rose-400" />
                    <span>{customTickFileName ? `Tệp: ${customTickFileName}` : "Tải tệp .mp3/.wav tùy chỉnh"}</span>
                  </div>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleTickFileUpload}
                    className="hidden"
                  />
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-1 rounded">Chọn tệp</span>
                </label>
              </div>

              {/* Âm lượng Tick */}
              <div className="flex items-center space-x-3 text-xs pt-1">
                <span className="text-slate-400 w-16">Âm lượng:</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={soundConfig.tickVolume}
                  onChange={(e) =>
                    setSoundConfig((prev) => ({ ...prev, tickVolume: parseFloat(e.target.value) }))
                  }
                  className="flex-1 accent-rose-500 cursor-pointer"
                />
                <span className="text-slate-300 font-mono w-8 text-right">
                  {Math.round(soundConfig.tickVolume * 100)}%
                </span>
              </div>
            </div>

            {/* SECTION 2: Tiếng Chuông Trúng Thưởng (Win Sound) */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Award className="w-4 h-4" />
                  <span>2. Tiếng mừng chiến thắng (Win Chime)</span>
                </label>
                <button
                  type="button"
                  onClick={() => soundManager.playWin()}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center space-x-1 cursor-pointer"
                >
                  <Play className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span>Nghe thử</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: "fanfare", name: "🎺 Kèn Fanfare & Chuông" },
                  { id: "jackpot", name: "🎰 Casino Jackpot" },
                  { id: "magic", name: "🪄 Chuông Ma Thuật" },
                  { id: "arcade", name: "👾 Arcade Victory" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSoundConfig((prev) => ({ ...prev, winType: item.id as WinType }))
                    }
                    className={`p-2.5 rounded-xl border text-left font-medium transition ${
                      soundConfig.winType === item.id
                        ? "bg-amber-950/40 border-amber-500 text-white shadow"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>

              {/* Tải tệp tùy chỉnh Win */}
              <div className="pt-1">
                <label className="flex items-center justify-between p-2.5 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 hover:bg-slate-900 cursor-pointer text-xs">
                  <div className="flex items-center space-x-2 text-slate-300">
                    <Upload className="w-4 h-4 text-amber-400" />
                    <span>{customWinFileName ? `Tệp: ${customWinFileName}` : "Tải tệp .mp3/.wav chiến thắng"}</span>
                  </div>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleWinFileUpload}
                    className="hidden"
                  />
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-1 rounded">Chọn tệp</span>
                </label>
              </div>

              {/* Âm lượng Win */}
              <div className="flex items-center space-x-3 text-xs pt-1">
                <span className="text-slate-400 w-16">Âm lượng:</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={soundConfig.winVolume}
                  onChange={(e) =>
                    setSoundConfig((prev) => ({ ...prev, winVolume: parseFloat(e.target.value) }))
                  }
                  className="flex-1 accent-amber-500 cursor-pointer"
                />
                <span className="text-slate-300 font-mono w-8 text-right">
                  {Math.round(soundConfig.winVolume * 100)}%
                </span>
              </div>
            </div>

            {/* SECTION 3: Nhạc nền khi quay (BGM) */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Music className="w-4 h-4" />
                  <span>3. Nhạc nền trong lúc quay (BGM)</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: "none", name: "🔇 Tắt nhạc nền" },
                  { id: "suspense", name: "🥁 Nhạc hồi hộp kịch tính" },
                  { id: "lively", name: "🎺 Nhạc vui nhộn Carnival" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSoundConfig((prev) => ({ ...prev, bgmType: item.id as BgmType }))
                    }
                    className={`p-2.5 rounded-xl border text-left font-medium transition ${
                      soundConfig.bgmType === item.id
                        ? "bg-indigo-950/40 border-indigo-500 text-white shadow"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>

              {/* Tải tệp BGM tùy chỉnh */}
              <div className="pt-1">
                <label className="flex items-center justify-between p-2.5 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 hover:bg-slate-900 cursor-pointer text-xs">
                  <div className="flex items-center space-x-2 text-slate-300">
                    <Upload className="w-4 h-4 text-indigo-400" />
                    <span>{customBgmFileName ? `Tệp: ${customBgmFileName}` : "Tải tệp nhạc nền .mp3 tùy chỉnh"}</span>
                  </div>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleBgmFileUpload}
                    className="hidden"
                  />
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-1 rounded">Chọn tệp</span>
                </label>
              </div>

              {/* Âm lượng BGM */}
              {soundConfig.bgmType !== "none" && (
                <div className="flex items-center space-x-3 text-xs pt-1">
                  <span className="text-slate-400 w-16">Âm lượng:</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={soundConfig.bgmVolume}
                    onChange={(e) =>
                      setSoundConfig((prev) => ({ ...prev, bgmVolume: parseFloat(e.target.value) }))
                    }
                    className="flex-1 accent-indigo-500 cursor-pointer"
                  />
                  <span className="text-slate-300 font-mono w-8 text-right">
                    {Math.round(soundConfig.bgmVolume * 100)}%
                  </span>
                </div>
              )}
            </div>

            {/* Nút hoàn tất */}
            <button
              onClick={() => setShowSoundModal(false)}
              className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-3 rounded-2xl shadow-lg transition cursor-pointer text-sm"
            >
              Lưu & Đóng Cài Đặt
            </button>
          </div>
        </div>
      )}

      {/* Modal chúc mừng kết quả */}
      {showResultModal && result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-amber-500/40 rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl relative overflow-hidden transform animate-scale-up">
            {/* Background Glow */}
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

            <div className="w-16 h-16 bg-gradient-to-tr from-amber-400 to-rose-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/30 animate-bounce text-3xl">
              {result.icon || <Award className="w-8 h-8 text-slate-950" />}
            </div>

            <p className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-1">
              🎉 CHÚC MỪNG BẠN ĐÃ TRÚNG
            </p>

            {result.stt !== undefined && result.stt !== "" && (
              <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-300 mt-1 mb-1">
                <span>Số thứ tự:</span>
                <span className="font-mono text-amber-400 font-extrabold">#{result.stt}</span>
              </div>
            )}

            <h3 className="text-3xl font-black text-white my-2 break-words">
              {result.icon ? `${result.icon} ` : ""}{result.label}
            </h3>

            <p className="text-xs text-slate-400 mb-6">
              Trọng số: <span className="font-bold text-slate-200">{result.weight || 1}</span>
            </p>

            <div className="flex flex-col space-y-2">
              <button
                onClick={() => setShowResultModal(false)}
                className="w-full bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold py-3 rounded-2xl shadow-lg transition transform active:scale-95 cursor-pointer"
              >
                Tuyệt vời!
              </button>

              {autoRemoveWinner ? (
                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs py-2 px-3 rounded-xl flex items-center justify-center space-x-1.5 font-medium mt-1">
                  <Check className="w-4 h-4 text-rose-400" />
                  <span>Đã tự động xóa ô này khỏi danh sách!</span>
                </div>
              ) : (
                removeAfterSpin && (
                  <button
                    onClick={handleRemoveWinner}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2.5 rounded-2xl text-xs transition cursor-pointer"
                  >
                    Xóa "{result.label}" khỏi vòng quay
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
