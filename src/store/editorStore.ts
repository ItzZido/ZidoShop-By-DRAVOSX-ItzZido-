import { create } from 'zustand';
import {
  DocumentInfo,
  Guide,
  Layer,
  SelectionMask,
  ToolSettings,
  ToolType,
  ViewportTransform,
  BlendMode,
} from '../types';
import { createBlankCanvas, cloneCanvas, compositeLayers } from '../utils/imageUtils';
import { useHistoryStore } from './historyStore';

interface EditorState {
  document: DocumentInfo;
  layers: Layer[];
  activeLayerId: string | null;
  selection: SelectionMask;
  activeTool: ToolType;
  toolSettings: ToolSettings;
  viewport: ViewportTransform;
  guides: Guide[];
  ui: {
    showRulers: boolean;
    showGrid: boolean;
    showGuides: boolean;
    snapToGrid: boolean;
    snapToGuides: boolean;
    theme: 'dark' | 'light';
    activeRightTab: 'layers' | 'properties' | 'history' | 'navigator' | 'colors' | 'brush-settings' | 'brush-presets';
  };

  // Document actions
  setDocument: (doc: DocumentInfo, initialLayer?: Layer) => void;
  resizeDocument: (width: number, height: number, anchor?: 'center' | 'top-left') => void;

  // Layer actions
  addLayer: (type?: 'raster' | 'text', name?: string, insertIndex?: number) => Layer;
  addRasterImageLayer: (img: HTMLImageElement, name?: string) => Layer;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  reorderLayers: (startIndex: number, endIndex: number) => void;
  updateLayer: (id: string, updates: Partial<Layer>, recordHistory?: boolean, actionName?: string) => void;
  setActiveLayerId: (id: string | null) => void;
  mergeDownLayer: (id: string) => void;
  flattenLayers: () => void;
  toggleLayerVisibility: (id: string) => void;
  toggleLayerLock: (id: string) => void;

  // Selection actions
  setSelection: (selection: SelectionMask, recordHistory?: boolean) => void;
  clearSelection: (recordHistory?: boolean) => void;
  invertSelection: () => void;

  // Tool & Settings actions
  setActiveTool: (tool: ToolType) => void;
  setToolSettings: (settings: Partial<ToolSettings>) => void;
  swapColors: () => void;
  resetColors: () => void;

  // Viewport actions
  setZoom: (zoom: number, originX?: number, originY?: number) => void;
  setPan: (panX: number, panY: number) => void;
  resetView: () => void;
  fitToScreen: (containerWidth: number, containerHeight: number) => void;

  // Guide actions
  addGuide: (orientation: 'horizontal' | 'vertical', position: number) => void;
  removeGuide: (id: string) => void;

  // UI Settings actions
  toggleRulers: () => void;
  toggleGrid: () => void;
  toggleGuides: () => void;
  toggleSnapToGrid: () => void;
  toggleSnapToGuides: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setActiveRightTab: (tab: 'layers' | 'properties' | 'history' | 'navigator' | 'colors' | 'brush-settings' | 'brush-presets') => void;

  // History restore helper
  restoreSnapshotState: (layers: Layer[], activeLayerId: string | null, selection?: SelectionMask) => void;
  recordHistory: (actionName: string) => void;
}

const initialDoc: DocumentInfo = {
  id: 'doc_1',
  name: 'Untitled-1',
  width: 1200,
  height: 800,
  resolution: 72,
  backgroundColor: '#ffffff',
  colorMode: 'RGB',
};

const initialToolSettings: ToolSettings = {
  brushSize: 24,
  brushHardness: 85,
  brushOpacity: 100,
  brushFlow: 100,
  brushBlendMode: 'normal',
  brushSmoothing: true,
  brushSmoothingFactor: 20,
  airbrushMode: false,
  airbrushRate: 50,

  brushTip: {
    tipType: 'round',
    size: 24,
    angle: 0,
    roundness: 100,
    hardness: 85,
    spacing: 25,
    flipX: false,
    flipY: false,
  },
  shapeDynamics: {
    enabled: false,
    sizeJitter: 0,
    control: 'off',
    minDiameter: 0,
    angleJitter: 0,
    brushFollowDirection: false,
    roundnessJitter: 0,
    minRoundness: 100,
    flipXJitter: false,
    flipYJitter: false,
  },
  scattering: {
    enabled: false,
    scatter: 0,
    bothAxes: false,
    count: 1,
    countJitter: 0,
  },
  dualBrush: {
    enabled: false,
    mode: 'normal',
    tipType: 'round',
    size: 12,
    spacing: 25,
    scatter: 0,
    count: 1,
  },
  colorDynamics: {
    enabled: false,
    foregroundBackgroundJitter: 0,
    control: 'off',
    hueJitter: 0,
    saturationJitter: 0,
    brightnessJitter: 0,
    purity: 0,
    applyPerTip: false,
  },
  transfer: {
    enabled: false,
    opacityJitter: 0,
    opacityControl: 'off',
    flowJitter: 0,
    flowControl: 'off',
  },
  brushPose: {
    overrideTiltX: null,
    overrideTiltY: null,
    overrideRotation: null,
    overridePressure: null,
  },
  noise: false,
  wetEdges: false,
  pressureSizeEnabled: true,
  pressureOpacityEnabled: false,

  symmetry: {
    mode: 'none',
    count: 8,
  },

  mixerBrush: {
    wet: 50,
    load: 50,
    mix: 50,
    flow: 100,
    cleanBrushAfterStroke: false,
    loadColorAfterStroke: true,
    reservoirColor: null,
  },
  artHistory: {
    style: 'tight-short',
    area: 25,
    tolerance: 0,
  },
  patternStamp: {
    patternId: 'dots',
    scale: 100,
    impressionist: false,
  },
  backgroundEraserLimits: 'contiguous',
  backgroundEraserTolerance: 32,
  magicEraserTolerance: 32,
  magicEraserContiguous: true,
  magicEraserSampleAllLayers: false,

  selectionMode: 'new',
  feather: 0,
  tolerance: 32,
  contiguous: true,
  sampleAllLayers: false,
  gradientType: 'linear',
  gradientStops: [
    { color: '#6366f1', offset: 0 },
    { color: '#ec4899', offset: 1 },
  ],
  gradientReverse: false,
  gradientDither: true,
  foregroundColor: '#2563eb',
  backgroundColor: '#ffffff',
  fontFamily: 'Inter, system-ui, sans-serif',
  fontSize: 48,
  fontWeight: '700',
  textAlign: 'left',
  cropAspect: 'free',
};

const initialBgCanvas = createBlankCanvas(initialDoc.width, initialDoc.height, '#ffffff');
const initialBackgroundLayer: Layer = {
  id: 'bg_layer_0',
  name: 'Background',
  type: 'raster',
  visible: true,
  locked: false,
  opacity: 100,
  blendMode: 'normal',
  x: 0,
  y: 0,
  width: initialDoc.width,
  height: initialDoc.height,
  rotation: 0,
  canvas: initialBgCanvas,
};

export const useEditorStore = create<EditorState>((set, get) => {
  // Push initial state to history store once
  setTimeout(() => {
    useHistoryStore.getState().pushState('New Document', [initialBackgroundLayer], 'bg_layer_0');
  }, 0);

  return {
    document: initialDoc,
    layers: [initialBackgroundLayer],
    activeLayerId: 'bg_layer_0',
    selection: { active: false, type: 'rect' },
    activeTool: 'select',
    toolSettings: initialToolSettings,
    viewport: { zoom: 0.8, panX: 0, panY: 0 },
    guides: [],
    ui: {
      showRulers: true,
      showGrid: false,
      showGuides: true,
      snapToGrid: true,
      snapToGuides: true,
      theme: 'dark',
      activeRightTab: 'layers',
    },

    setDocument: (doc, initialLayer) => {
      const bg = initialLayer || {
        id: 'bg_layer_' + Date.now(),
        name: 'Background',
        type: 'raster' as const,
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal' as BlendMode,
        x: 0,
        y: 0,
        width: doc.width,
        height: doc.height,
        rotation: 0,
        canvas: createBlankCanvas(doc.width, doc.height, doc.backgroundColor),
      };

      set({
        document: doc,
        layers: [bg],
        activeLayerId: bg.id,
        selection: { active: false, type: 'rect' },
        guides: [],
      });

      useHistoryStore.getState().clearHistory();
      useHistoryStore.getState().pushState('Open / New Document', [bg], bg.id);
    },

    resizeDocument: (newWidth, newHeight) => {
      const { document: doc, layers, activeLayerId } = get();
      const updatedDoc = { ...doc, width: newWidth, height: newHeight };
      
      set({ document: updatedDoc });
      get().recordHistory(`Resize Canvas to ${newWidth}x${newHeight}`);
    },

    addLayer: (type = 'raster', name, insertIndex) => {
      const { document: doc, layers } = get();
      const layerCount = layers.length + 1;
      const layerName = name || (type === 'text' ? `Text Layer ${layerCount}` : `Layer ${layerCount}`);
      const newId = 'layer_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

      let newLayer: Layer;

      if (type === 'text') {
        newLayer = {
          id: newId,
          name: layerName,
          type: 'text',
          visible: true,
          locked: false,
          opacity: 100,
          blendMode: 'normal',
          x: doc.width / 4,
          y: doc.height / 4,
          width: 400,
          height: 120,
          rotation: 0,
          text: 'Type your text here',
          fontFamily: get().toolSettings.fontFamily,
          fontSize: get().toolSettings.fontSize,
          fontWeight: get().toolSettings.fontWeight,
          fontStyle: 'normal',
          textAlign: get().toolSettings.textAlign,
          textColor: get().toolSettings.foregroundColor,
          lineHeight: 1.2,
          letterSpacing: 0,
        };
      } else {
        newLayer = {
          id: newId,
          name: layerName,
          type: 'raster',
          visible: true,
          locked: false,
          opacity: 100,
          blendMode: 'normal',
          x: 0,
          y: 0,
          width: doc.width,
          height: doc.height,
          rotation: 0,
          canvas: createBlankCanvas(doc.width, doc.height),
        };
      }

      const nextLayers = [...layers];
      if (typeof insertIndex === 'number' && insertIndex >= 0) {
        nextLayers.splice(insertIndex, 0, newLayer);
      } else {
        nextLayers.push(newLayer);
      }

      set({
        layers: nextLayers,
        activeLayerId: newId,
      });

      get().recordHistory(`New Layer (${layerName})`);
      return newLayer;
    },

    addRasterImageLayer: (img, name) => {
      const { document: doc, layers } = get();
      const newId = 'layer_img_' + Date.now();
      const canvas = createBlankCanvas(img.width, img.height);
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0);

      // Center image on canvas if smaller, or scale to fit if larger
      let w = img.width;
      let h = img.height;
      let x = 0;
      let y = 0;

      if (w > doc.width || h > doc.height) {
        const scale = Math.min(doc.width / w, doc.height / h) * 0.9;
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }

      x = Math.round((doc.width - w) / 2);
      y = Math.round((doc.height - h) / 2);

      const newLayer: Layer = {
        id: newId,
        name: name || `Image ${layers.length + 1}`,
        type: 'raster',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        x,
        y,
        width: w,
        height: h,
        rotation: 0,
        canvas,
      };

      const nextLayers = [...layers, newLayer];
      set({ layers: nextLayers, activeLayerId: newId });
      get().recordHistory(`Add Image Layer`);
      return newLayer;
    },

    removeLayer: (id) => {
      const { layers, activeLayerId } = get();
      if (layers.length <= 1) return; // Keep at least one layer

      const nextLayers = layers.filter((l) => l.id !== id);
      let nextActiveId = activeLayerId;
      if (activeLayerId === id) {
        const index = layers.findIndex((l) => l.id === id);
        const newIndex = Math.max(0, index - 1);
        nextActiveId = nextLayers[newIndex]?.id || null;
      }

      set({
        layers: nextLayers,
        activeLayerId: nextActiveId,
      });

      get().recordHistory('Delete Layer');
    },

    duplicateLayer: (id) => {
      const { layers } = get();
      const target = layers.find((l) => l.id === id);
      if (!target) return;

      const dupId = 'layer_copy_' + Date.now();
      const dupLayer: Layer = {
        ...target,
        id: dupId,
        name: `${target.name} (Copy)`,
        x: target.x + 10,
        y: target.y + 10,
        canvas: target.canvas ? cloneCanvas(target.canvas) : undefined,
      };

      const targetIndex = layers.findIndex((l) => l.id === id);
      const nextLayers = [...layers];
      nextLayers.splice(targetIndex + 1, 0, dupLayer);

      set({
        layers: nextLayers,
        activeLayerId: dupId,
      });

      get().recordHistory(`Duplicate Layer (${target.name})`);
    },

    reorderLayers: (startIndex, endIndex) => {
      const { layers } = get();
      const result = Array.from(layers);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);

      set({ layers: result });
      get().recordHistory('Reorder Layers');
    },

    updateLayer: (id, updates, recordHistory = false, actionName = 'Update Layer') => {
      const { layers } = get();
      const nextLayers = layers.map((layer) => (layer.id === id ? { ...layer, ...updates } : layer));
      set({ layers: nextLayers });

      if (recordHistory) {
        get().recordHistory(actionName);
      }
    },

    setActiveLayerId: (id) => {
      set({ activeLayerId: id });
    },

    mergeDownLayer: (id) => {
      const { layers, document: doc } = get();
      const idx = layers.findIndex((l) => l.id === id);
      if (idx <= 0) return; // Cannot merge bottom-most layer down

      const upperLayer = layers[idx];
      const lowerLayer = layers[idx - 1];

      // Composite both layers into a single raster canvas
      const mergedCanvas = createBlankCanvas(doc.width, doc.height);
      const mCtx = mergedCanvas.getContext('2d');
      if (mCtx) {
        // Draw lower
        if (lowerLayer.visible) {
          mCtx.save();
          mCtx.globalAlpha = lowerLayer.opacity / 100;
          if (lowerLayer.canvas) {
            mCtx.drawImage(lowerLayer.canvas, lowerLayer.x, lowerLayer.y, lowerLayer.width, lowerLayer.height);
          }
          mCtx.restore();
        }
        // Draw upper
        if (upperLayer.visible) {
          mCtx.save();
          mCtx.globalAlpha = upperLayer.opacity / 100;
          if (upperLayer.canvas) {
            mCtx.drawImage(upperLayer.canvas, upperLayer.x, upperLayer.y, upperLayer.width, upperLayer.height);
          }
          mCtx.restore();
        }
      }

      const mergedLayer: Layer = {
        id: lowerLayer.id,
        name: `${lowerLayer.name} + ${upperLayer.name}`,
        type: 'raster',
        visible: true,
        locked: lowerLayer.locked,
        opacity: 100,
        blendMode: 'normal',
        x: 0,
        y: 0,
        width: doc.width,
        height: doc.height,
        rotation: 0,
        canvas: mergedCanvas,
      };

      const nextLayers = [...layers];
      nextLayers.splice(idx - 1, 2, mergedLayer);

      set({
        layers: nextLayers,
        activeLayerId: mergedLayer.id,
      });

      get().recordHistory('Merge Down');
    },

    flattenLayers: () => {
      const { layers, document: doc } = get();
      const flatCanvas = compositeLayers(layers, doc.width, doc.height, doc.backgroundColor);
      const flatLayer: Layer = {
        id: 'flattened_' + Date.now(),
        name: 'Background',
        type: 'raster',
        visible: true,
        locked: false,
        opacity: 100,
        blendMode: 'normal',
        x: 0,
        y: 0,
        width: doc.width,
        height: doc.height,
        rotation: 0,
        canvas: flatCanvas,
      };

      set({
        layers: [flatLayer],
        activeLayerId: flatLayer.id,
      });

      get().recordHistory('Flatten Image');
    },

    toggleLayerVisibility: (id) => {
      const { layers } = get();
      const nextLayers = layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l));
      set({ layers: nextLayers });
    },

    toggleLayerLock: (id) => {
      const { layers } = get();
      const nextLayers = layers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l));
      set({ layers: nextLayers });
    },

    // Selection
    setSelection: (selection, recordHistory = false) => {
      set({ selection });
      if (recordHistory) {
        get().recordHistory('Update Selection');
      }
    },

    clearSelection: (recordHistory = true) => {
      set({ selection: { active: false, type: 'rect' } });
      if (recordHistory) {
        get().recordHistory('Deselect');
      }
    },

    invertSelection: () => {
      const { selection, document: doc } = get();
      if (!selection.active || !selection.maskCanvas) return;

      const invertedMask = createBlankCanvas(doc.width, doc.height);
      const iCtx = invertedMask.getContext('2d');
      const sCtx = selection.maskCanvas.getContext('2d');

      if (iCtx && sCtx) {
        const sData = sCtx.getImageData(0, 0, doc.width, doc.height);
        const iData = iCtx.createImageData(doc.width, doc.height);
        for (let i = 0; i < sData.data.length; i += 4) {
          const isSelected = sData.data[i + 3] > 128;
          iData.data[i] = 255;
          iData.data[i + 1] = 255;
          iData.data[i + 2] = 255;
          iData.data[i + 3] = isSelected ? 0 : 255;
        }
        iCtx.putImageData(iData, 0, 0);
      }

      set({
        selection: {
          ...selection,
          maskCanvas: invertedMask,
        },
      });

      get().recordHistory('Invert Selection');
    },

    // Tools & Settings
    setActiveTool: (tool) => {
      set({ activeTool: tool });
    },

    setToolSettings: (settings) => {
      set((state) => ({
        toolSettings: { ...state.toolSettings, ...settings },
      }));
    },

    swapColors: () => {
      set((state) => ({
        toolSettings: {
          ...state.toolSettings,
          foregroundColor: state.toolSettings.backgroundColor,
          backgroundColor: state.toolSettings.foregroundColor,
        },
      }));
    },

    resetColors: () => {
      set((state) => ({
        toolSettings: {
          ...state.toolSettings,
          foregroundColor: '#000000',
          backgroundColor: '#ffffff',
        },
      }));
    },

    // Viewport
    setZoom: (zoom, originX, originY) => {
      const clampedZoom = Math.min(32, Math.max(0.05, zoom));
      set({ viewport: { ...get().viewport, zoom: clampedZoom } });
    },

    setPan: (panX, panY) => {
      set({ viewport: { ...get().viewport, panX, panY } });
    },

    resetView: () => {
      set({ viewport: { zoom: 1, panX: 0, panY: 0 } });
    },

    fitToScreen: (containerWidth, containerHeight) => {
      const { document: doc } = get();
      const padding = 60;
      const availW = Math.max(100, containerWidth - padding * 2);
      const availH = Math.max(100, containerHeight - padding * 2);

      const scaleX = availW / doc.width;
      const scaleY = availH / doc.height;
      const bestZoom = Math.min(scaleX, scaleY, 1.5);

      set({
        viewport: {
          zoom: Math.max(0.1, Number(bestZoom.toFixed(2))),
          panX: 0,
          panY: 0,
        },
      });
    },

    // Guides
    addGuide: (orientation, position) => {
      const newGuide: Guide = {
        id: 'guide_' + Date.now(),
        orientation,
        position: Math.round(position),
      };
      set((state) => ({ guides: [...state.guides, newGuide] }));
    },

    removeGuide: (id) => {
      set((state) => ({ guides: state.guides.filter((g) => g.id !== id) }));
    },

    // UI
    toggleRulers: () => set((s) => ({ ui: { ...s.ui, showRulers: !s.ui.showRulers } })),
    toggleGrid: () => set((s) => ({ ui: { ...s.ui, showGrid: !s.ui.showGrid } })),
    toggleGuides: () => set((s) => ({ ui: { ...s.ui, showGuides: !s.ui.showGuides } })),
    toggleSnapToGrid: () => set((s) => ({ ui: { ...s.ui, snapToGrid: !s.ui.snapToGrid } })),
    toggleSnapToGuides: () => set((s) => ({ ui: { ...s.ui, snapToGuides: !s.ui.snapToGuides } })),
    setTheme: (theme) => set((s) => ({ ui: { ...s.ui, theme } })),
    setActiveRightTab: (activeRightTab) => set((s) => ({ ui: { ...s.ui, activeRightTab } })),

    // History Restore
    restoreSnapshotState: (layers, activeLayerId, selection) => {
      set({
        layers,
        activeLayerId,
        selection: selection || { active: false, type: 'rect' },
      });
    },

    recordHistory: (actionName) => {
      const { layers, activeLayerId, selection } = get();
      useHistoryStore.getState().pushState(actionName, layers, activeLayerId, selection);
    },
  };
});
