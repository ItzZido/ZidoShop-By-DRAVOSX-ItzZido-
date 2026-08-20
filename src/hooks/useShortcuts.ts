import { useEffect } from 'react';
import { useEditorStore } from '../store/editorStore';
import { useHistoryStore } from '../store/historyStore';
import { deserializeLayers, exportZitoFile } from '../utils/storageUtils';

interface UseShortcutsProps {
  onOpenNewDoc: () => void;
  onOpenExport: () => void;
  onOpenShortcuts: () => void;
}

export function useShortcuts({
  onOpenNewDoc,
  onOpenExport,
  onOpenShortcuts,
}: UseShortcutsProps) {
  const {
    document: doc,
    layers,
    activeLayerId,
    guides,
    viewport,
    selection,
    setActiveTool,
    swapColors,
    resetColors,
    setZoom,
    resetView,
    toggleRulers,
    clearSelection,
    invertSelection,
    duplicateLayer,
    removeLayer,
    mergeDownLayer,
    addLayer,
    updateLayer,
    restoreSnapshotState,
  } = useEditorStore();

  const { undo, redo } = useHistoryStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture shortcuts if typing in an input or textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // 1. UNDO / REDO
      if (ctrlOrMeta && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          // Redo
          const next = redo();
          if (next) {
            deserializeLayers(next.layersSnapshot).then((r) =>
              restoreSnapshotState(r, next.activeLayerId, next.selectionSnapshot)
            );
          }
        } else {
          // Undo
          const prev = undo();
          if (prev) {
            deserializeLayers(prev.layersSnapshot).then((r) =>
              restoreSnapshotState(r, prev.activeLayerId, prev.selectionSnapshot)
            );
          }
        }
        return;
      }

      if (ctrlOrMeta && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        const next = redo();
        if (next) {
          deserializeLayers(next.layersSnapshot).then((r) =>
            restoreSnapshotState(r, next.activeLayerId, next.selectionSnapshot)
          );
        }
        return;
      }

      // 2. FILE SHORTCUTS
      if (ctrlOrMeta && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onOpenNewDoc();
        return;
      }

      if (ctrlOrMeta && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (e.shiftKey) {
          onOpenExport();
        } else {
          exportZitoFile(doc, layers, guides);
        }
        return;
      }

      // 3. LAYER SHORTCUTS
      if (ctrlOrMeta && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (activeLayerId) duplicateLayer(activeLayerId);
        return;
      }

      if (ctrlOrMeta && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (activeLayerId) mergeDownLayer(activeLayerId);
        return;
      }

      if (ctrlOrMeta && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        addLayer('raster');
        return;
      }

      // 4. SELECTION SHORTCUTS
      if (ctrlOrMeta && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        useEditorStore.getState().setSelection(
          {
            active: true,
            type: 'rect',
            bounds: { x: 0, y: 0, width: doc.width, height: doc.height },
          },
          true
        );
        return;
      }

      if (ctrlOrMeta && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        clearSelection(true);
        return;
      }

      if (ctrlOrMeta && e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        invertSelection();
        return;
      }

      // 5. VIEW & ZOOM
      if (ctrlOrMeta && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom(viewport.zoom * 1.25);
        return;
      }

      if (ctrlOrMeta && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        setZoom(viewport.zoom * 0.8);
        return;
      }

      if (ctrlOrMeta && e.key === '0') {
        e.preventDefault();
        const el = document.getElementById('canvas-container');
        if (el) {
          useEditorStore.getState().fitToScreen(el.clientWidth, el.clientHeight);
        }
        return;
      }

      if (ctrlOrMeta && e.key === '1') {
        e.preventDefault();
        resetView();
        return;
      }

      if (ctrlOrMeta && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        toggleRulers();
        return;
      }

      if (ctrlOrMeta && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setActiveTool('transform');
        return;
      }

      // 6. CLEAR / DELETE SELECTION / LAYER
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selection.active && activeLayerId) {
          const layer = layers.find((l) => l.id === activeLayerId);
          if (layer && layer.canvas) {
            const ctx = layer.canvas.getContext('2d');
            if (ctx && selection.bounds) {
              ctx.clearRect(
                selection.bounds.x - layer.x,
                selection.bounds.y - layer.y,
                selection.bounds.width,
                selection.bounds.height
              );
              updateLayer(layer.id, { canvas: layer.canvas }, true, 'Clear Selection Content');
            }
          }
        }
        return;
      }

      // 7. SINGLE KEY TOOL SELECTORS
      if (!ctrlOrMeta && !e.altKey) {
        const key = e.key.toLowerCase();
        switch (key) {
          case 'v':
            setActiveTool('select');
            break;
          case 'm':
            setActiveTool(e.shiftKey ? 'marquee-ellipse' : 'marquee-rect');
            break;
          case 'l':
            setActiveTool(e.shiftKey ? 'polygonal-lasso' : 'lasso');
            break;
          case 'w':
            setActiveTool(e.shiftKey ? 'quick-select' : 'magic-wand');
            break;
          case 'b':
            setActiveTool(e.shiftKey ? 'pencil' : 'brush');
            break;
          case 'e':
            setActiveTool('eraser');
            break;
          case 'g':
            setActiveTool(e.shiftKey ? 'gradient' : 'bucket');
            break;
          case 't':
            setActiveTool('text');
            break;
          case 'i':
            setActiveTool('eyedropper');
            break;
          case 'h':
            setActiveTool('hand');
            break;
          case 'z':
            setActiveTool('zoom');
            break;
          case 'x':
            swapColors();
            break;
          case 'd':
            resetColors();
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    doc,
    layers,
    activeLayerId,
    guides,
    viewport,
    selection,
    onOpenNewDoc,
    onOpenExport,
    onOpenShortcuts,
  ]);
}
