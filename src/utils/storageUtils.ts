import { DocumentInfo, Guide, Layer, LayerSnapshot, ZitoshopProjectFile } from '../types';
import { createBlankCanvas } from './imageUtils';

const DB_NAME = 'zitoshop_db';
const STORE_NAME = 'projects';
const AUTOSAVE_KEY = 'current_active_project';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Converts layers to serializable snapshots (with base64 image data)
 */
export function serializeLayers(layers: Layer[]): LayerSnapshot[] {
  return layers.map((layer) => {
    const snapshot: LayerSnapshot = {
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
      rotation: layer.rotation,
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
      snapshot.dataUrl = layer.canvas.toDataURL('image/png');
    }

    return snapshot;
  });
}

/**
 * Reconstructs runtime Layer objects from serialized snapshots
 */
export async function deserializeLayers(snapshots: LayerSnapshot[]): Promise<Layer[]> {
  const layers: Layer[] = [];

  for (const snap of snapshots) {
    const layer: Layer = {
      id: snap.id,
      name: snap.name,
      type: snap.type,
      visible: snap.visible,
      locked: snap.locked,
      opacity: snap.opacity,
      blendMode: snap.blendMode,
      x: snap.x,
      y: snap.y,
      width: snap.width,
      height: snap.height,
      rotation: snap.rotation || 0,
      text: snap.text,
      fontFamily: snap.fontFamily,
      fontSize: snap.fontSize,
      fontWeight: snap.fontWeight,
      fontStyle: snap.fontStyle,
      textAlign: snap.textAlign,
      textColor: snap.textColor,
      lineHeight: snap.lineHeight,
      letterSpacing: snap.letterSpacing,
      childrenIds: snap.childrenIds,
      parentId: snap.parentId,
    };

    if (snap.type === 'raster') {
      const canvas = createBlankCanvas(snap.width, snap.height);
      if (snap.dataUrl) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = snap.dataUrl!;
        });
      }
      layer.canvas = canvas;
    }

    layers.push(layer);
  }

  return layers;
}

export async function saveProjectToStorage(
  doc: DocumentInfo,
  layers: Layer[],
  guides: Guide[]
): Promise<void> {
  try {
    const db = await openDB();
    const projectData: ZitoshopProjectFile = {
      version: '1.0.0',
      app: 'Zitoshop',
      createdAt: new Date().toISOString(),
      document: doc,
      layers: serializeLayers(layers),
      guides,
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(projectData, AUTOSAVE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Auto-save to IndexedDB error:', err);
  }
}

export async function loadProjectFromStorage(): Promise<ZitoshopProjectFile | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(AUTOSAVE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Load from IndexedDB error:', err);
    return null;
  }
}

export function exportZitoFile(
  doc: DocumentInfo,
  layers: Layer[],
  guides: Guide[]
): void {
  const projectData: ZitoshopProjectFile = {
    version: '1.0.0',
    app: 'Zitoshop',
    createdAt: new Date().toISOString(),
    document: doc,
    layers: serializeLayers(layers),
    guides,
  };

  const jsonStr = JSON.stringify(projectData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.name || 'Untitled'}.zito`;
  a.click();
  URL.revokeObjectURL(url);
}
