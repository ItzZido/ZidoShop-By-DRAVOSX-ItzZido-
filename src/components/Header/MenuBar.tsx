import React, { useState, useRef, useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { useHistoryStore } from '../../store/historyStore';
import { exportZitoFile } from '../../utils/storageUtils';
import { ZitoshopLogo } from '../../assets/ZitoshopLogo';
import {
  FilePlus,
  FolderOpen,
  Save,
  Download,
  Undo2,
  Redo2,
  Trash2,
  Copy,
  Layers as LayersIcon,
  Type,
  Keyboard,
} from 'lucide-react';

interface MenuBarProps {
  onOpenNewDoc: () => void;
  onOpenExport: () => void;
  onOpenShortcuts: () => void;
}

export const MenuBar: React.FC<MenuBarProps> = ({
  onOpenNewDoc,
  onOpenExport,
  onOpenShortcuts,
}) => {
  const {
    document: doc,
    layers,
    activeLayerId,
    guides,
    ui,
    toggleRulers,
    toggleGrid,
    toggleGuides,
    toggleSnapToGuides,
    resetView,
    fitToScreen,
    addLayer,
    duplicateLayer,
    removeLayer,
    mergeDownLayer,
    flattenLayers,
    clearSelection,
    invertSelection,
    setDocument,
  } = useEditorStore();

  const { undo, redo, past, future } = useHistoryStore();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = () => setOpenMenu(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const handleMenuClick = (e: React.MouseEvent, menuName: string) => {
    e.stopPropagation();
    setOpenMenu(openMenu === menuName ? null : menuName);
  };

  const handleOpenImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        useEditorStore.getState().addRasterImageLayer(img, file.name.replace(/\.[^/.]+$/, ''));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleOpenProjectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.app === 'Zitoshop' && json.document) {
          const { deserializeLayers } = await import('../../utils/storageUtils');
          const loadedLayers = await deserializeLayers(json.layers);
          setDocument(json.document);
          useEditorStore.setState({
            layers: loadedLayers,
            activeLayerId: loadedLayers[0]?.id || null,
            guides: json.guides || [],
          });
        }
      } catch (err) {
        console.error('Failed to parse .zito project', err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleUndo = () => {
    const restored = undo();
    if (restored) {
      import('../../utils/storageUtils').then(({ deserializeLayers }) => {
        deserializeLayers(restored.layersSnapshot).then((restoredLayers) => {
          useEditorStore.getState().restoreSnapshotState(
            restoredLayers,
            restored.activeLayerId,
            restored.selectionSnapshot
          );
        });
      });
    }
  };

  const handleRedo = () => {
    const restored = redo();
    if (restored) {
      import('../../utils/storageUtils').then(({ deserializeLayers }) => {
        deserializeLayers(restored.layersSnapshot).then((restoredLayers) => {
          useEditorStore.getState().restoreSnapshotState(
            restoredLayers,
            restored.activeLayerId,
            restored.selectionSnapshot
          );
        });
      });
    }
  };

  return (
    <header className="h-8 bg-[#1e1e1e] border-b border-[#333333] flex items-center justify-between px-3 text-[12px] select-none z-30 shrink-0">
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={handleOpenImageFile}
      />
      <input
        ref={projectInputRef}
        type="file"
        accept=".zito,application/json"
        className="hidden"
        onChange={handleOpenProjectFile}
      />

      {/* Left section: Logo and Menus */}
      <div className="flex items-center gap-3">
        <ZitoshopLogo size={20} className="mr-1" />

        {/* Menu Buttons */}
        <div className="flex items-center gap-0.5 text-[#999999]">
          {/* File Menu */}
          <div className="relative">
            <button
              onClick={(e) => handleMenuClick(e, 'file')}
              className={`px-2 py-0.5 rounded transition ${
                openMenu === 'file' ? 'bg-[#333333] text-white' : 'hover:text-[#e0e0e0] hover:bg-[#2a2a2a]'
              }`}
            >
              File
            </button>
            {openMenu === 'file' && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-1 w-56 bg-[#252525] border border-[#333333] rounded shadow-2xl py-1 z-50 text-[#e0e0e0]"
              >
                <button
                  onClick={() => {
                    onOpenNewDoc();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <FilePlus className="w-3.5 h-3.5" /> New Document...
                  </span>
                  <span className="text-[10px] text-[#888888]">Ctrl+N</span>
                </button>
                <button
                  onClick={() => {
                    fileInputRef.current?.click();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <FolderOpen className="w-3.5 h-3.5" /> Open Image...
                  </span>
                  <span className="text-[10px] text-[#888888]">Ctrl+O</span>
                </button>
                <button
                  onClick={() => {
                    projectInputRef.current?.click();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center gap-2 transition"
                >
                  <FolderOpen className="w-3.5 h-3.5" /> Open Project (.zito)...
                </button>
                <div className="h-px bg-[#333333] my-1" />
                <button
                  onClick={() => {
                    exportZitoFile(doc, layers, guides);
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Save className="w-3.5 h-3.5" /> Save Project (.zito)
                  </span>
                  <span className="text-[10px] text-[#888888]">Ctrl+S</span>
                </button>
                <button
                  onClick={() => {
                    onOpenExport();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Download className="w-3.5 h-3.5" /> Export As (PNG, JPG, WebP)...
                  </span>
                  <span className="text-[10px] text-[#888888]">Ctrl+Shift+S</span>
                </button>
              </div>
            )}
          </div>

          {/* Edit Menu */}
          <div className="relative">
            <button
              onClick={(e) => handleMenuClick(e, 'edit')}
              className={`px-2 py-0.5 rounded transition ${
                openMenu === 'edit' ? 'bg-[#333333] text-white' : 'hover:text-[#e0e0e0] hover:bg-[#2a2a2a]'
              }`}
            >
              Edit
            </button>
            {openMenu === 'edit' && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-1 w-56 bg-[#252525] border border-[#333333] rounded shadow-2xl py-1 z-50 text-[#e0e0e0]"
              >
                <button
                  disabled={past.length <= 1}
                  onClick={() => {
                    handleUndo();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white disabled:opacity-30 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Undo2 className="w-3.5 h-3.5" /> Undo
                  </span>
                  <span className="text-[10px] text-[#888888]">Ctrl+Z</span>
                </button>
                <button
                  disabled={future.length === 0}
                  onClick={() => {
                    handleRedo();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white disabled:opacity-30 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Redo2 className="w-3.5 h-3.5" /> Redo
                  </span>
                  <span className="text-[10px] text-[#888888]">Ctrl+Y</span>
                </button>
                <div className="h-px bg-[#333333] my-1" />
                <button
                  onClick={() => {
                    clearSelection(true);
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>Deselect</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+D</span>
                </button>
                <button
                  onClick={() => {
                    invertSelection();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>Invert Selection</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+Shift+I</span>
                </button>
              </div>
            )}
          </div>

          {/* Image Menu */}
          <div className="relative">
            <button
              onClick={(e) => handleMenuClick(e, 'image')}
              className={`px-2 py-0.5 rounded transition ${
                openMenu === 'image' ? 'bg-[#333333] text-white' : 'hover:text-[#e0e0e0] hover:bg-[#2a2a2a]'
              }`}
            >
              Image
            </button>
            {openMenu === 'image' && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-1 w-56 bg-[#252525] border border-[#333333] rounded shadow-2xl py-1 z-50 text-[#e0e0e0]"
              >
                <div className="px-3 py-1.5 text-[11px] text-[#888888] font-medium border-b border-[#333333]">
                  Color Mode: RGB (8 Bit)
                </div>
                <button
                  onClick={() => {
                    const st = useEditorStore.getState();
                    if (st.activeLayerId) {
                      const layer = st.layers.find((l) => l.id === st.activeLayerId);
                      if (layer) {
                        st.updateLayer(layer.id, { rotation: ((layer.rotation || 0) + 90) % 360 }, true, 'Rotate Layer 90° CW');
                      }
                    }
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white transition"
                >
                  Rotate Layer 90° CW
                </button>
                <button
                  onClick={() => {
                    const st = useEditorStore.getState();
                    if (st.activeLayerId) {
                      const layer = st.layers.find((l) => l.id === st.activeLayerId);
                      if (layer) {
                        st.updateLayer(layer.id, { rotation: ((layer.rotation || 0) - 90 + 360) % 360 }, true, 'Rotate Layer 90° CCW');
                      }
                    }
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white transition"
                >
                  Rotate Layer 90° CCW
                </button>
                <button
                  onClick={() => {
                    const st = useEditorStore.getState();
                    if (st.activeLayerId) {
                      const layer = st.layers.find((l) => l.id === st.activeLayerId);
                      if (layer && layer.canvas) {
                        const newCanvas = document.createElement('canvas');
                        newCanvas.width = layer.canvas.width;
                        newCanvas.height = layer.canvas.height;
                        const ctx = newCanvas.getContext('2d');
                        if (ctx) {
                          ctx.translate(newCanvas.width, 0);
                          ctx.scale(-1, 1);
                          ctx.drawImage(layer.canvas, 0, 0);
                          st.updateLayer(layer.id, { canvas: newCanvas }, true, 'Flip Horizontal');
                        }
                      }
                    }
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white transition"
                >
                  Flip Layer Horizontal
                </button>
                <button
                  onClick={() => {
                    const st = useEditorStore.getState();
                    if (st.activeLayerId) {
                      const layer = st.layers.find((l) => l.id === st.activeLayerId);
                      if (layer && layer.canvas) {
                        const newCanvas = document.createElement('canvas');
                        newCanvas.width = layer.canvas.width;
                        newCanvas.height = layer.canvas.height;
                        const ctx = newCanvas.getContext('2d');
                        if (ctx) {
                          ctx.translate(0, newCanvas.height);
                          ctx.scale(1, -1);
                          ctx.drawImage(layer.canvas, 0, 0);
                          st.updateLayer(layer.id, { canvas: newCanvas }, true, 'Flip Vertical');
                        }
                      }
                    }
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white transition"
                >
                  Flip Layer Vertical
                </button>
              </div>
            )}
          </div>

          {/* Layer Menu */}
          <div className="relative">
            <button
              onClick={(e) => handleMenuClick(e, 'layer')}
              className={`px-2 py-0.5 rounded transition ${
                openMenu === 'layer' ? 'bg-[#333333] text-white' : 'hover:text-[#e0e0e0] hover:bg-[#2a2a2a]'
              }`}
            >
              Layer
            </button>
            {openMenu === 'layer' && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-1 w-56 bg-[#252525] border border-[#333333] rounded shadow-2xl py-1 z-50 text-[#e0e0e0]"
              >
                <button
                  onClick={() => {
                    addLayer('raster');
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <LayersIcon className="w-3.5 h-3.5" /> New Raster Layer
                  </span>
                  <span className="text-[10px] text-[#888888]">Ctrl+Shift+N</span>
                </button>
                <button
                  onClick={() => {
                    addLayer('text');
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center gap-2 transition"
                >
                  <Type className="w-3.5 h-3.5" /> New Text Layer
                </button>
                <div className="h-px bg-[#333333] my-1" />
                <button
                  disabled={!activeLayerId}
                  onClick={() => {
                    if (activeLayerId) duplicateLayer(activeLayerId);
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white disabled:opacity-30 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Copy className="w-3.5 h-3.5" /> Duplicate Layer
                  </span>
                  <span className="text-[10px] text-[#888888]">Ctrl+J</span>
                </button>
                <button
                  disabled={!activeLayerId}
                  onClick={() => {
                    if (activeLayerId) mergeDownLayer(activeLayerId);
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white disabled:opacity-30 flex items-center justify-between transition"
                >
                  <span>Merge Down</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+E</span>
                </button>
                <button
                  onClick={() => {
                    flattenLayers();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>Flatten Image</span>
                </button>
                <div className="h-px bg-[#333333] my-1" />
                <button
                  disabled={!activeLayerId || layers.length <= 1}
                  onClick={() => {
                    if (activeLayerId) removeLayer(activeLayerId);
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-red-600 hover:text-white disabled:opacity-30 flex items-center gap-2 text-red-400 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Layer
                </button>
              </div>
            )}
          </div>

          {/* Select Menu */}
          <div className="relative">
            <button
              onClick={(e) => handleMenuClick(e, 'select')}
              className={`px-2 py-0.5 rounded transition ${
                openMenu === 'select' ? 'bg-[#333333] text-white' : 'hover:text-[#e0e0e0] hover:bg-[#2a2a2a]'
              }`}
            >
              Select
            </button>
            {openMenu === 'select' && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-1 w-56 bg-[#252525] border border-[#333333] rounded shadow-2xl py-1 z-50 text-[#e0e0e0]"
              >
                <button
                  onClick={() => {
                    useEditorStore.getState().setSelection(
                      {
                        active: true,
                        type: 'rect',
                        bounds: { x: 0, y: 0, width: doc.width, height: doc.height },
                      },
                      true
                    );
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>All</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+A</span>
                </button>
                <button
                  onClick={() => {
                    clearSelection(true);
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>Deselect</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+D</span>
                </button>
                <button
                  onClick={() => {
                    invertSelection();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>Inverse</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+Shift+I</span>
                </button>
              </div>
            )}
          </div>

          {/* View Menu */}
          <div className="relative">
            <button
              onClick={(e) => handleMenuClick(e, 'view')}
              className={`px-2 py-0.5 rounded transition ${
                openMenu === 'view' ? 'bg-[#333333] text-white' : 'hover:text-[#e0e0e0] hover:bg-[#2a2a2a]'
              }`}
            >
              View
            </button>
            {openMenu === 'view' && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-1 w-56 bg-[#252525] border border-[#333333] rounded shadow-2xl py-1 z-50 text-[#e0e0e0]"
              >
                <button
                  onClick={() => {
                    const el = document.getElementById('canvas-container');
                    if (el) fitToScreen(el.clientWidth, el.clientHeight);
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>Fit on Screen</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+0</span>
                </button>
                <button
                  onClick={() => {
                    resetView();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>100% Actual Size</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+1</span>
                </button>
                <div className="h-px bg-[#333333] my-1" />
                <button
                  onClick={() => {
                    toggleRulers();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>{ui.showRulers ? '✓ Hide Rulers' : 'Show Rulers'}</span>
                  <span className="text-[10px] text-[#888888]">Ctrl+R</span>
                </button>
                <button
                  onClick={() => {
                    toggleGrid();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>{ui.showGrid ? '✓ Hide Grid' : 'Show Grid'}</span>
                </button>
                <button
                  onClick={() => {
                    toggleGuides();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>{ui.showGuides ? '✓ Hide Guides' : 'Show Guides'}</span>
                </button>
                <button
                  onClick={() => {
                    toggleSnapToGuides();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center justify-between transition"
                >
                  <span>{ui.snapToGuides ? '✓ Snap to Guides' : 'Snap to Guides'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Help Menu */}
          <div className="relative">
            <button
              onClick={(e) => handleMenuClick(e, 'help')}
              className={`px-2 py-0.5 rounded transition ${
                openMenu === 'help' ? 'bg-[#333333] text-white' : 'hover:text-[#e0e0e0] hover:bg-[#2a2a2a]'
              }`}
            >
              Help
            </button>
            {openMenu === 'help' && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-1 w-56 bg-[#252525] border border-[#333333] rounded shadow-2xl py-1 z-50 text-[#e0e0e0]"
              >
                <button
                  onClick={() => {
                    onOpenShortcuts();
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#0078d4] hover:text-white flex items-center gap-2 transition"
                >
                  <Keyboard className="w-3.5 h-3.5" /> Keyboard Shortcuts
                </button>
                <div className="px-3 py-2 text-[11px] text-[#888888] border-t border-[#333333] mt-1">
                  <div className="font-semibold text-[#e0e0e0]">Zitoshop</div>
                  <div>Elegant Dark Edition</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right section: Document Tab / Quick Actions */}
      <div className="flex items-center gap-3">
        {/* Document Info Tag */}
        <div className="hidden sm:flex items-center gap-2 bg-[#252525] px-2 py-0.5 rounded border border-[#333333] text-[11px] text-[#999999]">
          <span className="font-semibold text-[#e0e0e0]">{doc.name}</span>
          <span className="text-[#555555]">•</span>
          <span className="text-[#999999] font-mono">
            {doc.width} × {doc.height} px
          </span>
          <span className="text-[#555555]">•</span>
          <span className="text-[#0078d4] font-medium">RGB/8</span>
        </div>

        {/* Quick Export Button */}
        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 bg-[#0078d4] hover:bg-[#006cb8] text-white px-2.5 py-0.5 rounded font-medium text-xs shadow-xs transition"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
