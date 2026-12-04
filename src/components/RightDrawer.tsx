import React, { useState } from 'react';
import { Newspaper, Send, Sparkles, Zap } from 'lucide-react';
import type { GameState } from '../types/game';

interface RightDrawerProps {
  state: GameState;
  aiBusy: boolean;
  onCustomManeuver: (text: string) => Promise<void>;
  onTriggerDynamicScenario: () => Promise<void>;
}

export const RightDrawer: React.FC<RightDrawerProps> = ({
  state,
  aiBusy,
  onCustomManeuver,
  onTriggerDynamicScenario,
}) => {
  const [subTab, setSubTab] = useState<'ticker' | 'strategist'>('strategist');
  const [maneuverText, setManeuverText] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maneuverText.trim() || aiBusy) return;
    const text = maneuverText.trim();
    setManeuverText('');
    await onCustomManeuver(text);
  };

  return (
    <aside
      aria-label="Live Ticker and Political Strategist"
      className="w-80 xl:w-88 shrink-0 border-l border-slate-800 bg-[#0F172A] flex flex-col h-[calc(100vh-57px)] sticky top-[57px]"
    >
      {/* Segmented Switcher */}
      <div className="p-2.5 border-b border-slate-800 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setSubTab('strategist')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
            subTab === 'strategist'
              ? 'bg-slate-800 text-amber-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          AI Strategist
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ticker')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
            subTab === 'ticker'
              ? 'bg-slate-800 text-amber-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
          Live Wire ({state.newsTicker.length})
        </button>
      </div>

      {subTab === 'strategist' ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-200">Custom Political Maneuver</h2>
              <span className="text-[11px] font-mono text-slate-400">{state.aiModel}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Invent any strategy—backchannel truce, padayatra, surprise press dossier, or state alliance pitch.
              Evaluated with structured state impacts.
            </p>
            <form onSubmit={handleSubmit} className="space-y-2">
              <label htmlFor="custom-maneuver-input" className="sr-only">
                Describe your custom political maneuver
              </label>
              <textarea
                id="custom-maneuver-input"
                rows={3}
                value={maneuverText}
                onChange={(e) => setManeuverText(e.target.value)}
                placeholder="e.g., Launch a 500km Kisan Nyay Padayatra across western UP demanding guaranteed procurement..."
                className="w-full p-2.5 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100 placeholder:text-slate-500 resize-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={aiBusy || !maneuverText.trim() || state.actionPoints < 1}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs transition-colors"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  {aiBusy ? 'Evaluating...' : 'Execute Move (1 AP)'}
                </button>
              </div>
            </form>

            <button
              type="button"
              disabled={aiBusy}
              onClick={onTriggerDynamicScenario}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md border border-slate-700 bg-slate-900 hover:border-amber-500/60 hover:text-amber-300 disabled:opacity-50 text-slate-200 text-xs font-medium transition-colors"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              {aiBusy ? 'Generating Scenario...' : 'Trigger Dynamic AI Scenario'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-300">Recent AI Resolutions</h3>
            {state.aiHistory.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                No custom AI maneuvers executed yet. Draft a custom bill, deliver an unscripted speech, or trigger a
                dynamic scenario above.
              </p>
            ) : (
              state.aiHistory.map((item) => (
                <div key={item.id} className="p-3 rounded-md bg-[#0B111E] border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Month {item.turn}</span>
                    <span>{item.source === 'gemini' ? item.model : 'Local Engine'}</span>
                  </div>
                  <div className="text-xs font-medium text-amber-300">{item.prompt}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.narrative}</p>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/80">
          {state.newsTicker.map((item) => (
            <article key={item.id} className="p-3.5 space-y-1 hover:bg-slate-900/50 transition-colors">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className={item.category === 'Crisis' ? 'text-red-400 font-semibold' : 'text-amber-400'}>
                  {item.category}
                </span>
                <span>{item.dateLabel}</span>
              </div>
              <h3 className="text-xs font-semibold text-slate-100 leading-snug">{item.headline}</h3>
              {item.impactSummary && (
                <p className="text-[11px] text-slate-400 leading-relaxed">{item.impactSummary}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </aside>
  );
};
