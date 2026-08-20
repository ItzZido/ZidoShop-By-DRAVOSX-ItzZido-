import React from 'react';
import { X, Keyboard } from 'lucide-react';

export const ShortcutsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const shortcutGroups = [
    {
      title: 'Tools (الأدوات)',
      items: [
        { key: 'V', desc: 'Move & Select Tool (أداة التحريك والتحديد)' },
        { key: 'M', desc: 'Rectangular Marquee Tool (تحديد مستطيل)' },
        { key: 'Shift + M', desc: 'Elliptical Marquee Tool (تحديد بيضاوي)' },
        { key: 'L', desc: 'Lasso Tool (تحديد حر)' },
        { key: 'Shift + L', desc: 'Polygonal Lasso Tool (تحديد مضلع)' },
        { key: 'W', desc: 'Magic Wand Tool (العصا السحرية)' },
        { key: 'B', desc: 'Brush Tool (الفرشاة)' },
        { key: 'E', desc: 'Eraser Tool (الممحاة)' },
        { key: 'G', desc: 'Paint Bucket Tool (دلو الطلاء)' },
        { key: 'Shift + G', desc: 'Gradient Tool (التدرج اللوني)' },
        { key: 'T', desc: 'Horizontal Type Tool (أداة النص)' },
        { key: 'Ctrl + T', desc: 'Free Transform Tool (التحويل الحر)' },
        { key: 'I', desc: 'Eyedropper Tool (القطارة)' },
        { key: 'H / Space', desc: 'Hand / Pan Tool (تحريك مساحة العمل)' },
        { key: 'Z', desc: 'Zoom Tool (العدسة)' },
      ],
    },
    {
      title: 'Layers & History (الطبقات والتراجع)',
      items: [
        { key: 'Ctrl + Z', desc: 'Undo step (تراجع خطوة)' },
        { key: 'Ctrl + Y / Ctrl+Shift+Z', desc: 'Redo step (إعادة خطوة)' },
        { key: 'Ctrl + Shift + N', desc: 'New Layer (طبقة جديدة)' },
        { key: 'Ctrl + J', desc: 'Duplicate Layer (مضاعفة الطبقة)' },
        { key: 'Ctrl + E', desc: 'Merge Down (دمج مع الطبقة السفلى)' },
        { key: 'Delete / Backspace', desc: 'Delete Layer or Clear Selection' },
      ],
    },
    {
      title: 'Selection & View (التحديد والعرض)',
      items: [
        { key: 'Ctrl + A', desc: 'Select All (تحديد الكل)' },
        { key: 'Ctrl + D', desc: 'Deselect (إلغاء التحديد)' },
        { key: 'Ctrl + Shift + I', desc: 'Invert Selection (عكس التحديد)' },
        { key: 'Ctrl + +', desc: 'Zoom In (تكبير)' },
        { key: 'Ctrl + -', desc: 'Zoom Out (تصغير)' },
        { key: 'Ctrl + 0', desc: 'Fit Canvas on Screen (ملاءمة الشاشة)' },
        { key: 'Ctrl + 1', desc: '100% Actual Size (الحجم الفعلي)' },
        { key: 'Ctrl + R', desc: 'Toggle Rulers (إظهار/إخفاء المساطر)' },
        { key: 'X', desc: 'Swap Foreground & Background Color' },
        { key: 'D', desc: 'Reset Default Colors (Black & White)' },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none">
      <div className="bg-[#1e1e1e] border border-[#333333] rounded-md shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col text-[#e0e0e0] animate-in fade-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#333333] bg-[#252525]">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#0078d4]" />
            <h2 className="font-medium text-base text-white">Keyboard Shortcuts (اختصارات لوحة المفاتيح)</h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#999999] hover:text-white p-1 rounded hover:bg-[#333333] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 p-5 overflow-y-auto max-h-[70vh] bg-[#1e1e1e]">
          {shortcutGroups.map((group) => (
            <div key={group.title} className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0078d4] pb-1 border-b border-[#333333]">
                {group.title}
              </h3>
              <div className="flex flex-col gap-1.5">
                {group.items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-start justify-between gap-2 p-1.5 rounded bg-[#252525] border border-[#333333] text-xs"
                  >
                    <span className="text-[#cccccc] text-[11px] leading-snug">{item.desc}</span>
                    <kbd className="px-1.5 py-0.5 font-mono text-[10px] bg-[#1a1a1a] border border-[#444444] rounded text-[#0078d4] font-bold shrink-0">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 py-3 border-t border-[#333333] bg-[#252525]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-white bg-[#0078d4] hover:bg-[#106ebe] rounded transition shadow-xs"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
