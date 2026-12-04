import React from 'react';
import { Flag, Handshake, Megaphone, ShieldAlert, Vote } from 'lucide-react';
import { calculateLokSabhaProjection, MAJORITY_MARK, TOTAL_LOK_SABHA_SEATS } from '../../engine/gameEngine';
import type { GameState } from '../../types/game';

interface ElectionsTabProps {
  state: GameState;
  onCampaignAction: (action: 'MegaRally' | 'BoothDrive' | 'TicketDistribution') => void;
  onToggleCoalitionAlly: (partyId: string) => void;
  onTriggerFloorTest: () => void;
  onCallSnapElection: () => void;
}

export const ElectionsTab: React.FC<ElectionsTabProps> = ({
  state,
  onCampaignAction,
  onToggleCoalitionAlly,
  onTriggerFloorTest,
  onCallSnapElection,
}) => {
  const projection = calculateLokSabhaProjection(state);
  const playerInRuling = state.coalitionPartnerIds.includes(state.player.partyId);
  const playerAllianceSeats = playerInRuling
    ? projection.rulingCoalitionSeats
    : projection.oppositionAllianceSeats;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-50">
            Elections & Campaign War Room · 543-Seat Lok Sabha Tracker
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Next Scheduled General Election: {state.monthsToElection} Months · Majority Mark: {MAJORITY_MARK}/
            {TOTAL_LOK_SABHA_SEATS} · Your Alliance Projected: {playerAllianceSeats} Seats
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={state.actionPoints < 1}
            onClick={onTriggerFloorTest}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-red-800 bg-red-950/40 hover:bg-red-900/50 disabled:opacity-50 text-red-200 text-xs font-semibold whitespace-nowrap"
          >
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            {playerInRuling ? 'Call Confidence Floor Test (1 AP)' : 'Move No-Confidence Motion (1 AP)'}
          </button>

          {state.player.role === 'PM' && (
            <button
              type="button"
              onClick={onCallSnapElection}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap"
            >
              <Vote className="w-3.5 h-3.5" aria-hidden="true" />
              Dissolve House & Hold General Election Now
            </button>
          )}
        </div>
      </div>

      {/* 543-Seat Proportional Projection Bar */}
      <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">
            Live Lok Sabha Seat Projection (543 Constituencies Scaled)
          </h2>
          <span className="text-xs font-mono text-slate-300 tabular-nums">
            Ruling Coalition: <strong className="text-amber-400">{projection.rulingCoalitionSeats}</strong> ·
            Opposition Front: <strong className="text-sky-400">{projection.oppositionAllianceSeats}</strong> · Majority:{' '}
            {MAJORITY_MARK}
          </span>
        </div>

        {/* Stacked Party Bar with 272 Majority Marker */}
        <div className="relative pt-6">
          <div
            className="absolute top-6 bottom-0 w-px bg-slate-100 z-10"
            style={{ left: `${(MAJORITY_MARK / TOTAL_LOK_SABHA_SEATS) * 100}%` }}
            aria-hidden="true"
          >
            <span className="absolute -top-5 -translate-x-1/2 text-[11px] font-mono text-slate-200 whitespace-nowrap">
              272 Majority
            </span>
          </div>
          <div className="h-7 w-full rounded overflow-hidden flex bg-slate-900 border border-slate-800">
            {state.parties.map((p) => {
              const seats = projection.byParty[p.id] ?? 0;
              const pct = (seats / TOTAL_LOK_SABHA_SEATS) * 100;
              return (
                <div
                  key={p.id}
                  style={{ width: `${pct}%`, backgroundColor: p.color }}
                  title={`${p.name}: ${seats} seats`}
                  className="h-full flex items-center justify-center text-[11px] font-mono font-bold text-slate-950 overflow-hidden"
                >
                  {seats >= 35 ? `${p.shortName} ${seats}` : ''}
                </div>
              );
            })}
          </div>
        </div>

        {/* Party Breakdown Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
          {state.parties.map((p) => {
            const proj = projection.byParty[p.id] ?? 0;
            const delta = proj - p.seats;
            const inRuling = state.coalitionPartnerIds.includes(p.id);
            return (
              <div key={p.id} className="p-3 rounded bg-[#0B111E] border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                    <span
                      className="inline-block w-2 h-2 rounded-xs"
                      style={{ backgroundColor: p.color }}
                      aria-hidden="true"
                    />
                    {p.shortName}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {inRuling ? 'Treasury' : 'Opposition'}
                  </span>
                </div>
                <div className="text-lg font-mono font-bold text-slate-50 tabular-nums">
                  {proj}{' '}
                  <span
                    className={`text-xs font-normal ${
                      delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-red-400' : 'text-slate-500'
                    }`}
                  >
                    ({delta >= 0 ? `+${delta}` : delta})
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 truncate">Current: {p.seats} MPs</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Campaign War Room Operations */}
      <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
        <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-amber-400" aria-hidden="true" />
          Active Campaign & Booth Management
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            type="button"
            disabled={state.actionPoints < 1 || state.finances.partyTreasuryCr < 30}
            onClick={() => onCampaignAction('MegaRally')}
            className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
          >
            <div className="text-sm font-semibold text-slate-100">National Mega Rally Blitz</div>
            <p className="text-xs text-slate-400">
              Fly across 4 battleground states with live TV coverage to swing undecided voters.
            </p>
            <div className="text-[11px] font-mono text-amber-400">1 AP · -₹30Cr Party · +4 Nat Pop, +3 State</div>
          </button>

          <button
            type="button"
            disabled={state.actionPoints < 1 || state.finances.partyTreasuryCr < 20}
            onClick={() => onCampaignAction('BoothDrive')}
            className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
          >
            <div className="text-sm font-semibold text-slate-100">Panna Pramukh / Booth Mobilization</div>
            <p className="text-xs text-slate-400">
              Strengthen polling booth committees in your home constituency and key districts.
            </p>
            <div className="text-[11px] font-mono text-emerald-400">1 AP · -₹20Cr Party · +5 Cadre, +4 Seat Pop</div>
          </button>

          <button
            type="button"
            disabled={state.actionPoints < 1}
            onClick={() => onCampaignAction('TicketDistribution')}
            className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
          >
            <div className="text-sm font-semibold text-slate-100">Conduct Winnability Ticket Audit</div>
            <p className="text-xs text-slate-400">
              Drop anti-incumbent MPs and reward loyalists to boost seat conversion and party trust.
            </p>
            <div className="text-[11px] font-mono text-amber-400">1 AP · +4 Party Trust, +3 Loyal MPs</div>
          </button>
        </div>
      </section>

      {/* Coalition & Grand Alliance Negotiator */}
      <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Handshake className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Coalition & Grand Alliance Seat-Sharing Pact
          </h2>
          <span className="text-xs font-mono text-slate-400">
            Invite regional partners into your alliance (costs ₹35Cr Party & 1 AP)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.parties
            .filter((p) => p.id !== state.player.partyId)
            .map((p) => {
              const isAllied = playerInRuling
                ? state.coalitionPartnerIds.includes(p.id)
                : state.grandAllianceIds.includes(p.id);
              return (
                <div
                  key={p.id}
                  className="p-3.5 rounded-md bg-[#0B111E] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                      <Flag className="w-3.5 h-3.5" style={{ color: p.color }} aria-hidden="true" />
                      {p.name} ({p.shortName})
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      Leader: {p.leaderName} · Proj. {projection.byParty[p.id]} Seats
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={state.actionPoints < 1 || (!isAllied && state.finances.partyTreasuryCr < 35)}
                    onClick={() => onToggleCoalitionAlly(p.id)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap disabled:opacity-50 ${
                      isAllied
                        ? 'border border-red-800 bg-red-950/30 text-red-200 hover:bg-red-950/60'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {isAllied ? 'Drop Partner' : 'Seal Alliance (₹35Cr)'}
                  </button>
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
};
