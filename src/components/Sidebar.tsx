import React from 'react';
import {
  Briefcase,
  Building2,
  Gavel,
  Globe2,
  Handshake,
  Landmark,
  LayoutDashboard,
  Radio,
  Vote,
  X,
} from 'lucide-react';
import type { GameState, NavTabId } from '../types/game';

interface SidebarProps {
  state: GameState;
  activeTab: NavTabId;
  mobileOpen: boolean;
  onSelectTab: (tab: NavTabId) => void;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  state,
  activeTab,
  mobileOpen,
  onSelectTab,
  onCloseMobile,
}) => {
  const unresolvedCrises = state.crises.filter((c) => !c.resolved).length;
  const pendingDeals = state.secretDeals.filter((d) => d.status === 'Pending').length;
  const activePlayerCases = state.courtCases.filter(
    (c) => c.target === 'Player' && c.stage !== 'Dismissed' && c.stage !== 'Convicted'
  ).length;
  const openBills = state.bills.filter((b) => b.stage === 'Introduced' || b.stage === 'Debate').length;

  const governanceLabel =
    state.player.role === 'MINISTER'
      ? 'My Ministry'
      : state.player.role === 'LOP'
      ? 'Shadow Cabinet'
      : state.player.role === 'MP'
      ? 'MPLADS & House'
      : 'Governance & Policy';

  const navItems: {
    id: NavTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    urgentCount?: number;
  }[] = [
    { id: 'overview', label: 'Command Overview', icon: LayoutDashboard, urgentCount: unresolvedCrises },
    { id: 'sansad', label: 'Sansad (Parliament)', icon: Landmark, urgentCount: openBills },
    { id: 'governance', label: governanceLabel, icon: Building2 },
    { id: 'geography', label: 'India Map & Seats', icon: Globe2 },
    { id: 'backroom', label: 'Party & Backroom', icon: Handshake, urgentCount: pendingDeals },
    { id: 'business', label: 'Business & Finances', icon: Briefcase },
    { id: 'courts', label: 'Courts & Agencies', icon: Gavel, urgentCount: activePlayerCases },
    { id: 'media', label: 'Media & Live TV', icon: Radio },
    { id: 'elections', label: 'Elections War Room', icon: Vote, urgentCount: state.monthsToElection <= 6 ? 1 : 0 },
  ];

  const handleSelect = (id: NavTabId) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-[#0F172A] border-r border-slate-800 w-60 shrink-0">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 lg:hidden">
        <span className="text-xs font-semibold text-slate-300">Command Navigation</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="p-1 text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Player Quick Identity Strip */}
      <div className="px-4 py-3.5 border-b border-slate-800/80">
        <div className="text-sm font-semibold text-slate-100 truncate">{state.player.name}</div>
        <div className="text-xs text-slate-400 mt-0.5 truncate">
          {state.constituencies.find((c) => c.id === state.player.homeConstituencyId)?.name} ·{' '}
          {state.states.find((s) => s.id === state.player.homeStateId)?.code}
        </div>
        {state.player.inCustodyTurns > 0 && (
          <div className="mt-2 px-2.5 py-1.5 rounded bg-red-950/70 border border-red-800 text-xs text-red-200 font-mono">
            Judicial Custody ({state.player.inCustodyTurns}m left) · Sympathy +{state.player.sympathyWave}%
          </div>
        )}
        {state.player.isSuspendedFromParty && (
          <div className="mt-2 px-2.5 py-1.5 rounded bg-amber-950/60 border border-amber-700 text-xs text-amber-200 font-mono">
            Suspended from Party Whip
          </div>
        )}
      </div>

      <nav aria-label="Primary Command Modules" className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm transition-colors text-left ${
                active
                  ? 'bg-amber-500/15 text-amber-300 font-semibold border border-amber-500/30'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.urgentCount && item.urgentCount > 0 ? (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    active ? 'text-amber-300' : 'text-amber-400'
                  }`}
                >
                  {item.urgentCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Exposure & Loyal MPs Summary */}
      <div className="p-3.5 border-t border-slate-800 text-xs font-mono tabular-nums space-y-1.5 text-slate-400">
        <div className="flex justify-between">
          <span>Loyal MP Faction</span>
          <span className="text-slate-100 font-semibold">{state.metrics.loyalMPs} MPs</span>
        </div>
        <div className="flex justify-between">
          <span>Exposure Index</span>
          <span
            className={
              state.player.corruptionExposure >= 55
                ? 'text-red-400 font-semibold'
                : state.player.corruptionExposure >= 30
                ? 'text-amber-400 font-semibold'
                : 'text-emerald-400 font-semibold'
            }
          >
            {state.player.corruptionExposure}%
          </span>
        </div>
        <div className="flex justify-between">
          <span>Party Treasury</span>
          <span className="text-slate-100">₹{state.finances.partyTreasuryCr.toFixed(0)} Cr</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex h-[calc(100vh-57px)] sticky top-[57px]">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={onCloseMobile} aria-hidden="true" />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
