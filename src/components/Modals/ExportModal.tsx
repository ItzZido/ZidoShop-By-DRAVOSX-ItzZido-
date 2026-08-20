import React, { useState, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { compositeLayers } from '../../utils/imageUtils';
import { X, Download, FileImage } from 'lucide-react';

export const ExportModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { document: doc, layers } = useEditorStore();
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [quality, setQuality] = useState(92);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [exportWidth, setExportWidth] = useState(doc.width);
  const [exportHeight, setExportHeight] = useState(doc.height);

  useEffect(() => {
    if (!isOpen) return;
    setExportWidth(doc.width);
    setExportHeight(doc.height);

    const comp = compositeLayers(layers, doc.width, doc.height, doc.backgroundColor);
    const url = comp.toDataURL(`image/${format}`, quality / 100);
    setPreviewUrl(url);
  }, [isOpen, format, quality, doc, layers]);

  if (!isOpen) return null;

  const handleDownload = () => {
    const comp = compositeLayers(layers, doc.width, doc.height, doc.backgroundColor);

    let finalCanvas = comp;
    if (exportWidth !== doc.width || exportHeight !== doc.height) {
      const resized = document.createElement('canvas');
      resized.width = exportWidth;
      resized.height = exportHeight;
      const ctx = resized.getContext('2d');
      ctx?.drawImage(comp, 0, 0, exportWidth, exportHeight);
      finalCanvas = resized;
    }

    const mime = `image/${format}`;
    const dataUrl = finalCanvas.toDataURL(mime, quality / 100);

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${doc.name || 'Zitoshop_Export'}.${format === 'jpeg' ? 'jpg' : format}`;
    a.click();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none">
      <div className="bg-[#1e1e1e] border border-[#333333] rounded-md shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col text-[#e0e0e0] animate-in fade-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#333333] bg-[#252525]">
          <div className="flex items-center gap-2">
            <FileImage className="w-4 h-4 text-[#0078d4]" />
            <h2 className="font-medium text-base text-white">Export Image</h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#999999] hover:text-white p-1 rounded hover:bg-[#333333] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 overflow-y-auto max-h-[75vh] bg-[#1e1e1e]">
          {/* Left Column: Live Preview */}
          <div className="flex flex-col items-center justify-center bg-[#111111] border border-[#333333] rounded p-4 min-h-[260px] overflow-hidden">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Export preview"
                className="max-h-[220px] max-w-full object-contain rounded-xs shadow-md border border-[#333333]"
              />
            ) : (
              <div className="text-xs text-[#777777]">Generating preview...</div>
            )}
            <div className="mt-3 text-[11px] text-[#999999] font-mono">
              {exportWidth} × {exportHeight} px • {format.toUpperCase()}
            </div>
          </div>

          {/* Right Column: Settings */}
          <div className="flex flex-col gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#999999] uppercase tracking-wider mb-2">
                File Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`py-1.5 text-xs font-bold uppercase rounded border transition ${
                      format === fmt
                        ? 'bg-[#0078d4] border-[#0078d4] text-white'
                        : 'bg-[#2a2a2a] border-[#333333] text-[#cccccc] hover:bg-[#333333]'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {format !== 'png' && (
              <div>
                <div className="flex justify-between text-xs text-[#cccccc] mb-1">
                  <span>Quality</span>
                  <span className="font-mono text-[#0078d4]">{quality}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-[#0078d4] h-1 bg-[#333333] rounded cursor-pointer"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="block text-xs text-[#cccccc] mb-1">Output Width</label>
                <input
                  type="number"
                  value={exportWidth}
                  onChange={(e) => setExportWidth(Math.max(16, Number(e.target.value)))}
                  className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-3 py-1.5 text-xs font-mono text-white focus:outline-hidden focus:border-[#0078d4]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#cccccc] mb-1">Output Height</label>
                <input
                  type="number"
                  value={exportHeight}
                  onChange={(e) => setExportHeight(Math.max(16, Number(e.target.value)))}
                  className="w-full bg-[#2a2a2a] border border-[#333333] rounded px-3 py-1.5 text-xs font-mono text-white focus:outline-hidden focus:border-[#0078d4]"
                />
              </div>
            </div>

            <div className="text-[11px] text-[#999999] bg-[#252525] p-2.5 rounded border border-[#333333]">
              {format === 'png'
                ? 'PNG supports transparent backgrounds and lossless high definition raster graphics.'
                : format === 'webp'
                ? 'WebP offers superior modern compression with compact file sizes.'
                : 'JPEG is ideal for standard photographs and complex multi-tone compositions.'}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3 border-t border-[#333333] bg-[#252525]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs text-[#cccccc] hover:text-white rounded border border-[#333333] hover:bg-[#333333] transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-[#0078d4] hover:bg-[#106ebe] rounded transition shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Save to Device
          </button>
        </div>
      </div>
    </div>
  );
};
