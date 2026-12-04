import React, { useState } from 'react';
import { Banknote, Handshake, ShieldAlert, Split, UserPlus } from 'lucide-react';
import { getTenthScheduleStatus } from '../../engine/gameEngine';
import type { GameState } from '../../types/game';

interface BackroomTabProps {
  state: GameState;
  onPoachNPC: (npcId: string, method: 'Slush' | 'Berth') => void;
  onFundFaction: () => void;
  onHandleDeal: (dealId: string, accept: boolean) => void;
  onPartyManeuver: (action: 'SplitNewParty' | 'DefectParty' | 'ChallengePresident', targetPartyId?: string) => void;
}

export const BackroomTab: React.FC<BackroomTabProps> = ({
  state,
  onPoachNPC,
  onFundFaction,
  onHandleDeal,
  onPartyManeuver,
}) => {
  const [defectTarget, setDefectTarget] = useState(
    state.parties.find((p) => p.id !== state.player.partyId)?.id ?? 'sjp'
  );
  const tenth = getTenthScheduleStatus(state);
  const pendingDeals = state.secretDeals.filter((d) => d.status === 'Pending');

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-50">
            Party, Faction & Backroom Realpolitik
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Slush Fund: ₹{state.finances.slushFundCr.toFixed(1)} Cr · Loyal MPs: {state.metrics.loyalMPs} · Corruption
            Exposure: {state.player.corruptionExposure}%
          </p>
        </div>

        <button
          type="button"
          disabled={state.actionPoints < 1 || state.finances.slushFundCr < 15}
          onClick={onFundFaction}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap"
        >
          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
          Fund Loyal MP Faction (-₹15Cr Slush · +3 Loyal MPs · 1 AP)
        </button>
      </div>

      {/* Secret Temptation & Corruption Deals Inbox */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Banknote className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Secret Backchannel Offers & Temptations ({pendingDeals.length})
          </h2>
          <span className="text-xs font-mono text-slate-400">High exposure triggers ED/CBI probes & stings</span>
        </div>

        {pendingDeals.length === 0 ? (
          <div className="p-4 rounded-lg border border-slate-800 bg-[#111827] text-xs text-slate-400">
            No pending secret offers this month. Corporate lobbyists and rival floor brokers send new deals periodically.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {pendingDeals.map((deal) => (
              <article
                key={deal.id}
                className="p-4 rounded-lg border border-amber-800/60 bg-[#111827] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-amber-400">
                    <span>{deal.category}</span>
                    <span>Expires Month {deal.expiresTurn}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-50">{deal.title}</h3>
                  <div className="text-[11px] text-slate-400">
                    From: {deal.senderName} ({deal.senderOrg})
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{deal.description}</p>
                  <div className="pt-2 text-[11px] font-mono text-slate-300 space-y-0.5">
                    <div>
                      Offer: <span className="text-amber-300">+₹{deal.slushOfferCr} Cr Slush</span>
                      {deal.whiteOfferCr > 0 ? ` · +₹${deal.whiteOfferCr} Cr White` : ''}
                    </div>
                    <div className="text-red-400">
                      Risk: +{deal.exposureDelta}% Exposure · Party Trust {deal.loyaltyDelta}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => onHandleDeal(deal.id, true)}
                    className="flex-1 py-1.5 px-3 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs"
                  >
                    Accept Deal
                  </button>
                  <button
                    type="button"
                    onClick={() => onHandleDeal(deal.id, false)}
                    className="flex-1 py-1.5 px-3 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs"
                  >
                    Reject (+Clean)
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* NPC Personality Matrix & Horse-Trading / Resort Politics */}
      <section className="rounded-lg border border-slate-800 bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Handshake className="w-4 h-4 text-amber-400" aria-hidden="true" />
            NPC Leader Personality Matrix & Horse-Trading ("Resort Politics")
          </h2>
          <span className="text-xs font-mono text-slate-400">High Greed + Low Loyalty = Easiest to Poach</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono bg-[#0B111E]/70">
                <th className="py-2.5 px-4">Leader & Party</th>
                <th className="py-2.5 px-4">Ideology</th>
                <th className="py-2.5 px-4 text-right">Ambition</th>
                <th className="py-2.5 px-4 text-right">Greed</th>
                <th className="py-2.5 px-4 text-right">Loyalty</th>
                <th className="py-2.5 px-4 text-right">Clean</th>
                <th className="py-2.5 px-4 text-right">MP Sway</th>
                <th className="py-2.5 px-4 text-right">Backroom Maneuver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {state.npcs.map((npc) => {
                const party = state.parties.find((p) => p.id === npc.partyId);
                return (
                  <tr key={npc.id} className="hover:bg-slate-900/50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-100">
                        {npc.name}{' '}
                        {npc.isPoached && <span className="font-mono text-emerald-400 ml-1">(BOUGHT)</span>}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {npc.role} · <span className="font-mono">{party?.shortName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{npc.ideology}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">{npc.ambition}</td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        npc.greed >= 65 ? 'text-amber-400 font-semibold' : 'text-slate-300'
                      }`}
                    >
                      {npc.greed}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        npc.loyalty <= 35 ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {npc.loyalty}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">{npc.cleanliness}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100 font-semibold">
                      {npc.seatStrength}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {npc.isPoached ? (
                        <span className="text-emerald-400 font-mono">Aligned to You</span>
                      ) : (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            disabled={state.actionPoints < 1 || state.finances.slushFundCr < 25}
                            onClick={() => onPoachNPC(npc.id, 'Slush')}
                            className="px-2.5 py-1 rounded border border-amber-700/70 bg-amber-950/30 hover:bg-amber-950/60 disabled:opacity-50 text-[11px] text-amber-200 whitespace-nowrap"
                          >
                            Bribe ₹25Cr
                          </button>
                          <button
                            type="button"
                            disabled={state.actionPoints < 1}
                            onClick={() => onPoachNPC(npc.id, 'Berth')}
                            className="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:border-slate-500 disabled:opacity-50 text-[11px] text-slate-200 whitespace-nowrap"
                          >
                            Promise Berth
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Party Rebellion, Split & Defection Controls */}
      <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Split className="w-4 h-4 text-amber-400" aria-hidden="true" />
            High-Stakes Party Maneuvers (Rebellion, Split & Defection)
          </h2>
          <span className="text-xs font-mono text-slate-400">
            2/3rds Anti-Defection Threshold: {tenth.loyalMPs}/{tenth.requiredForSplit} MPs
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded bg-[#0B111E] border border-slate-800 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-100">Challenge Sitting Party Leadership</h3>
            <p className="text-xs text-slate-400">
              Mobilize your loyalist faction to seize organizational control or become PM/LoP contender. Requires ≥30
              Loyal MPs.
            </p>
            <button
              type="button"
              disabled={state.actionPoints < 1 || state.metrics.loyalMPs < 30}
              onClick={() => onPartyManeuver('ChallengePresident')}
              className="w-full py-2 px-3 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-slate-100"
            >
              Launch Leadership Bid (1 AP)
            </button>
          </div>

          <div className="p-4 rounded bg-[#0B111E] border border-slate-800 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-100">Launch Breakaway Party</h3>
            <p className="text-xs text-slate-400">
              Walk out with your loyal MP faction to form a new independent sovereign party. Safe from disqualification
              if ≥{tenth.requiredForSplit} MPs.
            </p>
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onPartyManeuver('SplitNewParty')}
              className="w-full py-2 px-3 rounded border border-amber-600/70 bg-amber-950/30 hover:bg-amber-950/60 disabled:opacity-50 text-xs font-semibold text-amber-200"
            >
              Split & Launch New Party (1 AP)
            </button>
          </div>

          <div className="p-4 rounded bg-[#0B111E] border border-slate-800 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-100">Defect to Another Party</h3>
            <div className="flex gap-2">
              <select
                aria-label="Target party for defection"
                value={defectTarget}
                onChange={(e) => setDefectTarget(e.target.value)}
                className="flex-1 px-2.5 py-1.5 text-xs rounded bg-slate-900 border border-slate-700 text-slate-100"
              >
                {state.parties
                  .filter((p) => p.id !== state.player.partyId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.shortName} — {p.name}
                    </option>
                  ))}
              </select>
            </div>
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onPartyManeuver('DefectParty', defectTarget)}
              className="w-full py-2 px-3 rounded border border-red-800/80 bg-red-950/30 hover:bg-red-950/60 disabled:opacity-50 text-xs font-semibold text-red-200 flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              Cross Floor & Defect (1 AP)
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
