import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import type { AIModelId } from '../types/game';

interface SettingsModalProps {
  open: boolean;
  aiModel: AIModelId;
  onChangeModel: (model: AIModelId) => void;
  onExportSave: () => void;
  onImportSave: (json: string) => void;
  onResetNewGame: () => void;
  onClose: () => void;
}

const MODEL_OPTIONS: { id: AIModelId; label: string; note: string }[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen (Default)',
    note: 'Fast structured JSON generation for speeches, bills, TV interviews & crises.',
  },
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    note: 'Alternative Flash model for rapid turn narrative extensions.',
  },
  {
    id: 'gemini-4-neon',
    label: 'Gemini 4 Neon',
    note: 'Higher reasoning depth for complex constitutional & coalition scenarios.',
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  aiModel,
  onChangeModel,
  onExportSave,
  onImportSave,
  onResetNewGame,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setError(null);
        onImportSave(String(reader.result ?? ''));
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid save file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-lg border border-slate-700 bg-[#111827] text-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <h2 id="settings-title" className="text-base font-semibold">
            Simulation Settings & Persistence
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1 text-slate-400 hover:text-white rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* AI Model Toggle */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-300">Dynamic AI Engine Model</h3>
            <p className="text-xs text-slate-400">
              Used for custom bills, speeches, live TV interviews, All-Party negotiations, and dynamic crises. Falls
              back cleanly to the local simulation engine if unavailable.
            </p>
            <div className="space-y-2">
              {MODEL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeModel(opt.id)}
                  aria-pressed={aiModel === opt.id}
                  className={`w-full text-left p-3 rounded-md border transition-colors ${
                    aiModel === opt.id
                      ? 'bg-amber-500/10 border-amber-500 text-amber-100'
                      : 'bg-[#0B111E] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{opt.label}</span>
                    <span className="text-[11px] font-mono text-slate-400">{opt.id}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{opt.note}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Save Export / Import */}
          <div className="space-y-2.5 pt-4 border-t border-slate-800">
            <h3 className="text-xs font-semibold text-slate-300">Save Management (Auto-saved to Browser)</h3>
            {error && <p className="text-xs text-red-400">{error}</p>}
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onExportSave}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                Export Save (.json)
              </button>

              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleFile}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                Import Save (.json)
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetNewGame();
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-red-800/80 bg-red-950/40 hover:bg-red-900/50 text-xs font-medium text-red-200 ml-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New Career
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
