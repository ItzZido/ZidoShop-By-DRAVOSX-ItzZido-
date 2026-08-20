import React from 'react';
import { useHistoryStore } from '../../store/historyStore';
import { useEditorStore } from '../../store/editorStore';
import { deserializeLayers } from '../../utils/storageUtils';
import { History, Undo2, Redo2 } from 'lucide-react';

export const HistoryPanel: React.FC = () => {
  const { past, future, jumpToStep, undo, redo } = useHistoryStore();
  const { restoreSnapshotState } = useEditorStore();

  const allSteps = [...past, ...future];
  const activeIndex = past.length - 1;

  const handleStepClick = async (index: number) => {
    const step = jumpToStep(index);
    if (step) {
      const restored = await deserializeLayers(step.layersSnapshot);
      restoreSnapshotState(restored, step.activeLayerId, step.selectionSnapshot);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-[#e0e0e0] select-none text-xs">
      {/* Header with Undo / Redo buttons */}
      <div className="p-2.5 border-b border-[#333333] flex items-center justify-between bg-[#252525]">
        <div className="flex items-center gap-1.5 font-medium text-[#e0e0e0]">
          <History className="w-3.5 h-3.5 text-[#0078d4]" />
          <span>History ({past.length} states)</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            disabled={past.length <= 1}
            onClick={() => {
              const prev = undo();
              if (prev) {
                deserializeLayers(prev.layersSnapshot).then((r) =>
                  restoreSnapshotState(r, prev.activeLayerId, prev.selectionSnapshot)
                );
              }
            }}
            className="p-1 text-[#999999] hover:text-white disabled:opacity-20 rounded hover:bg-[#333333]"
            title="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            disabled={future.length === 0}
            onClick={() => {
              const next = redo();
              if (next) {
                deserializeLayers(next.layersSnapshot).then((r) =>
                  restoreSnapshotState(r, next.activeLayerId, next.selectionSnapshot)
                );
              }
            }}
            className="p-1 text-[#999999] hover:text-white disabled:opacity-20 rounded hover:bg-[#333333]"
            title="Redo"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* History Steps List */}
      <div className="flex-1 overflow-y-auto flex flex-col divide-y divide-[#2a2a2a]">
        {allSteps.map((step, idx) => {
          const isCurrent = idx === activeIndex;
          const isUndone = idx > activeIndex;

          return (
            <button
              key={step.id}
              onClick={() => handleStepClick(idx)}
              className={`flex items-center justify-between px-3 py-2 text-left transition ${
                isCurrent
                  ? 'bg-[#333333] border-l-2 border-l-[#0078d4] text-white font-medium shadow-xs'
                  : isUndone
                  ? 'text-[#555555] hover:bg-[#252525] hover:text-[#888888]'
                  : 'text-[#cccccc] hover:bg-[#252525] hover:text-white'
              }`}
            >
              <span className="truncate">{step.name}</span>
              <span className="text-[10px] font-mono text-[#777777]">#{idx + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
