import React from 'react';
import {
  FastForward,
  Landmark,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  Settings,
} from 'lucide-react';
import { calculateLokSabhaProjection, formatDateLabel, getRoleLabel } from '../engine/gameEngine';
import type { GameState } from '../types/game';

interface TopBarProps {
  state: GameState;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  onToggleMobileNav: () => void;
  onOpenSettings: () => void;
  onEndMonth: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  drawerOpen,
  onToggleDrawer,
  onToggleMobileNav,
  onOpenSettings,
  onEndMonth,
}) => {
  const party = state.parties.find((p) => p.id === state.player.partyId);
  const myMinistry = state.player.assignedMinistryId
    ? state.ministries.find((m) => m.id === state.player.assignedMinistryId)
    : null;
  const projection = calculateLokSabhaProjection(state);
  const dateLabel = formatDateLabel(state.month, state.year);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0F172A]/95 backdrop-blur-sm px-4 py-2.5">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile Menu + Brand + Role Context */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label="Toggle navigation sidebar"
            className="lg:hidden p-2 rounded-md border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <Landmark className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-display font-bold text-slate-50 leading-none">
                <span className="whitespace-nowrap">SANSAD</span>
                <span className="text-slate-600 font-normal" aria-hidden="true">/</span>
                <span className="text-amber-400 font-medium truncate">
                  {getRoleLabel(state.player.role, myMinistry?.name)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1 font-mono tabular-nums whitespace-nowrap">
                <span>{dateLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{state.session} Session</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-300">{party?.shortName}</span>
                <span aria-hidden="true">·</span>
                <span className={state.monthsToElection <= 6 ? 'text-amber-400 font-semibold' : ''}>
                  Polls: {state.monthsToElection}m
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Center: Dense Unboxed Tabular KPI Readouts */}
        <div className="hidden xl:flex items-center divide-x divide-slate-800 text-xs font-mono tabular-nums">
          <div className="px-3">
            <div className="text-[11px] text-slate-400 font-sans">Nat. Pop</div>
            <div className="text-sm font-semibold text-slate-100">{state.metrics.nationalPop}%</div>
          </div>
          <div className="px-3">
            <div className="text-[11px] text-slate-400 font-sans">Seat Pop</div>
            <div className="text-sm font-semibold text-slate-100">{state.metrics.constituencyPop}%</div>
          </div>
          <div className="px-3">
            <div className="text-[11px] text-slate-400 font-sans">Party Trust</div>
            <div
              className={`text-sm font-semibold ${
                state.metrics.partyTrust < 35 ? 'text-red-400' : 'text-slate-100'
              }`}
            >
              {state.metrics.partyTrust}%
            </div>
          </div>
          <div className="px-3">
            <div className="text-[11px] text-slate-400 font-sans">White / Slush</div>
            <div className="text-sm font-semibold text-slate-100">
              <span className="text-emerald-400">₹{state.finances.whiteWealthCr.toFixed(0)}</span>
              <span className="text-slate-600 mx-1">/</span>
              <span className="text-amber-400">₹{state.finances.slushFundCr.toFixed(0)}Cr</span>
            </div>
          </div>
          <div className="px-3">
            <div className="text-[11px] text-slate-400 font-sans">LS Proj.</div>
            <div className="text-sm font-semibold text-slate-100">
              {projection.playerPartySeats}
              <span className="text-slate-500 text-xs">/543</span>
            </div>
          </div>
          <div className="px-3">
            <div className="text-[11px] text-slate-400 font-sans">Action Pts</div>
            <div
              className={`text-sm font-semibold ${
                state.actionPoints === 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {state.actionPoints}/{state.maxActionPoints} AP
            </div>
          </div>
        </div>

        {/* Right: Primary End Month CTA + Settings + Drawer */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="xl:hidden text-xs font-mono tabular-nums text-emerald-400 pr-1 whitespace-nowrap">
            {state.actionPoints}/{state.maxActionPoints} AP
          </div>

          <button
            type="button"
            onClick={onEndMonth}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <FastForward className="w-4 h-4" aria-hidden="true" />
            End Month
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open simulation settings and save controls"
            className="p-2 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-500 transition-colors shrink-0"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleDrawer}
            aria-label={drawerOpen ? 'Collapse live ticker and AI strategist' : 'Expand live ticker and AI strategist'}
            className="p-2 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-500 transition-colors shrink-0"
          >
            {drawerOpen ? (
              <PanelRightClose className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
