import React from 'react';
import { ArrowRightLeft, Briefcase, Building, ShieldAlert, TrendingUp } from 'lucide-react';
import type { GameState } from '../../types/game';

interface BusinessTabProps {
  state: GameState;
  onBusinessAction: (bizId: string, action: 'Buy' | 'Upgrade' | 'Divest') => void;
  onTransferFunds: (action: 'WhiteToParty' | 'LaunderSlush' | 'PartyToSlush') => void;
}

export const BusinessTab: React.FC<BusinessTabProps> = ({
  state,
  onBusinessAction,
  onTransferFunds,
}) => {
  const ownedCount = state.businesses.filter((b) => b.owned).length;
  const totalMonthlyWhite = state.businesses
    .filter((b) => b.owned && !b.underRaid)
    .reduce((s, b) => s + b.monthlyWhiteCr * (1 + (b.level - 1) * 0.45), 0);
  const totalMonthlySlush = state.businesses
    .filter((b) => b.owned && !b.underRaid)
    .reduce((s, b) => s + b.monthlySlushCr * (1 + (b.level - 1) * 0.45), 0);
  const totalMediaBoost = state.businesses
    .filter((b) => b.owned)
    .reduce((s, b) => s + b.mediaBoost * b.level, 0);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-50">Business Empire & Political Finances</h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Owned Holdings: {ownedCount}/6 · Monthly Cashflow: +₹{totalMonthlyWhite.toFixed(1)}Cr White / +₹
            {totalMonthlySlush.toFixed(1)}Cr Slush · Audit Risk: {state.player.auditRisk}%
          </p>
        </div>
        {totalMediaBoost > 0 && (
          <div className="text-xs font-mono text-emerald-400">
            Owned News Network Media Boost: +{totalMediaBoost} Favorability/Turn
          </div>
        )}
      </div>

      {/* Three Separate Financial Ledgers */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-slate-800 bg-[#111827]">
          <div className="text-xs text-slate-400">Personal White Wealth (Taxed)</div>
          <div className="text-2xl font-mono font-semibold text-emerald-400 tabular-nums mt-1">
            ₹{state.finances.whiteWealthCr.toFixed(1)} Cr
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Clean funds for business acquisitions, Senior Advocates, and declared electoral donations.
          </p>
        </div>

        <div className="p-4 rounded-lg border border-slate-800 bg-[#111827]">
          <div className="text-xs text-slate-400">Personal / Party Slush Fund (Black Money)</div>
          <div className="text-2xl font-mono font-semibold text-amber-400 tabular-nums mt-1">
            ₹{state.finances.slushFundCr.toFixed(1)} Cr
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Off-the-books cash for horse-trading, resort politics, and faction funding. Raises ED/IT scrutiny.
          </p>
        </div>

        <div className="p-4 rounded-lg border border-slate-800 bg-[#111827]">
          <div className="text-xs text-slate-400">Official Party Treasury</div>
          <div className="text-2xl font-mono font-semibold text-slate-100 tabular-nums mt-1">
            ₹{state.finances.partyTreasuryCr.toFixed(1)} Cr
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Audited war chest for IT Cell campaigns, rallies, Bharat Bandh, and state election booths.
          </p>
        </div>
      </section>

      {/* Treasury & Financial Operations */}
      <section className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-3">
        <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-amber-400" aria-hidden="true" />
          Capital Routing & Party Financing
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={state.finances.whiteWealthCr < 20}
            onClick={() => onTransferFunds('WhiteToParty')}
            className="text-left p-3.5 rounded-md border border-slate-700 bg-[#0B111E] hover:border-emerald-500 disabled:opacity-50 space-y-1"
          >
            <div className="text-xs font-semibold text-slate-100">Donate ₹20Cr White → Party Treasury</div>
            <div className="text-[11px] font-mono text-emerald-400">+4 Party Trust · Clean Audit</div>
          </button>

          <button
            type="button"
            disabled={state.finances.slushFundCr < 25 || state.actionPoints < 1}
            onClick={() => onTransferFunds('LaunderSlush')}
            className="text-left p-3.5 rounded-md border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 space-y-1"
          >
            <div className="text-xs font-semibold text-slate-100">Layer ₹25Cr Slush → ₹18Cr White (1 AP)</div>
            <div className="text-[11px] font-mono text-amber-400">+9% Audit Risk · +6% Exposure</div>
          </button>

          <button
            type="button"
            disabled={state.finances.partyTreasuryCr < 30 || state.actionPoints < 1}
            onClick={() => onTransferFunds('PartyToSlush')}
            className="text-left p-3.5 rounded-md border border-red-900/70 bg-red-950/20 hover:border-red-500 disabled:opacity-50 space-y-1"
          >
            <div className="text-xs font-semibold text-slate-100">Siphon ₹30Cr Party → ₹24Cr Slush (1 AP)</div>
            <div className="text-[11px] font-mono text-red-400">-8 Party Trust · +12% Exposure</div>
          </button>
        </div>
      </section>

      {/* 6 Business Sectors Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Commercial Holdings & Strategic Acquisitions
          </h2>
          <span className="text-xs font-mono text-slate-400">
            Holding infra/shells while in Cabinet increases Conflict-of-Interest Audit Risk
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {state.businesses.map((biz) => {
            const mult = 1 + (biz.level - 1) * 0.45;
            const upgradeCost = Math.round(biz.purchaseCostCr * (0.75 * biz.level));
            return (
              <article
                key={biz.id}
                className={`p-4 rounded-lg border flex flex-col justify-between gap-4 ${
                  biz.owned
                    ? 'border-amber-500/50 bg-[#111827]'
                    : 'border-slate-800 bg-[#111827]/70'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">{biz.sector}</span>
                    {biz.underRaid ? (
                      <span className="text-red-400 font-semibold flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> AGENCY RAID
                      </span>
                    ) : biz.owned ? (
                      <span className="text-emerald-400 font-semibold">OWNED · TIER {biz.level}/3</span>
                    ) : (
                      <span className="text-slate-500">AVAILABLE</span>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-slate-50 flex items-center gap-2">
                    <Building className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    {biz.name}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{biz.description}</p>

                  <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                    <div>
                      <span className="text-slate-500 block">Monthly White</span>
                      <span className="text-emerald-400 font-semibold">
                        +₹{(biz.monthlyWhiteCr * mult).toFixed(1)} Cr
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Monthly Slush</span>
                      <span className="text-amber-400 font-semibold">
                        +₹{(biz.monthlySlushCr * mult).toFixed(1)} Cr
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Conflict Risk</span>
                      <span className={biz.conflictRisk >= 4 ? 'text-red-400' : 'text-slate-300'}>
                        +{biz.conflictRisk}/mo
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Media Tilt</span>
                      <span className="text-slate-200">
                        {biz.mediaBoost > 0 ? `+${biz.mediaBoost * biz.level} Fav` : 'None'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  {!biz.owned ? (
                    <button
                      type="button"
                      disabled={state.finances.whiteWealthCr < biz.purchaseCostCr}
                      onClick={() => onBusinessAction(biz.id, 'Buy')}
                      className="w-full py-2 px-3 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs"
                    >
                      Acquire for ₹{biz.purchaseCostCr} Cr White
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={biz.level >= 3 || state.finances.whiteWealthCr < upgradeCost}
                        onClick={() => onBusinessAction(biz.id, 'Upgrade')}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-3 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 font-medium text-xs"
                      >
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        {biz.level >= 3 ? 'Max Tier' : `Expand (₹${upgradeCost}Cr)`}
                      </button>
                      <button
                        type="button"
                        onClick={() => onBusinessAction(biz.id, 'Divest')}
                        className="py-2 px-3 rounded border border-slate-700 bg-slate-900 hover:border-red-500/70 text-slate-300 hover:text-red-200 text-xs"
                      >
                        Divest
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
