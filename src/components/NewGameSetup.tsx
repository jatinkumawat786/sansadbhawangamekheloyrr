import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  Crown,
  Landmark,
  Play,
  RotateCcw,
  ShieldAlert,
  Upload,
  Users,
} from 'lucide-react';
import { CONSTITUENCIES_SEED, MINISTRIES_SEED, PARTIES_SEED, STATES_SEED } from '../data/indiaData';
import type { Ideology, MinistryId, NewGameConfig, StartingMode } from '../types/game';

interface NewGameSetupProps {
  hasSavedGame: boolean;
  onStartNewGame: (config: NewGameConfig) => void;
  onResumeSaved: () => void;
  onImportSave: (json: string) => void;
}

const MODES: {
  id: StartingMode;
  title: string;
  subtitle: string;
  powers: string;
  risk: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'PM',
    title: 'Prime Minister',
    subtitle: 'Full Executive Command',
    powers: 'Control all 8 Union Ministries, National Budget sliders, Major Bills, Cabinet Reshuffles & All-Party Summits.',
    risk: 'Floor tests, No-Confidence Motions, coalition blackmail & anti-incumbency.',
    icon: Crown,
  },
  {
    id: 'LOP',
    title: 'Leader of Opposition',
    subtitle: 'Grand Alliance Architect',
    powers: 'Command Opposition floor, move No-Confidence Motions, launch Bharat Bandh protests, expose ministers & poach ruling MPs.',
    risk: 'Agency raids on associates, alliance fractures & pro-govt primetime bias.',
    icon: ShieldAlert,
  },
  {
    id: 'MINISTER',
    title: 'Cabinet Minister',
    subtitle: 'Portfolio Restricted Mode',
    powers: 'Assigned ONE Union Ministry only. Compete on Live Cabinet Scorecard for promotion to Finance/Home/PM contender.',
    risk: 'Other 7 ministries locked read-only. Ministry disasters or leaks trigger reshuffle sacking.',
    icon: Building2,
  },
  {
    id: 'MP',
    title: 'Local MP / Backbencher',
    subtitle: 'Grassroots & Faction Climb',
    powers: 'Represent one Lok Sabha seat, manage MPLADS works, lobby Whip for Zero Hour mic & build a loyal MP faction.',
    risk: 'No automatic speaking time. Must survive ticket renewal & grind to Cabinet or Kingmaker.',
    icon: Users,
  },
];

const IDEOLOGIES: Ideology[] = [
  'Nationalist Reformer',
  'Social Democrat',
  'Economic Liberal',
  'Federal Populist',
  'Agrarian Socialist',
];

export const NewGameSetup: React.FC<NewGameSetupProps> = ({
  hasSavedGame,
  onStartNewGame,
  onResumeSaved,
  onImportSave,
}) => {
  const [leaderName, setLeaderName] = useState('Aarav Kulkarni');
  const [mode, setMode] = useState<StartingMode>('PM');
  const [partyId, setPartyId] = useState('brld');
  const [homeStateId, setHomeStateId] = useState('up');
  const [homeConstituencyId, setHomeConstituencyId] = useState('varanasi');
  const [ideology, setIdeology] = useState<Ideology>('Nationalist Reformer');
  const [ministryId, setMinistryId] = useState<MinistryId>('railways');
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const stateConstituencies = useMemo(
    () => CONSTITUENCIES_SEED.filter((c) => c.stateId === homeStateId),
    [homeStateId]
  );

  const handleStateChange = (newStateId: string) => {
    setHomeStateId(newStateId);
    const matching = CONSTITUENCIES_SEED.filter((c) => c.stateId === newStateId);
    if (matching.length > 0) {
      setHomeConstituencyId(matching[0].id);
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setImportError(null);
        onImportSave(String(reader.result ?? ''));
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Failed to parse save JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNewGame({
      leaderName: leaderName.trim() || 'Aarav Kulkarni',
      mode,
      partyId,
      homeStateId,
      homeConstituencyId,
      ideology,
      ministryId: mode === 'MINISTER' ? ministryId : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-[#0B111E] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-[#0F172A]/90 px-6 py-4 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <Landmark className="w-6 h-6 text-amber-500 shrink-0" aria-hidden="true" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap">
            SANSAD: Sovereign Power Simulator
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {hasSavedGame && (
            <button
              type="button"
              onClick={onResumeSaved}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-slate-700 bg-slate-800/80 text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Resume Saved Term
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFileImport}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            Import Save
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        <div className="mb-8 max-w-3xl">
          <p className="text-xs font-mono text-amber-400 tracking-wide mb-2">
            543-Seat Lok Sabha · 17 States · 44 Named Constituencies · Continuous Parliamentary Loop
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-50 tracking-tight mb-3">
            Take Your Oath in the Sovereign Parliament of India
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Command ministries, pass landmark bills, survive 10th Schedule whip tests, navigate backroom coalitions,
            and battle rivals in courts and prime-time newsrooms. Losing an election never ends your career—rebuild from
            Opposition and reclaim New Delhi.
          </p>
        </div>

        {importError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-md border border-red-800/80 bg-red-950/40 text-sm text-red-200"
          >
            {importError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Step 1: Starting Mode */}
          <section aria-labelledby="mode-heading">
            <div className="flex items-baseline justify-between mb-3">
              <h2 id="mode-heading" className="text-base font-semibold text-slate-100">
                1. Choose Starting Mandate
              </h2>
              <span className="text-xs text-slate-400 font-mono">4 Playable Career Tracks</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {MODES.map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    aria-pressed={active}
                    className={`text-left p-4 rounded-lg border transition-colors flex flex-col justify-between gap-3 ${
                      active
                        ? 'bg-slate-900 border-amber-500 ring-1 ring-amber-500/40'
                        : 'bg-[#111827] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Icon
                          className={`w-5 h-5 ${active ? 'text-amber-400' : 'text-slate-400'}`}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-mono text-slate-400">{m.subtitle}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-50 mb-1.5">{m.title}</h3>
                      <p className="text-xs text-slate-300 leading-relaxed">{m.powers}</p>
                    </div>
                    <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                      <span className="text-amber-400 font-medium">Risk:</span> {m.risk}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Conditional Ministry Picker for Cabinet Minister Mode */}
          {mode === 'MINISTER' && (
            <section
              aria-labelledby="ministry-heading"
              className="p-5 rounded-lg border border-amber-500/40 bg-[#111827]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h2 id="ministry-heading" className="text-sm font-semibold text-amber-300">
                  Assign Your Exclusive Union Portfolio (Other 7 Ministries Locked Read-Only)
                </h2>
                <span className="text-xs font-mono text-slate-400">Live Cabinet Scorecard Enabled</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {MINISTRIES_SEED.map((min) => {
                  const selected = ministryId === min.id;
                  return (
                    <button
                      key={min.id}
                      type="button"
                      onClick={() => setMinistryId(min.id)}
                      aria-pressed={selected}
                      className={`p-3 rounded-md border text-left transition-colors ${
                        selected
                          ? 'bg-amber-500/15 border-amber-500 text-amber-100'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-sm font-semibold">{min.name.replace('Ministry of ', '')}</div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5 tabular-nums">
                        ₹{(min.budgetCrores / 1000).toFixed(0)}k Cr Budget
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Step 2: Political Identity & Constituency */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
              <h2 className="text-base font-semibold text-slate-100">2. Leader Profile & Home Seat</h2>

              <div>
                <label htmlFor="leader-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Leader Name
                </label>
                <input
                  id="leader-name"
                  type="text"
                  required
                  maxLength={48}
                  value={leaderName}
                  onChange={(e) => setLeaderName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#0B111E] border border-slate-700 text-slate-100 focus:border-amber-500"
                  placeholder="Enter your leader name"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="home-state" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Home State (17 Major States)
                  </label>
                  <select
                    id="home-state"
                    value={homeStateId}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
                  >
                    {STATES_SEED.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.totalSeats} seats)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="home-seat" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Lok Sabha Constituency
                  </label>
                  <select
                    id="home-seat"
                    value={homeConstituencyId}
                    onChange={(e) => setHomeConstituencyId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
                  >
                    {stateConstituencies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ideology-select" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Starting Political Ideology
                </label>
                <select
                  id="ideology-select"
                  value={ideology}
                  onChange={(e) => setIdeology(e.target.value as Ideology)}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
                >
                  {IDEOLOGIES.map((idg) => (
                    <option key={idg} value={idg}>
                      {idg}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Step 3: Party Selector */}
            <section className="lg:col-span-7 p-5 rounded-lg border border-slate-800 bg-[#111827]">
              <div className="flex items-baseline justify-between mb-3">
                <h2 className="text-base font-semibold text-slate-100">3. Select Political Party</h2>
                <span className="text-xs font-mono text-slate-400">543 Lok Sabha Majority: 272</span>
              </div>
              <div className="space-y-2.5">
                {PARTIES_SEED.map((p) => {
                  const selected = partyId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPartyId(p.id)}
                      aria-pressed={selected}
                      className={`w-full text-left p-3.5 rounded-md border transition-colors ${
                        selected
                          ? 'bg-slate-900 border-amber-500 ring-1 ring-amber-500/30'
                          : 'bg-[#0B111E]/70 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: p.color }}
                            aria-hidden="true"
                          />
                          <span className="text-sm font-semibold text-slate-100">{p.name}</span>
                          <span className="text-xs font-mono text-slate-400">({p.shortName})</span>
                        </div>
                        <div className="text-xs font-mono text-slate-300 tabular-nums">
                          {p.archetype} · {p.seats} Seats · ₹{p.treasury} Cr
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{p.description}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="flex items-center justify-end gap-4 pt-2 border-t border-slate-800">
            <div className="text-xs text-slate-400 font-mono hidden sm:block">
              Auto-saves to browser storage · JSON Export/Import supported
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              Swear Oath & Enter Command Center
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
