import React, { useMemo, useState } from 'react';
import { Globe2, Hammer, MapPin, Search } from 'lucide-react';
import { calculateLokSabhaProjection } from '../../engine/gameEngine';
import type { GameState } from '../../types/game';

interface GeographyTabProps {
  state: GameState;
  onFundProject: (projectId: string, skimKickback: boolean) => void;
  onStateTour: (stateId: string) => void;
}

export const GeographyTab: React.FC<GeographyTabProps> = ({
  state,
  onFundProject,
  onStateTour,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStateId, setSelectedStateId] = useState<string>('ALL');
  const [skimSelection, setSkimSelection] = useState<Record<string, boolean>>({});

  const projection = useMemo(() => calculateLokSabhaProjection(state), [state]);
  const homeConst = state.constituencies.find((c) => c.id === state.player.homeConstituencyId);
  const homeState = state.states.find((s) => s.id === state.player.homeStateId);

  const filteredStates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.states;
    return state.states.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.keyIssue.toLowerCase().includes(q)
    );
  }, [state.states, searchQuery]);

  const filteredConstituencies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.constituencies.filter((c) => {
      if (selectedStateId !== 'ALL' && c.stateId !== selectedStateId) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.stateName.toLowerCase().includes(q) ||
        c.mpName.toLowerCase().includes(q) ||
        c.keyDemand.toLowerCase().includes(q)
      );
    });
  }, [state.constituencies, selectedStateId, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-50">
            India Map Data · 17 States, 44 Named Seats & Constituency Works
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Home Seat: {homeConst?.name} ({homeState?.name}) · Seat Popularity: {state.metrics.constituencyPop}% ·
            MPLADS Balance: ₹{state.player.mpladsRemainingCr} Cr
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter states, seats, MPs..."
            aria-label="Filter states and constituencies"
            className="w-full pl-8 pr-3 py-2 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
          />
        </div>
      </div>

      {/* Home Constituency Development Projects (MPLADS & Kickback Skim) */}
      <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Hammer className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Constituency Development Works ({homeConst?.name})
          </h2>
          <span className="text-xs font-mono text-slate-400">
            MPLADS: ₹{state.player.mpladsRemainingCr} Cr · Party Treasury: ₹{state.finances.partyTreasuryCr.toFixed(0)}{' '}
            Cr
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {state.constituencyProjects.map((proj) => {
            const skim = Boolean(skimSelection[proj.id]);
            return (
              <div
                key={proj.id}
                className="p-4 rounded-md bg-[#0B111E] border border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">{proj.category}</span>
                    <span
                      className={
                        proj.status === 'Completed'
                          ? 'text-emerald-400 font-semibold'
                          : proj.status === 'Scandal Hit'
                          ? 'text-red-400 font-semibold'
                          : proj.status === 'In Progress'
                          ? 'text-amber-400'
                          : 'text-slate-400'
                      }
                    >
                      {proj.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100">{proj.name}</h3>
                  <div className="text-xs font-mono text-slate-400 tabular-nums">
                    Cost: ₹{proj.costCr} Cr · Reward: +{proj.seatPopReward}% Seat Pop
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-2">
                    <div
                      className={`h-full rounded-full ${
                        proj.status === 'Scandal Hit'
                          ? 'bg-red-500'
                          : proj.status === 'Completed'
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${proj.progress}%` }}
                    />
                  </div>
                </div>

                {proj.status === 'Planned' && (
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skim}
                        onChange={(e) =>
                          setSkimSelection((prev) => ({ ...prev, [proj.id]: e.target.checked }))
                        }
                        className="rounded border-slate-600 bg-slate-900 accent-amber-500"
                      />
                      Skim 15% kickback (+₹{(proj.costCr * 0.15).toFixed(1)}Cr Slush, scandal risk)
                    </label>
                    <button
                      type="button"
                      disabled={state.actionPoints < 1}
                      onClick={() => onFundProject(proj.id, skim)}
                      className="w-full py-1.5 px-3 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
                    >
                      Sanction & Fund Project (1 AP)
                    </button>
                  </div>
                )}

                {proj.status === 'In Progress' && (
                  <div className="text-[11px] font-mono text-amber-300">
                    Construction {proj.progress}% complete
                    {proj.skimmedKickback ? ' · Kickback skimmed' : ' · Quality audited'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 17 Major States Table */}
      <section className="rounded-lg border border-slate-800 bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-amber-400" aria-hidden="true" />
            17 Major Indian States · Standing & Seat Projection
          </h2>
          <span className="text-xs font-mono text-slate-400">Click Tour State to boost regional standing</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono bg-[#0B111E]/70">
                <th className="py-2.5 px-4">State</th>
                <th className="py-2.5 px-4 text-right">LS Seats</th>
                <th className="py-2.5 px-4">State Govt</th>
                <th className="py-2.5 px-4 text-right">Your Pop</th>
                <th className="py-2.5 px-4 text-right">Proj. Party Seats</th>
                <th className="py-2.5 px-4">Key Voter Issue</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredStates.map((st) => {
                const stateGovt = state.parties.find((p) => p.id === st.rulingPartyId);
                const projSeats = projection.byState[st.id]?.[state.player.partyId] ?? 0;
                return (
                  <tr key={st.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="py-2.5 px-4 font-semibold text-slate-100">
                      {st.name} <span className="font-mono text-slate-500 font-normal">({st.code})</span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-200">{st.totalSeats}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-300">{stateGovt?.shortName}</td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                        st.playerStatePop >= 55
                          ? 'text-emerald-400'
                          : st.playerStatePop < 42
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {st.playerStatePop}%
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-100">
                      {projSeats}/{st.totalSeats}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300">{st.keyIssue}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={state.actionPoints < 1}
                        onClick={() => onStateTour(st.id)}
                        className="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:border-amber-500 disabled:opacity-50 text-[11px] text-slate-200 whitespace-nowrap"
                      >
                        Tour & Rally (1 AP)
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 44 Named Lok Sabha Constituencies Directory */}
      <section className="rounded-lg border border-slate-800 bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Named Lok Sabha Constituencies ({filteredConstituencies.length} / {state.constituencies.length})
          </h2>
          <select
            aria-label="Filter constituencies by state"
            value={selectedStateId}
            onChange={(e) => setSelectedStateId(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
          >
            <option value="ALL">All 17 States</option>
            {state.states.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-[#0B111E]">
              <tr className="border-b border-slate-800 text-slate-400 font-mono">
                <th className="py-2.5 px-4">Constituency</th>
                <th className="py-2.5 px-4">State</th>
                <th className="py-2.5 px-4">Sitting MP</th>
                <th className="py-2.5 px-4">Party</th>
                <th className="py-2.5 px-4 text-right">Last Margin</th>
                <th className="py-2.5 px-4">Local Demand</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredConstituencies.map((c) => {
                const p = state.parties.find((pt) => pt.id === c.incumbentPartyId);
                const isHome = c.id === state.player.homeConstituencyId;
                return (
                  <tr key={c.id} className={isHome ? 'bg-amber-500/10' : 'hover:bg-slate-900/40'}>
                    <td className="py-2.5 px-4 font-semibold text-slate-100">
                      {c.name} {isHome && <span className="font-mono text-amber-400 ml-1">(YOUR SEAT)</span>}
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">{c.stateName}</td>
                    <td className="py-2.5 px-4 text-slate-200">{c.mpName}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-300">{p?.shortName}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                      +{c.marginPercent.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">{c.keyDemand}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
