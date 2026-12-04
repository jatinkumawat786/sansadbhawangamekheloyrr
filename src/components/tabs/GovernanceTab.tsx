import React from 'react';
import { Award, Building2, Lock, Megaphone, Sliders, Wrench } from 'lucide-react';
import type { GameState, MinistryId, PolicySliders } from '../../types/game';

interface GovernanceTabProps {
  state: GameState;
  onUpdatePolicy: (key: keyof PolicySliders, value: number) => void;
  onMinistryAction: (
    ministryId: MinistryId,
    action: 'Slider' | 'ReformDrive' | 'CleanTender' | 'SkimTender' | 'Reshuffle',
    value?: number
  ) => void;
  onOppositionAction: (action: 'BharatBandh' | 'ExposeMinistry' | 'EarlyCampaign') => void;
  onMPAction: (action: 'LobbyHighCommand' | 'CommitteeReport' | 'JanataDarbar') => void;
}

const POLICY_META: { key: keyof PolicySliders; label: string; hint: string }[] = [
  { key: 'economyProBusiness', label: 'Industrial & Ease-of-Business Incentives', hint: 'Boosts GDP & Corporate; may worry unions' },
  { key: 'agricultureSubsidy', label: 'Agriculture MSP & Fertilizer Subsidies', hint: 'Lifts Farmers & Rural Poor; raises fiscal deficit' },
  { key: 'welfareSpending', label: 'Direct Benefit Welfare & Food Security', hint: 'Boosts Rural Poor; can nudge inflation upward' },
  { key: 'infrastructureCapex', label: 'Highways, Rail & Urban Infrastructure Capex', hint: 'Lowers unemployment & lifts GDP over time' },
  { key: 'defenseBudget', label: 'Defense Modernization & Border Capex', hint: 'Strengthens National Security index' },
  { key: 'educationHealth', label: 'Public Education & District Healthcare', hint: 'Lifts Youth, Urban Middle & long-term jobs' },
  { key: 'taxationRate', label: 'Direct & GST Tax Intensity', hint: 'Shrinks Fiscal Deficit; dampens Urban Middle & GDP' },
];

export const GovernanceTab: React.FC<GovernanceTabProps> = ({
  state,
  onUpdatePolicy,
  onMinistryAction,
  onOppositionAction,
  onMPAction,
}) => {
  const sortedCabinet = [...state.ministries].sort((a, b) => b.performanceIndex - a.performanceIndex);
  const myMinistry = state.player.assignedMinistryId
    ? state.ministries.find((m) => m.id === state.player.assignedMinistryId)
    : null;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-xl font-bold text-slate-50">
          {state.player.role === 'PM'
            ? 'Executive Governance · National Policy & Union Cabinet'
            : state.player.role === 'MINISTER'
            ? `Portfolio Command · ${myMinistry?.name ?? 'Assigned Ministry'}`
            : state.player.role === 'LOP'
            ? 'Shadow Cabinet · Opposition Counter-Governance'
            : 'Constituency & Parliamentary Backbencher Desk'}
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          {state.player.role === 'MINISTER'
            ? 'Portfolio Restricted Mode: You control budgets, tenders, and reforms ONLY inside your assigned ministry. All other 7 ministries are read-only.'
            : state.player.role === 'PM'
            ? 'Adjust Union budget allocations and policy sliders, monitor ministry scorecards, and reshuffle underperforming ministers.'
            : state.player.role === 'LOP'
            ? 'Audit ruling ministries, expose procurement lapses, organize nationwide Bharat Bandh protests, and run continuous campaigning.'
            : 'Build seniority through Standing Committees, Janata Darbars, and High Command lobbying to earn a Cabinet berth.'}
        </p>
      </div>

      {/* MODE 1: PRIME MINISTER — FULL POLICY SLIDERS */}
      {state.player.role === 'PM' && (
        <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Union Budget & National Policy Sliders
            </h2>
            <span className="text-xs font-mono text-slate-400">Takes effect every Month Advance</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {POLICY_META.map((item) => (
              <div key={item.key} className="p-3.5 rounded bg-[#0B111E] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor={`policy-${item.key}`} className="font-medium text-slate-200">
                    {item.label}
                  </label>
                  <span className="font-mono font-semibold text-amber-400 tabular-nums">
                    {state.policies[item.key]}/100
                  </span>
                </div>
                <input
                  id={`policy-${item.key}`}
                  type="range"
                  min={15}
                  max={95}
                  value={state.policies[item.key]}
                  onChange={(e) => onUpdatePolicy(item.key, Number(e.target.value))}
                  className="w-full"
                />
                <p className="text-[11px] text-slate-400">{item.hint}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* MODE 3: CABINET MINISTER — DEDICATED ASSIGNED PORTFOLIO WORKSPACE */}
      {state.player.role === 'MINISTER' && myMinistry && (
        <section className="p-5 rounded-lg border border-amber-500/50 bg-[#111827] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-amber-300 flex items-center gap-2">
                <Building2 className="w-4 h-4" aria-hidden="true" />
                {myMinistry.name} — Exclusive Ministerial Controls
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Active Flagship Scheme: {myMinistry.activeScheme}</p>
            </div>
            <div className="text-right font-mono text-xs tabular-nums">
              <div className="text-slate-200">Budget: ₹{myMinistry.budgetCrores.toLocaleString()} Cr</div>
              <div className="text-slate-400">Pending Tenders: {myMinistry.pendingTenders}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
            <div className="p-3 rounded bg-[#0B111E] border border-slate-800">
              <div className="text-slate-400 font-sans">Performance Index</div>
              <div className="text-lg font-semibold text-emerald-400 mt-0.5">{myMinistry.performanceIndex}/100</div>
            </div>
            <div className="p-3 rounded bg-[#0B111E] border border-slate-800">
              <div className="text-slate-400 font-sans">Public Approval</div>
              <div className="text-lg font-semibold text-slate-100 mt-0.5">{myMinistry.publicApproval}%</div>
            </div>
            <div className="p-3 rounded bg-[#0B111E] border border-slate-800">
              <div className="text-slate-400 font-sans">Ministry Exposure</div>
              <div
                className={`text-lg font-semibold mt-0.5 ${
                  myMinistry.corruptionExposure >= 50 ? 'text-red-400' : 'text-amber-400'
                }`}
              >
                {myMinistry.corruptionExposure}%
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded bg-[#0B111E] border border-slate-800 space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="ministry-intensity" className="text-slate-200 font-medium">
                Departmental Execution & Capex Intensity Slider
              </label>
              <span className="font-mono text-amber-400">{myMinistry.budgetSlider}/100</span>
            </div>
            <input
              id="ministry-intensity"
              type="range"
              min={20}
              max={95}
              value={myMinistry.budgetSlider}
              onChange={(e) => onMinistryAction(myMinistry.id, 'Slider', Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onMinistryAction(myMinistry.id, 'ReformDrive')}
              className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
            >
              Launch Flagship Scheme Audit (+Perf, +Approval · 1 AP)
            </button>
            <button
              type="button"
              disabled={state.actionPoints < 1 || myMinistry.pendingTenders <= 0}
              onClick={() => onMinistryAction(myMinistry.id, 'CleanTender')}
              className="px-4 py-2 rounded-md border border-emerald-700 bg-emerald-950/30 hover:bg-emerald-950/60 disabled:opacity-50 text-emerald-200 text-xs font-medium"
            >
              Award Transparent E-Tender (+Perf, -Exposure · 1 AP)
            </button>
            <button
              type="button"
              disabled={state.actionPoints < 1 || myMinistry.pendingTenders <= 0}
              onClick={() => onMinistryAction(myMinistry.id, 'SkimTender')}
              className="px-4 py-2 rounded-md border border-red-800 bg-red-950/30 hover:bg-red-950/60 disabled:opacity-50 text-red-200 text-xs font-medium"
            >
              Inflate Tender & Skim Kickback (+₹30Cr Slush, +15 Exposure · 1 AP)
            </button>
          </div>
          <p className="text-[11px] font-mono text-slate-400">
            Promotion Rule: Rank #1 on Cabinet Scorecard with ≥76% Party Trust earns automatic promotion to Finance/Home.
            Dropping below 36 Performance or above 78 Exposure triggers Cabinet Reshuffle sacking.
          </p>
        </section>
      )}

      {/* MODE 2: LEADER OF OPPOSITION TOOLS */}
      {state.player.role === 'LOP' && (
        <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Opposition Agitation & Shadow Governance Operations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onOppositionAction('BharatBandh')}
              className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
            >
              <div className="text-sm font-semibold text-slate-100">Call Nationwide Bharat Bandh</div>
              <p className="text-xs text-slate-400">Mobilize cadres & trade unions across states against inflation.</p>
              <div className="text-[11px] font-mono text-amber-400">1 AP · -₹25Cr Party · +Cadre, +Buzz</div>
            </button>
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onOppositionAction('ExposeMinistry')}
              className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
            >
              <div className="text-sm font-semibold text-slate-100">Release Shadow Ministry Dossier</div>
              <p className="text-xs text-slate-400">Publish CAG-style exposé on the most exposed ruling ministry.</p>
              <div className="text-[11px] font-mono text-amber-400">1 AP · +Nat Pop, +Rival Exposure</div>
            </button>
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onOppositionAction('EarlyCampaign')}
              className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
            >
              <div className="text-sm font-semibold text-slate-100">Run Continuous Early Yatra</div>
              <p className="text-xs text-slate-400">Tour swing states ahead of poll cycle to expand Grand Alliance wave.</p>
              <div className="text-[11px] font-mono text-amber-400">1 AP · -₹20Cr Party · +State & Nat Pop</div>
            </button>
          </div>
        </section>
      )}

      {/* MODE 4: LOCAL MP / BACKBENCHER TOOLS */}
      {state.player.role === 'MP' && (
        <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Grassroots MP & Career Climb Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onMPAction('JanataDarbar')}
              className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
            >
              <div className="text-sm font-semibold text-slate-100">Host Constituency Janata Darbar</div>
              <p className="text-xs text-slate-400">Solve pension, ration, and road grievances directly with voters.</p>
              <div className="text-[11px] font-mono text-emerald-400">1 AP · +4 Seat Pop, +2 Cadre</div>
            </button>
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onMPAction('CommitteeReport')}
              className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
            >
              <div className="text-sm font-semibold text-slate-100">File Parliamentary Standing Committee Report</div>
              <p className="text-xs text-slate-400">Build policy credibility and seniority inside Sansad Bhavan.</p>
              <div className="text-[11px] font-mono text-amber-400">1 AP · +5 Seniority, +4 Whip Favor</div>
            </button>
            <button
              type="button"
              disabled={state.actionPoints < 1}
              onClick={() => onMPAction('LobbyHighCommand')}
              className="text-left p-4 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1.5"
            >
              <div className="text-sm font-semibold text-slate-100">Lobby Party High Command for Berth</div>
              <p className="text-xs text-slate-400">
                Pitch for a Ministerial berth (requires ≥72% Party Trust & ≥10 Loyal MPs in ruling alliance).
              </p>
              <div className="text-[11px] font-mono text-amber-400">1 AP · +5 Party Trust / Promotion Check</div>
            </button>
          </div>
        </section>
      )}

      {/* LIVE CABINET SCORECARD TABLE (Visible in all modes, locked/editable clearly signaled) */}
      <section className="rounded-lg border border-slate-800 bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Live Union Cabinet Scorecard (All 8 Ministries)
          </h2>
          <span className="text-xs font-mono text-slate-400">Ranked by Performance Index</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono bg-[#0B111E]/70">
                <th className="py-2.5 px-4">Rank</th>
                <th className="py-2.5 px-4">Ministry</th>
                <th className="py-2.5 px-4">Minister</th>
                <th className="py-2.5 px-4 text-right">Budget</th>
                <th className="py-2.5 px-4 text-right">Performance</th>
                <th className="py-2.5 px-4 text-right">Approval</th>
                <th className="py-2.5 px-4 text-right">Exposure</th>
                <th className="py-2.5 px-4 text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {sortedCabinet.map((min, idx) => {
                const isMine = min.isPlayerControlled && state.player.role === 'MINISTER';
                const canReshuffle = state.player.role === 'PM';
                return (
                  <tr
                    key={min.id}
                    className={`${isMine ? 'bg-amber-500/10' : 'hover:bg-slate-900/50'} transition-colors`}
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-400">#{idx + 1}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-100">{min.name}</div>
                      <div className="text-[11px] text-slate-400">{min.activeScheme}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-200">
                      {min.ministerName}
                      {isMine && <span className="ml-2 text-amber-400 font-mono">(YOU)</span>}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      ₹{(min.budgetCrores / 1000).toFixed(0)}k Cr
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-400">
                      {min.performanceIndex}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {min.publicApproval}%
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        min.corruptionExposure >= 45 ? 'text-red-400' : 'text-slate-300'
                      }`}
                    >
                      {min.corruptionExposure}%
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {canReshuffle ? (
                        <button
                          type="button"
                          disabled={state.actionPoints < 1}
                          onClick={() => onMinistryAction(min.id, 'Reshuffle')}
                          className="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:border-amber-500 disabled:opacity-50 text-[11px] text-slate-200 whitespace-nowrap"
                        >
                          Reshuffle (1 AP)
                        </button>
                      ) : min.isPlayerControlled ? (
                        <span className="text-amber-300 font-mono whitespace-nowrap">Active Control</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500 font-mono whitespace-nowrap">
                          <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                          Read-Only
                        </span>
                      )}
                    </td>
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
