import React, { useState } from 'react';
import { Gavel, Scale, Shield, ShieldAlert } from 'lucide-react';
import type { GameState } from '../../types/game';

interface CourtsTabProps {
  state: GameState;
  onLegalAction: (
    caseId: string,
    action: 'HireSenior' | 'HireLuminary' | 'AnticipatoryBail' | 'HighCourtAppeal' | 'DelayHearing'
  ) => void;
  onWeaponizeAgency: (npcId: string, agency: 'ED' | 'CBI' | 'Income Tax') => void;
  onCustodyDirective: () => void;
}

export const CourtsTab: React.FC<CourtsTabProps> = ({
  state,
  onLegalAction,
  onWeaponizeAgency,
  onCustodyDirective,
}) => {
  const rivalNPCs = state.npcs.filter((n) => n.partyId !== state.player.partyId);
  const [targetNpcId, setTargetNpcId] = useState(rivalNPCs[0]?.id ?? '');
  const [agencyChoice, setAgencyChoice] = useState<'ED' | 'CBI' | 'Income Tax'>('ED');

  const canWeaponize =
    state.player.role === 'PM' ||
    (state.player.role === 'MINISTER' && state.player.assignedMinistryId === 'home');

  const playerCases = state.courtCases.filter((c) => c.target === 'Player');
  const rivalCases = state.courtCases.filter((c) => c.target === 'Rival');

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-50">Courts, Enforcement Agencies & Scandals</h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Clean Image: {state.player.cleanImage}% · Exposure: {state.player.corruptionExposure}% · Audit Risk:{' '}
            {state.player.auditRisk}% · Sympathy Wave: +{state.player.sympathyWave}%
          </p>
        </div>
      </div>

      {/* Judicial Custody Directive Panel (Active only when in Custody) */}
      {state.player.inCustodyTurns > 0 && (
        <section className="p-5 rounded-lg border border-red-700 bg-red-950/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-red-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400" aria-hidden="true" />
              Judicial Custody Mode Active ({state.player.inCustodyTurns} Months Remaining)
            </h2>
            <span className="text-xs font-mono text-amber-300">
              Max AP: 3/turn · Sympathy Wave: +{state.player.sympathyWave}%
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            You are currently remanded to Tihar Judicial Custody. Your political career continues—issue party
            directives through senior counsel and leverage the public sympathy wave while pursuing Supreme Court bail.
          </p>
          <button
            type="button"
            disabled={state.actionPoints < 1}
            onClick={onCustodyDirective}
            className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
          >
            Issue Letter from Jail via Counsel (+5 Sympathy Wave, +3 Cadre · 1 AP)
          </button>
        </section>
      )}

      {/* Player's Active Case Docket */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <Gavel className="w-4 h-4 text-amber-400" aria-hidden="true" />
          Cases & Inquiries Against You ({playerCases.length})
        </h2>

        {playerCases.length === 0 ? (
          <div className="p-4 rounded-lg border border-slate-800 bg-[#111827] text-xs text-slate-400">
            Your personal legal docket is currently clean. Keep corruption exposure low to avoid ED/CBI notices.
          </div>
        ) : (
          <div className="space-y-3">
            {playerCases.map((c) => {
              const closed = c.stage === 'Dismissed' || c.stage === 'Convicted';
              return (
                <article
                  key={c.id}
                  className="p-4 rounded-lg border border-slate-800 bg-[#111827] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                        <span className="text-amber-400">{c.agency}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            c.severity === 'Critical' || c.severity === 'High'
                              ? 'text-red-400 font-semibold'
                              : 'text-slate-300'
                          }
                        >
                          {c.severity} Severity
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Stage: {c.stage}</span>
                        <span aria-hidden="true">·</span>
                        <span>Bail: {c.bailStatus}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-100 mt-1">{c.title}</h3>
                    </div>

                    <div className="text-right font-mono text-xs tabular-nums">
                      <div className={c.convictionRisk >= 50 ? 'text-red-400 font-semibold' : 'text-amber-400'}>
                        Conviction Risk: {c.convictionRisk}%
                      </div>
                      <div className="text-slate-400">
                        Counsel: {c.advocateTier} · {closed ? 'Closed' : `${c.monthsRemaining}m to order`}
                      </div>
                    </div>
                  </div>

                  {!closed && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        disabled={state.finances.whiteWealthCr < 10 || c.advocateTier === 'Senior Advocate' || c.advocateTier === 'Constitutional Luminary'}
                        onClick={() => onLegalAction(c.id, 'HireSenior')}
                        className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs text-slate-100"
                      >
                        Hire Senior Advocate (-₹10Cr White)
                      </button>
                      <button
                        type="button"
                        disabled={state.finances.whiteWealthCr < 25 || c.advocateTier === 'Constitutional Luminary'}
                        onClick={() => onLegalAction(c.id, 'HireLuminary')}
                        className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
                      >
                        Retain SC Constitutional Luminary (-₹25Cr White)
                      </button>
                      <button
                        type="button"
                        disabled={state.actionPoints < 1 || state.finances.whiteWealthCr < 6 || c.bailStatus === 'Anticipatory Bail'}
                        onClick={() => onLegalAction(c.id, 'AnticipatoryBail')}
                        className="px-3 py-1.5 rounded border border-emerald-700 bg-emerald-950/30 hover:bg-emerald-950/60 disabled:opacity-50 text-xs text-emerald-200"
                      >
                        File Anticipatory Bail (-₹6Cr · 1 AP)
                      </button>
                      <button
                        type="button"
                        disabled={state.actionPoints < 1 || state.finances.whiteWealthCr < 8}
                        onClick={() => onLegalAction(c.id, 'HighCourtAppeal')}
                        className="px-3 py-1.5 rounded border border-slate-700 bg-slate-900 hover:border-slate-500 disabled:opacity-50 text-xs text-slate-200"
                      >
                        Appeal to HC / SC Stay (-15% Risk · -₹8Cr · 1 AP)
                      </button>
                      <button
                        type="button"
                        disabled={state.actionPoints < 1}
                        onClick={() => onLegalAction(c.id, 'DelayHearing')}
                        className="px-3 py-1.5 rounded border border-slate-700 bg-slate-900 hover:border-slate-500 disabled:opacity-50 text-xs text-slate-300"
                      >
                        Seek Adjournment (+3 Months · 1 AP)
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Executive Agency Leverage (PM / Home Minister Only) */}
      <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Central Agency Inquiries & Rival Probes
          </h2>
          <span className="text-xs font-mono text-slate-400">
            {canWeaponize ? 'PM / Home Affairs Authorization Available' : 'Requires PM or Home Minister Role'}
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Subtly directing central agencies against opposition leaders weakens their seat sway and party funds, but
          carries serious risks of judicial rebuke, international press criticism, and public sympathy waves for rivals.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            aria-label="Select rival leader for agency inquiry"
            value={targetNpcId}
            onChange={(e) => setTargetNpcId(e.target.value)}
            disabled={!canWeaponize}
            className="flex-1 px-3 py-2 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100 disabled:opacity-50"
          >
            {rivalNPCs.map((npc) => (
              <option key={npc.id} value={npc.id}>
                {npc.name} ({npc.role} · Cleanliness {npc.cleanliness})
              </option>
            ))}
          </select>

          <select
            aria-label="Select enforcement agency"
            value={agencyChoice}
            onChange={(e) => setAgencyChoice(e.target.value as 'ED' | 'CBI' | 'Income Tax')}
            disabled={!canWeaponize}
            className="px-3 py-2 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100 disabled:opacity-50"
          >
            <option value="ED">Enforcement Directorate (ED)</option>
            <option value="CBI">Central Bureau of Investigation (CBI)</option>
            <option value="Income Tax">Income Tax Survey</option>
          </select>

          <button
            type="button"
            disabled={!canWeaponize || state.actionPoints < 1 || !targetNpcId}
            onClick={() => onWeaponizeAgency(targetNpcId, agencyChoice)}
            className="px-4 py-2 rounded-md border border-red-800 bg-red-950/40 hover:bg-red-900/50 disabled:opacity-50 text-red-200 font-semibold text-xs whitespace-nowrap"
          >
            Initiate Agency Probe (1 AP)
          </button>
        </div>

        {/* Active Rival Cases */}
        {rivalCases.length > 0 && (
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <h3 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              Active Cases Against Rivals ({rivalCases.length})
            </h3>
            <div className="divide-y divide-slate-800/80">
              {rivalCases.map((rc) => (
                <div key={rc.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200">{rc.targetName}</span>
                    <span className="text-slate-400 ml-2">— {rc.title}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400">
                    {rc.agency} · {rc.stage} · Risk {rc.convictionRisk}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
