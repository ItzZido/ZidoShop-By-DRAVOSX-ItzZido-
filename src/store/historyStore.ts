import { create } from 'zustand';
import { HistoryCommand, Layer, LayerSnapshot, SelectionMask } from '../types';
import { cloneCanvas } from '../utils/imageUtils';

interface HistoryState {
  past: HistoryCommand[];
  future: HistoryCommand[];
  maxHistory: number;
  pushState: (
    name: string,
    layers: Layer[],
    activeLayerId: string | null,
    selection?: SelectionMask
  ) => void;
  undo: () => HistoryCommand | null;
  redo: () => HistoryCommand | null;
  jumpToStep: (index: number) => HistoryCommand | null;
  clearHistory: () => void;
}

function captureLayerSnapshots(layers: Layer[]): LayerSnapshot[] {
  return layers.map((layer) => {
    const snap: LayerSnapshot = {
      id: layer.id,
      name: layer.name,
      type: layer.type,
      visible: layer.visible,
      locked: layer.locked,
      opacity: layer.opacity,
      blendMode: layer.blendMode,
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
      rotation: layer.rotation || 0,
      text: layer.text,
      fontFamily: layer.fontFamily,
      fontSize: layer.fontSize,
      fontWeight: layer.fontWeight,
      fontStyle: layer.fontStyle,
      textAlign: layer.textAlign,
      textColor: layer.textColor,
      lineHeight: layer.lineHeight,
      letterSpacing: layer.letterSpacing,
      childrenIds: layer.childrenIds,
      parentId: layer.parentId,
    };

    if (layer.type === 'raster' && layer.canvas) {
      // Store full canvas copy in memory for instantaneous undo
      const ctx = layer.canvas.getContext('2d', { willReadFrequently: true });
      if (ctx && layer.canvas.width > 0 && layer.canvas.height > 0) {
        snap.imageData = ctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height);
      }
    }

    return snap;
  });
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],
  maxHistory: 50,

  pushState: (name, layers, activeLayerId, selection) => {
    const command: HistoryCommand = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      timestamp: Date.now(),
      layersSnapshot: captureLayerSnapshots(layers),
      activeLayerId,
      selectionSnapshot: selection
        ? {
            ...selection,
            maskCanvas: selection.maskCanvas ? cloneCanvas(selection.maskCanvas) : undefined,
          }
        : undefined,
    };

    set((state) => {
      const past = [...state.past, command];
      if (past.length > state.maxHistory) {
        past.shift();
      }
      return {
        past,
        future: [], // clear redo stack on new action
      };
    });
  },

  undo: () => {
    const { past, future } = get();
    if (past.length <= 1) return null; // Keep initial state

    const current = past[past.length - 1];
    const previous = past[past.length - 2];

    set({
      past: past.slice(0, past.length - 1),
      future: [current, ...future],
    });

    return previous;
  },

  redo: () => {
    const { past, future } = get();
    if (future.length === 0) return null;

    const next = future[0];

    set({
      past: [...past, next],
      future: future.slice(1),
    });

    return next;
  },

  jumpToStep: (targetIndex) => {
    const { past, future } = get();
    const all = [...past, ...future];
    if (targetIndex < 0 || targetIndex >= all.length) return null;

    const target = all[targetIndex];
    set({
      past: all.slice(0, targetIndex + 1),
      future: all.slice(targetIndex + 1),
    });

    return target;
  },

  clearHistory: () => {
    set({ past: [], future: [] });
  },
}));
