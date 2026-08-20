import React, { useState, useEffect } from 'react';
import { MenuBar } from './components/Header/MenuBar';
import { VerticalToolbar } from './components/Toolbar/VerticalToolbar';
import { OptionsBar } from './components/OptionsBar/OptionsBar';
import { CanvasArea } from './components/Canvas/CanvasArea';
import { RightDock } from './components/Panels/RightDock';
import { StatusBar } from './components/StatusBar/StatusBar';
import { NewDocumentModal } from './components/Modals/NewDocumentModal';
import { ExportModal } from './components/Modals/ExportModal';
import { ShortcutsModal } from './components/Modals/ShortcutsModal';
import { useShortcuts } from './hooks/useShortcuts';
import { useEditorStore } from './store/editorStore';
import { loadProjectFromStorage, saveProjectToStorage, deserializeLayers } from './utils/storageUtils';

export default function App() {
  const [isNewDocOpen, setIsNewDocOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [cursorColor, setCursorColor] = useState<string | null>(null);

  const { document: doc, layers, guides } = useEditorStore();

  // Attach global keyboard shortcuts
  useShortcuts({
    onOpenNewDoc: () => setIsNewDocOpen(true),
    onOpenExport: () => setIsExportOpen(true),
    onOpenShortcuts: () => setIsShortcutsOpen(true),
  });

  // Auto-save project periodically to IndexedDB
  useEffect(() => {
    const timer = setTimeout(() => {
      saveProjectToStorage(doc, layers, guides);
    }, 2000);
    return () => clearTimeout(timer);
  }, [doc, layers, guides]);

  // Try auto-loading project from IndexedDB on startup
  useEffect(() => {
    loadProjectFromStorage().then(async (saved) => {
      if (saved && saved.document && saved.layers) {
        const loadedLayers = await deserializeLayers(saved.layers);
        useEditorStore.getState().setDocument(saved.document);
        useEditorStore.setState({
          layers: loadedLayers,
          activeLayerId: loadedLayers[0]?.id || null,
          guides: saved.guides || [],
        });
      }
    });
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen bg-[#121212] text-[#e0e0e0] overflow-hidden font-sans select-none">
      {/* 1. Top Menu Bar */}
      <MenuBar
        onOpenNewDoc={() => setIsNewDocOpen(true)}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* 2. Contextual Options Bar */}
      <OptionsBar />

      {/* 3. Main Center Workspace: Left Toolbar + Canvas + Right Dock */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left Slender Vertical Toolbar */}
        <VerticalToolbar />

        {/* Center Interactive Canvas Workstation */}
        <CanvasArea
          onCursorUpdate={(pos, color) => {
            setCursorPos(pos);
            setCursorColor(color);
          }}
        />

        {/* Right Docking Panel (Layers, Properties, History, Navigator, Colors) */}
        <RightDock />
      </div>

      {/* 4. Bottom Status Bar */}
      <StatusBar cursorPos={cursorPos} cursorColor={cursorColor} />

      {/* Modals */}
      <NewDocumentModal isOpen={isNewDocOpen} onClose={() => setIsNewDocOpen(false)} />
      <ExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
    </div>
  );
}
