import React, { useState } from 'react';
import { Landmark, Send, X } from 'lucide-react';
import type { GameState } from '../types/game';

interface AllPartySummitModalProps {
  open: boolean;
  state: GameState;
  aiBusy: boolean;
  onNegotiate: (proposal: string) => Promise<void>;
  onClose: () => void;
}

const PRESET_PROPOSALS = [
  'Propose a Joint Parliamentary Committee (JPC) with proportional opposition seats to break the floor deadlock.',
  'Request bipartisan national unity resolution on border security & economic stability, deferring contentious bills by one session.',
  'Offer special federal fiscal devolution grants to regional parties in exchange for smooth passage of the GST & Healthcare bills.',
];

export const AllPartySummitModal: React.FC<AllPartySummitModalProps> = ({
  open,
  state,
  aiBusy,
  onNegotiate,
  onClose,
}) => {
  const [proposal, setProposal] = useState('');

  if (!open) return null;

  const handleSubmit = async (text: string) => {
    if (!text.trim() || aiBusy) return;
    await onNegotiate(text.trim());
    setProposal('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="summit-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-700 bg-[#111827] text-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Landmark className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <div>
              <h2 id="summit-title" className="text-base font-semibold">
                All-Party Parliamentary Summit · Rashtrapati Bhavan & Sansad Annex
              </h2>
              <p className="text-xs text-slate-400">
                Negotiate directly with party floor leaders to defuse national crises or unlock legislative consensus.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close summit modal"
            className="p-1 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Attending Leaders Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {state.parties.slice(0, 4).map((p) => (
              <div key={p.id} className="p-2.5 rounded bg-[#0B111E] border border-slate-800 text-xs">
                <div className="font-semibold text-slate-100 truncate">{p.leaderName}</div>
                <div className="text-slate-400 font-mono mt-0.5">
                  {p.shortName} · {p.seats} MPs
                </div>
              </div>
            ))}
          </div>

          {/* Preset Diplomatic Positions */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-300">Quick Negotiation Positions (1 AP)</h3>
            {PRESET_PROPOSALS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                disabled={aiBusy || state.actionPoints < 1}
                onClick={() => handleSubmit(preset)}
                className="w-full text-left p-3 rounded-md border border-slate-800 bg-[#0B111E] hover:border-amber-500/60 hover:text-amber-100 disabled:opacity-50 text-xs text-slate-300 transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Custom Free-Text AI Negotiation */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit(proposal);
            }}
            className="space-y-2 pt-3 border-t border-slate-800"
          >
            <label htmlFor="summit-proposal" className="block text-xs font-semibold text-slate-300">
              Custom Floor Proposal (Evaluated by {state.aiModel})
            </label>
            <textarea
              id="summit-proposal"
              rows={3}
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
              placeholder="Write your exact diplomatic offer, concession, or ultimatum to the President and floor leaders..."
              className="w-full p-3 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-md border border-slate-700 text-xs text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={aiBusy || !proposal.trim() || state.actionPoints < 1}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
              >
                <Send className="w-3.5 h-3.5" />
                {aiBusy ? 'Negotiating...' : 'Table Proposal (1 AP)'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
