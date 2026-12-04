import React from 'react';
import { AlertTriangle, Landmark, ShieldAlert, TrendingUp, Users } from 'lucide-react';
import { calculateLokSabhaProjection, MAJORITY_MARK } from '../../engine/gameEngine';
import type { CrisisEvent, GameState, NavTabId } from '../../types/game';

interface OverviewTabProps {
  state: GameState;
  onResolveCrisis: (crisisId: string, optionId: string) => void;
  onOpenSummit: () => void;
  onJumpTab: (tab: NavTabId) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  state,
  onResolveCrisis,
  onOpenSummit,
  onJumpTab,
}) => {
  const activeCrises = state.crises.filter((c) => !c.resolved);
  const homeState = state.states.find((s) => s.id === state.player.homeStateId);
  const homeConst = state.constituencies.find((c) => c.id === state.player.homeConstituencyId);
  const projection = calculateLokSabhaProjection(state);

  const sixMetrics = [
    {
      label: 'Constituency Popularity',
      sub: homeConst?.name ?? 'Home Seat',
      value: state.metrics.constituencyPop,
      unit: '%',
      danger: state.metrics.constituencyPop < 42,
    },
    {
      label: 'State Popularity',
      sub: homeState?.name ?? 'Home State',
      value: homeState?.playerStatePop ?? 50,
      unit: '%',
      danger: (homeState?.playerStatePop ?? 50) < 40,
    },
    {
      label: 'National Popularity',
      sub: 'All-India Image',
      value: state.metrics.nationalPop,
      unit: '%',
      danger: state.metrics.nationalPop < 35,
    },
    {
      label: 'Party High-Command Trust',
      sub: 'Tickets & Berths',
      value: state.metrics.partyTrust,
      unit: '%',
      danger: state.metrics.partyTrust < 35,
    },
    {
      label: 'Grassroots Cadre Support',
      sub: 'Booth Mobilization',
      value: state.metrics.cadreSupport,
      unit: '%',
      danger: state.metrics.cadreSupport < 35,
    },
    {
      label: 'Loyal MP Faction',
      sub: 'Personal Floor Sway',
      value: state.metrics.loyalMPs,
      unit: ' MPs',
      danger: false,
    },
  ];

  const kpiCards = [
    { label: 'GDP Growth', value: `${state.kpis.gdpGrowth.toFixed(1)}%`, good: state.kpis.gdpGrowth >= 6.5 },
    { label: 'Retail Inflation', value: `${state.kpis.inflation.toFixed(1)}%`, good: state.kpis.inflation <= 5.5 },
    { label: 'Unemployment', value: `${state.kpis.unemployment.toFixed(1)}%`, good: state.kpis.unemployment <= 7.0 },
    { label: 'Fiscal Deficit', value: `${state.kpis.fiscalDeficit.toFixed(1)}%`, good: state.kpis.fiscalDeficit <= 5.5 },
    { label: 'Social Harmony', value: `${state.kpis.socialHarmony}/100`, good: state.kpis.socialHarmony >= 55 },
    { label: 'National Security', value: `${state.kpis.security}/100`, good: state.kpis.security >= 65 },
    { label: 'Environment Index', value: `${state.kpis.environment}/100`, good: state.kpis.environment >= 50 },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-50">Command Overview & Intelligence Briefing</h1>
          <p className="text-xs text-slate-400 mt-1">
            Month {state.turn} · Ruling Alliance Projection: {projection.rulingCoalitionSeats}/543 (Majority:{' '}
            {MAJORITY_MARK}) · Opposition Alliance: {projection.oppositionAllianceSeats}/543
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSummit}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-slate-700 bg-slate-900 hover:border-amber-500/60 hover:text-amber-300 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
          >
            <Landmark className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            Call All-Party Summit
          </button>
          <button
            type="button"
            onClick={() => onJumpTab('sansad')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
          >
            Open Sansad Floor
          </button>
        </div>
      </div>

      {/* Latest Election Transition Notice */}
      {state.lastElectionResult && (
        <section className="p-4 rounded-lg border border-amber-500/50 bg-amber-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h2 className="text-sm font-semibold text-amber-300">
              Election Outcome ({state.lastElectionResult.dateLabel}) · {state.lastElectionResult.reason}
            </h2>
            <span className="text-xs font-mono text-amber-200">
              Role: {state.lastElectionResult.playerPreviousRole} → {state.lastElectionResult.playerNewRole}
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">{state.lastElectionResult.summary}</p>
        </section>
      )}

      {/* 6 Approval & Power Metrics */}
      <section aria-labelledby="power-metrics-heading">
        <h2 id="power-metrics-heading" className="text-sm font-semibold text-slate-200 mb-3">
          Six-Layer Power & Approval Matrix
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {sixMetrics.map((m) => {
            const barWidth = m.unit === '%' ? Math.min(100, Math.max(0, m.value)) : Math.min(100, m.value * 1.2);
            return (
              <div key={m.label} className="p-4 rounded-lg bg-[#111827] border border-slate-800">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-slate-300">{m.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{m.sub}</div>
                  </div>
                  <div
                    className={`text-xl font-mono font-semibold tabular-nums ${
                      m.danger ? 'text-red-400' : 'text-slate-50'
                    }`}
                  >
                    {m.value}
                    <span className="text-xs text-slate-400">{m.unit}</span>
                  </div>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      m.danger ? 'bg-red-500' : m.value >= 65 ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active National Crises */}
      <section aria-labelledby="crises-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="crises-heading" className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Active National & Political Crises ({activeCrises.length})
          </h2>
          <span className="text-xs font-mono text-slate-400">Resolve to stabilize approval</span>
        </div>

        {activeCrises.length === 0 ? (
          <div className="p-4 rounded-lg border border-slate-800 bg-[#111827] text-xs text-slate-400">
            No unresolved national emergencies this month. Advance turn or trigger a Dynamic AI Scenario in the right
            Strategist panel.
          </div>
        ) : (
          <div className="space-y-4">
            {activeCrises.map((crisis: CrisisEvent) => (
              <article
                key={crisis.id}
                className="p-5 rounded-lg border border-red-900/60 bg-[#111827] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono text-red-400">
                    {crisis.severity} · {crisis.category} · Month {crisis.turnTriggered}
                  </div>
                  {crisis.affectedMinistryId && (
                    <span className="text-xs font-mono text-amber-300">
                      Ministry: {crisis.affectedMinistryId.toUpperCase()}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-slate-50">{crisis.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{crisis.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                  {crisis.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onResolveCrisis(crisis.id, opt.id)}
                      className="text-left p-3 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 hover:bg-slate-900 transition-colors flex flex-col justify-between gap-2"
                    >
                      <span className="text-xs font-medium text-slate-100 leading-snug">{opt.label}</span>
                      <span className="text-[11px] font-mono text-slate-400">
                        Pop {opt.popDelta >= 0 ? `+${opt.popDelta}` : opt.popDelta} · Trust{' '}
                        {opt.partyTrustDelta >= 0 ? `+${opt.partyTrustDelta}` : opt.partyTrustDelta}
                        {opt.costPartyCr ? ` · -₹${opt.costPartyCr}Cr Party` : ''}
                        {opt.costWhiteCr ? ` · -₹${opt.costWhiteCr}Cr White` : ''}
                      </span>
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Two-Column Lower Split: Intelligence Briefing + National KPIs / Voter Blocs */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Intelligence Briefing (Smart Opposition AI) */}
        <section
          aria-labelledby="intel-heading"
          className="xl:col-span-6 p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 id="intel-heading" className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Intelligence Briefing (Rival AI Moves)
            </h2>
            <span className="text-xs font-mono text-slate-400">Month {state.turn}</span>
          </div>
          <div className="divide-y divide-slate-800/80">
            {state.turnBriefing.map((entry) => (
              <div key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-100">
                    {entry.actor}{' '}
                    <span className="font-mono text-slate-400 font-normal">({entry.partyShort})</span>
                  </span>
                  <span
                    className={`font-mono text-[11px] ${
                      entry.threatLevel === 'High'
                        ? 'text-red-400'
                        : entry.threatLevel === 'Medium'
                        ? 'text-amber-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {entry.threatLevel} Threat
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{entry.action}</p>
                <p className="text-[11px] font-mono text-slate-400">{entry.effect}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Macro Indicators & Voter Blocs */}
        <section className="xl:col-span-6 p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Republic Macro Indicators
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {kpiCards.map((k) => (
                <div key={k.label} className="p-2.5 rounded bg-[#0B111E] border border-slate-800 min-w-0">
                  <div className="text-[11px] text-slate-400 truncate">{k.label}</div>
                  <div
                    className={`text-sm font-mono font-semibold tabular-nums mt-0.5 ${
                      k.good ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {k.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-amber-400" aria-hidden="true" />
              National Voter Demographics Support
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  ['Farmers & Rural Agrarian', state.voterBlocs.farmers],
                  ['Youth & First-Time', state.voterBlocs.youth],
                  ['Urban Middle Class', state.voterBlocs.urbanMiddle],
                  ['Corporate & Industry', state.voterBlocs.corporate],
                  ['Rural Poor & Welfare', state.voterBlocs.ruralPoor],
                  ['Minorities & Social', state.voterBlocs.minorities],
                ] as [string, number][]
              ).map(([label, val]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between font-mono tabular-nums gap-2">
                    <span className="font-sans text-slate-300 truncate">{label}</span>
                    <span className="text-slate-100 shrink-0">{val}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        val >= 60 ? 'bg-emerald-500' : val >= 45 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
