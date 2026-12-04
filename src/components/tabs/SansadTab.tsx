import React, { useState } from 'react';
import { FilePlus2, Landmark, Mic, Scale, ShieldAlert, Vote } from 'lucide-react';
import {
  calculateSpeakerMicChance,
  getTenthScheduleStatus,
} from '../../engine/gameEngine';
import type { Bill, GameState } from '../../types/game';

interface SansadTabProps {
  state: GameState;
  aiBusy: boolean;
  onRequestMic: (method: 'ZeroHour' | 'LobbyWhip' | 'WellProtest') => void;
  onDeliverSpeech: (topic: string, isCustom: boolean) => Promise<void>;
  onDraftCustomBill: (titleAndIntent: string) => Promise<void>;
  onAdvanceBillStage: (billId: string, action: 'Approve' | 'Debate' | 'Amend' | 'IssueWhip') => void;
  onVoteBill: (billId: string, vote: 'Aye' | 'No' | 'Abstain') => void;
  onOpenSummit: () => void;
}

const SPEECH_TOPICS = [
  { id: 'constituency', label: 'Local Constituency Infrastructure & Drinking Water Crisis' },
  { id: 'inflation', label: 'Essential Commodities Inflation & Middle-Class Tax Relief' },
  { id: 'jobs', label: 'Youth Unemployment & Public Exam Paper Leak Accountability' },
  { id: 'scam', label: 'Demand JPC Inquiry into Alleged Ministry Procurement Irregularities' },
  { id: 'security', label: 'Border Readiness, Sovereign Defense & Internal Security' },
];

export const SansadTab: React.FC<SansadTabProps> = ({
  state,
  aiBusy,
  onRequestMic,
  onDeliverSpeech,
  onDraftCustomBill,
  onAdvanceBillStage,
  onVoteBill,
  onOpenSummit,
}) => {
  const [selectedTopic, setSelectedTopic] = useState(SPEECH_TOPICS[0].label);
  const [customSpeech, setCustomSpeech] = useState('');
  const [customBillInput, setCustomBillInput] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | 'ACTIVE' | 'RESOLVED'>('ALL');

  const micChance = calculateSpeakerMicChance(state);
  const tenth = getTenthScheduleStatus(state);
  const isRecess = state.session === 'Recess';

  const filteredBills = state.bills.filter((b) => {
    if (stageFilter === 'ACTIVE') return !['Passed', 'Defeated', 'Struck Down'].includes(b.stage);
    if (stageFilter === 'RESOLVED') return ['Passed', 'Defeated', 'Struck Down'].includes(b.stage);
    return true;
  });

  const handleBillDraftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customBillInput.trim() || aiBusy || state.actionPoints < 1) return;
    const text = customBillInput.trim();
    setCustomBillInput('');
    await onDraftCustomBill(text);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-50">Sansad Bhavan · Lok Sabha Floor & Legislation</h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Current Session: {state.session} · 10th Schedule Split Threshold: {tenth.loyalMPs}/{tenth.requiredForSplit}{' '}
            Loyal MPs ({tenth.canLegallySplit ? '2/3rds Split Shield Active' : 'Whip Binding'})
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSummit}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-slate-700 bg-slate-900 hover:border-amber-500/60 hover:text-amber-300 text-xs font-medium text-slate-200 whitespace-nowrap"
        >
          <Landmark className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          All-Party Meeting
        </button>
      </div>

      {/* Top Row: Speaker's Mic Studio + 10th Schedule Whip Monitor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Speaker's Mic & Zero Hour */}
        <section className="xl:col-span-8 min-w-0 p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Mic className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Speaker's Mic & Zero Hour Floor Debate
            </h2>
            <span className="text-xs font-mono text-slate-300">
              {state.micGrantedThisTurn
                ? 'Mic Status: GRANTED THIS TURN'
                : `Call Probability: ${micChance}% (Seniority ${state.player.seniority} · Whip ${state.player.whipFavor})`}
            </span>
          </div>

          {isRecess && (
            <div className="p-3 rounded bg-slate-900 border border-slate-800 text-xs text-amber-300">
              Parliament is currently in Inter-Session Recess. You may still file advance notices, draft bills, or
              convene an Emergency All-Party Summit.
            </div>
          )}

          {!state.micGrantedThisTurn ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                As a {state.player.role === 'MINISTER' ? 'Union Minister' : 'Member of Parliament'}, floor speaking time
                is not automatic. File a Zero Hour Notice, lobby your Party Whip, or stage a Well-of-the-House protest to
                force the Speaker's recognition.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={state.actionPoints < 1}
                  onClick={() => onRequestMic('ZeroHour')}
                  className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap"
                >
                  Apply Zero Hour / Question Hour ({micChance}% · 1 AP)
                </button>
                <button
                  type="button"
                  disabled={state.actionPoints < 1}
                  onClick={() => onRequestMic('LobbyWhip')}
                  className="px-4 py-2 rounded-md border border-slate-700 bg-slate-900 hover:border-slate-500 disabled:opacity-50 text-slate-200 text-xs font-medium whitespace-nowrap"
                >
                  Lobby Party Whip (+15 Whip Favor · 1 AP)
                </button>
                <button
                  type="button"
                  disabled={state.actionPoints < 1}
                  onClick={() => onRequestMic('WellProtest')}
                  className="px-4 py-2 rounded-md border border-red-800/80 bg-red-950/30 hover:bg-red-950/60 disabled:opacity-50 text-red-200 text-xs font-medium whitespace-nowrap"
                >
                  Storm Well of the House (+Buzz, -Whip · 1 AP)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Preset Issue Speech */}
              <div className="space-y-2">
                <label htmlFor="speech-topic" className="block text-xs font-medium text-slate-300">
                  Select Parliamentary Issue to Raise on the Floor
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5 min-w-0">
                  <select
                    id="speech-topic"
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    className="flex-1 min-w-0 w-full px-3 py-2 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100 truncate"
                  >
                    {SPEECH_TOPICS.map((t) => (
                      <option key={t.id} value={t.label}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={aiBusy || state.actionPoints < 1}
                    onClick={() => onDeliverSpeech(selectedTopic, false)}
                    className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0"
                  >
                    Deliver Floor Speech (1 AP)
                  </button>
                </div>
              </div>

              {/* Custom Speech Evaluated by Gemini */}
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <label htmlFor="custom-speech" className="block text-xs font-medium text-slate-300">
                  Or Deliver Unscripted Custom Speech (Evaluated by {state.aiModel})
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5 min-w-0">
                  <input
                    id="custom-speech"
                    type="text"
                    value={customSpeech}
                    onChange={(e) => setCustomSpeech(e.target.value)}
                    placeholder="Type your exact Lok Sabha speech argument or challenge to Treasury benches..."
                    className="flex-1 min-w-0 w-full px-3 py-2 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={aiBusy || !customSpeech.trim() || state.actionPoints < 1}
                    onClick={async () => {
                      const txt = customSpeech.trim();
                      setCustomSpeech('');
                      await onDeliverSpeech(txt, true);
                    }}
                    className="px-4 py-2 rounded-md border border-amber-500/70 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-50 text-amber-200 font-semibold text-xs whitespace-nowrap shrink-0"
                  >
                    {aiBusy ? 'Scoring Speech...' : 'Deliver Custom Speech (1 AP)'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 10th Schedule & Party Whip Box */}
        <section className="xl:col-span-4 min-w-0 p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-3">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-400" aria-hidden="true" />
            10th Schedule & Anti-Defection Law
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Defying a Three-Line Party Whip during a Division Vote risks Speaker disqualification—unless you command at
            least two-thirds of your party's MPs for a legal split/merger.
          </p>
          <div className="p-3 rounded bg-[#0B111E] border border-slate-800 space-y-1.5 text-xs font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-400">Your Party Lok Sabha Seats</span>
              <span className="text-slate-100">{tenth.partySeats}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">2/3rds Split Requirement</span>
              <span className="text-amber-400">{tenth.requiredForSplit} MPs</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Your Loyal MP Faction</span>
              <span className={tenth.canLegallySplit ? 'text-emerald-400 font-semibold' : 'text-slate-100'}>
                {tenth.loyalMPs} MPs
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-300 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {tenth.canLegallySplit
                ? 'Legal split threshold met! You can defy Whips or engineer a breakaway party without disqualification.'
                : `Recruit ${Math.max(0, tenth.requiredForSplit - tenth.loyalMPs)} more MPs in Backroom Deals to neutralize Anti-Defection penalties.`}
            </span>
          </div>
        </section>
      </div>

      {/* Draft Custom Bill via Gemini */}
      <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <FilePlus2 className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Draft Custom Legislation (AI Legislative Counsel)
          </h2>
          <span className="text-xs font-mono text-slate-400">Structured Bill Impacts · 1 AP</span>
        </div>
        <form onSubmit={handleBillDraftSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <label htmlFor="custom-bill-input" className="sr-only">
            Custom bill title and core provisions
          </label>
          <input
            id="custom-bill-input"
            type="text"
            value={customBillInput}
            onChange={(e) => setCustomBillInput(e.target.value)}
            placeholder="e.g., Right to Clean Urban Air & EV Public Transit Act — mandates electric buses in 50 cities..."
            className="flex-1 px-3 py-2 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
          />
          <button
            type="submit"
            disabled={aiBusy || !customBillInput.trim() || state.actionPoints < 1}
            className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap"
          >
            {aiBusy ? 'Drafting Bill...' : 'Draft Custom Bill (1 AP)'}
          </button>
        </form>
      </section>

      {/* Legislative Calendar & Bills */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-100">
            Parliamentary Bills & Division Pipeline ({filteredBills.length})
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-md bg-slate-900 border border-slate-800">
            {(['ALL', 'ACTIVE', 'RESOLVED'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStageFilter(f)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  stageFilter === f ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f === 'ALL' ? 'All Bills' : f === 'ACTIVE' ? 'Pending' : 'Voted'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredBills.map((bill: Bill) => {
            const sponsor = state.parties.find((p) => p.id === bill.sponsorPartyId);
            const isResolved = ['Passed', 'Defeated', 'Struck Down'].includes(bill.stage);
            return (
              <article
                key={bill.id}
                className="p-4 rounded-lg border border-slate-800 bg-[#111827] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                      <span className="text-amber-400">{bill.shortCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{bill.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>Sponsor: {sponsor?.shortName ?? 'MP'}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          bill.stage === 'Passed'
                            ? 'text-emerald-400 font-semibold'
                            : bill.stage === 'Defeated' || bill.stage === 'Struck Down'
                            ? 'text-red-400 font-semibold'
                            : 'text-slate-200 font-semibold'
                        }
                      >
                        Stage: {bill.stage}
                      </span>
                      {bill.whipIssued && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-red-400">3-Line Whip Active</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-50">{bill.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{bill.summary}</p>
                  </div>

                  {isResolved && bill.ayes !== undefined && (
                    <div className="text-right font-mono text-xs tabular-nums shrink-0 p-2.5 rounded bg-[#0B111E] border border-slate-800">
                      <div className="text-emerald-400">Ayes: {bill.ayes}</div>
                      <div className="text-red-400">Noes: {bill.noes}</div>
                    </div>
                  )}
                </div>

                {/* Floor Debate Log */}
                {bill.debateLog.length > 0 && (
                  <div className="p-3 rounded bg-[#0B111E] border border-slate-800/90 space-y-1.5">
                    {bill.debateLog.slice(-3).map((d, i) => (
                      <div key={i} className="text-xs text-slate-300">
                        <span className="font-semibold text-slate-100">{d.speaker}</span>{' '}
                        <span className="font-mono text-[11px] text-slate-400">
                          ({d.party} · {d.stance}):
                        </span>{' '}
                        “{d.text}”
                      </div>
                    ))}
                  </div>
                )}

                {/* Actions */}
                {!isResolved && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {(bill.stage === 'Draft' || bill.stage === 'Cabinet') && (
                      <button
                        type="button"
                        disabled={state.actionPoints < 1}
                        onClick={() => onAdvanceBillStage(bill.id, 'Approve')}
                        className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-medium text-slate-100"
                      >
                        {bill.stage === 'Draft' ? 'Move to Cabinet / List (1 AP)' : 'Introduce in Lok Sabha (1 AP)'}
                      </button>
                    )}

                    {(bill.stage === 'Introduced' || bill.stage === 'Debate') && (
                      <>
                        <button
                          type="button"
                          disabled={state.actionPoints < 1}
                          onClick={() => onAdvanceBillStage(bill.id, 'Debate')}
                          className="px-3 py-1.5 rounded border border-slate-700 bg-slate-900 hover:border-slate-500 disabled:opacity-50 text-xs text-slate-200"
                        >
                          Hold Floor Debate (1 AP)
                        </button>
                        <button
                          type="button"
                          disabled={state.actionPoints < 1}
                          onClick={() => onAdvanceBillStage(bill.id, 'Amend')}
                          className="px-3 py-1.5 rounded border border-slate-700 bg-slate-900 hover:border-slate-500 disabled:opacity-50 text-xs text-slate-200"
                        >
                          Accept Compromise Amendment (+16 Votes · 1 AP)
                        </button>
                        {!bill.whipIssued && (state.player.role === 'PM' || state.player.role === 'LOP') && (
                          <button
                            type="button"
                            onClick={() => onAdvanceBillStage(bill.id, 'IssueWhip')}
                            className="px-3 py-1.5 rounded border border-amber-600/60 bg-amber-950/30 hover:bg-amber-950/60 text-xs text-amber-200"
                          >
                            Issue 3-Line Whip
                          </button>
                        )}
                        <div className="flex items-center gap-1.5 ml-auto">
                          <span className="text-[11px] font-mono text-slate-400 mr-1">Division Vote:</span>
                          <button
                            type="button"
                            disabled={state.actionPoints < 1}
                            onClick={() => onVoteBill(bill.id, 'Aye')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white"
                          >
                            <Vote className="w-3.5 h-3.5" aria-hidden="true" />
                            Vote Aye
                          </button>
                          <button
                            type="button"
                            disabled={state.actionPoints < 1}
                            onClick={() => onVoteBill(bill.id, 'No')}
                            className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs font-semibold text-white"
                          >
                            Vote No
                          </button>
                          <button
                            type="button"
                            disabled={state.actionPoints < 1}
                            onClick={() => onVoteBill(bill.id, 'Abstain')}
                            className="px-3 py-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-xs text-slate-300"
                          >
                            Abstain
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
