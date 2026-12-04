import React, { useEffect, useState } from 'react';
import { AllPartySummitModal } from './components/AllPartySummitModal';
import { NewGameSetup } from './components/NewGameSetup';
import { RightDrawer } from './components/RightDrawer';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { BackroomTab } from './components/tabs/BackroomTab';
import { BusinessTab } from './components/tabs/BusinessTab';
import { CourtsTab } from './components/tabs/CourtsTab';
import { ElectionsTab } from './components/tabs/ElectionsTab';
import { GeographyTab } from './components/tabs/GeographyTab';
import { GovernanceTab } from './components/tabs/GovernanceTab';
import { MediaTab } from './components/tabs/MediaTab';
import { OverviewTab } from './components/tabs/OverviewTab';
import { SansadTab } from './components/tabs/SansadTab';
import {
  applyAIOutcome,
  calculateSpeakerMicChance,
  clamp,
  createInitialGameState,
  evaluateBillVote,
  formatDateLabel,
  getTenthScheduleStatus,
  parseSave,
  processTurnAdvance,
  resolveElection,
  round1,
  serializeSave,
} from './engine/gameEngine';
import { runPoliticalAI } from './services/aiClient';
import type {
  AIModelId,
  GameState,
  MinistryId,
  NavTabId,
  NewGameConfig,
  PolicySliders,
} from './types/game';

const STORAGE_KEY = 'sansad_sovereign_power_save_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parseSave(raw);
  } catch {
    return null;
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(() => {
    const saved = loadSavedState();
    if (saved) return saved;
    // Support ?autostart=1 for immediate entry into Command Center
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return createInitialGameState({
        leaderName: 'Aarav Kulkarni',
        mode: 'PM',
        partyId: 'brld',
        homeStateId: 'up',
        homeConstituencyId: 'varanasi',
        ideology: 'Nationalist Reformer',
      });
    }
    return null;
  });

  const [hasSavedGame, setHasSavedGame] = useState<boolean>(() => Boolean(loadSavedState()));
  const [activeTab, setActiveTab] = useState<NavTabId>('overview');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [summitOpen, setSummitOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, text, tone }, ...prev].slice(0, 4));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  };

  // Auto-save whenever gameState updates
  useEffect(() => {
    if (!gameState) return;
    try {
      localStorage.setItem(STORAGE_KEY, serializeSave(gameState));
      setHasSavedGame(true);
    } catch {
      // Ignore quota exceeded
    }
  }, [gameState]);

  // Reset scroll to top when entering Command Center or switching tabs
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab, Boolean(gameState)]);

  const handleStartNewGame = (config: NewGameConfig) => {
    const fresh = createInitialGameState(config);
    setGameState(fresh);
    setActiveTab('overview');
    pushToast(`Oath administered. Welcome to Sansad Bhavan, ${fresh.player.name}.`, 'success');
  };

  const handleResumeSaved = () => {
    const saved = loadSavedState();
    if (saved) {
      setGameState(saved);
      setActiveTab('overview');
      pushToast(`Resumed Month ${saved.turn} (${formatDateLabel(saved.month, saved.year)}).`, 'info');
    }
  };

  const handleImportSave = (json: string) => {
    const imported = parseSave(json);
    setGameState(imported);
    setActiveTab('overview');
    pushToast(`Imported save file: ${imported.player.name}, Month ${imported.turn}.`, 'success');
  };

  const handleExportSave = () => {
    if (!gameState) return;
    const blob = new Blob([serializeSave(gameState)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sansad-save-m${gameState.turn}-${gameState.player.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Save file exported as JSON.', 'success');
  };

  const spendAP = (s: GameState, cost = 1): boolean => {
    if (s.actionPoints < cost) {
      pushToast('No Action Points left this month. Click End Month to advance turn.', 'warning');
      return false;
    }
    s.actionPoints -= cost;
    return true;
  };

  // Turn Advance
  const handleEndMonth = () => {
    if (!gameState) return;
    const next = processTurnAdvance(gameState);
    setGameState(next);
    pushToast(
      `Advanced to ${formatDateLabel(next.month, next.year)} (${next.session} Session). AP restored to ${next.actionPoints}.`,
      'info'
    );
  };

  // Crisis Resolution
  const handleResolveCrisis = (crisisId: string, optionId: string) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const crisis = next.crises.find((c) => c.id === crisisId);
    const opt = crisis?.options.find((o) => o.id === optionId);
    if (!crisis || !opt) return;

    if (opt.costPartyCr && next.finances.partyTreasuryCr < opt.costPartyCr) {
      pushToast(`Insufficient Party Treasury (need ₹${opt.costPartyCr} Cr).`, 'warning');
      return;
    }
    if (opt.costWhiteCr && next.finances.whiteWealthCr < opt.costWhiteCr) {
      pushToast(`Insufficient Personal White Wealth (need ₹${opt.costWhiteCr} Cr).`, 'warning');
      return;
    }

    if (opt.costPartyCr) next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - opt.costPartyCr);
    if (opt.costWhiteCr) next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr - opt.costWhiteCr);

    next.metrics.nationalPop = clamp(next.metrics.nationalPop + opt.popDelta, 0, 100);
    next.metrics.partyTrust = clamp(next.metrics.partyTrust + opt.partyTrustDelta, 0, 100);
    if (opt.exposureDelta) {
      next.player.corruptionExposure = clamp(next.player.corruptionExposure + opt.exposureDelta, 0, 100);
    }
    if (opt.kpiDelta) {
      if (opt.kpiDelta.gdpGrowth) next.kpis.gdpGrowth = round1(next.kpis.gdpGrowth + opt.kpiDelta.gdpGrowth);
      if (opt.kpiDelta.inflation) next.kpis.inflation = round1(next.kpis.inflation + opt.kpiDelta.inflation);
      if (opt.kpiDelta.fiscalDeficit) next.kpis.fiscalDeficit = round1(next.kpis.fiscalDeficit + opt.kpiDelta.fiscalDeficit);
      if (opt.kpiDelta.socialHarmony) next.kpis.socialHarmony = clamp(next.kpis.socialHarmony + opt.kpiDelta.socialHarmony, 5, 100);
      if (opt.kpiDelta.security) next.kpis.security = clamp(next.kpis.security + opt.kpiDelta.security, 5, 100);
    }

    crisis.resolved = true;
    next.newsTicker.unshift({
      id: `news_cr_${Date.now()}`,
      turn: next.turn,
      dateLabel: formatDateLabel(next.month, next.year),
      headline: `CRISIS RESPONSE: ${crisis.title} — ${opt.label}`,
      category: 'Crisis',
      impactSummary: opt.outcomeText,
    });
    setGameState(next);
    pushToast(opt.outcomeText, opt.popDelta >= 0 ? 'success' : 'warning');
  };

  // Sansad: Request Mic
  const handleRequestMic = (method: 'ZeroHour' | 'LobbyWhip' | 'WellProtest') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;

    if (method === 'LobbyWhip') {
      next.player.whipFavor = clamp(next.player.whipFavor + 15, 0, 100);
      next.metrics.partyTrust = clamp(next.metrics.partyTrust + 2, 0, 100);
      setGameState(next);
      pushToast('Lobbied the Party Chief Whip. Speaking priority improved (+15 Whip Favor).', 'success');
      return;
    }

    if (method === 'WellProtest') {
      next.player.mediaBuzz = clamp(next.player.mediaBuzz + 14, 0, 100);
      next.player.whipFavor = clamp(next.player.whipFavor - 10, 0, 100);
      next.micGrantedThisTurn = true;
      next.newsTicker.unshift({
        id: `news_well_${Date.now()}`,
        turn: next.turn,
        dateLabel: formatDateLabel(next.month, next.year),
        headline: `${next.player.name} storms Well of the House with placards; Speaker yields floor briefly!`,
        category: 'Parliament',
      });
      setGameState(next);
      pushToast('Well-of-the-House protest forced cameras on you! Mic granted for this sitting.', 'warning');
      return;
    }

    // Zero Hour probability check
    const chance = calculateSpeakerMicChance(next);
    next.micRequestsThisTurn += 1;
    const roll = ((next.turn * 31 + next.micRequestsThisTurn * 19 + next.player.whipFavor) % 100);
    if (roll < chance) {
      next.micGrantedThisTurn = true;
      setGameState(next);
      pushToast(`Speaker recognized your Zero Hour Notice! (Probability ${chance}%). You have the mic.`, 'success');
    } else {
      next.player.seniority = clamp(next.player.seniority + 2, 1, 100);
      setGameState(next);
      pushToast(`Zero Hour ballot missed (${chance}% chance). Lobby the Whip or try again (+2 Seniority).`, 'warning');
    }
  };

  // Sansad: Deliver Speech
  const handleDeliverSpeech = async (topic: string, isCustom: boolean) => {
    if (!gameState) return;
    if (gameState.actionPoints < 1) {
      pushToast('Not enough AP remaining this month.', 'warning');
      return;
    }
    if (isCustom) {
      setAiBusy(true);
      const result = await runPoliticalAI('speech', topic, gameState);
      setAiBusy(false);
      const updated = applyAIOutcome(gameState, result, `Floor Speech: ${topic.slice(0, 50)}`);
      updated.actionPoints = Math.max(0, updated.actionPoints - 1);
      updated.player.seniority = clamp(updated.player.seniority + 3, 1, 100);
      if (updated.player.role === 'MP' || updated.player.role === 'MINISTER') {
        updated.micGrantedThisTurn = false;
      }
      setGameState(updated);
      pushToast(
        `${result.narrative.slice(0, 120)}${result.source === 'fallback' ? ' (Local Engine)' : ''}`,
        'success'
      );
    } else {
      const next = structuredClone(gameState);
      if (!spendAP(next, 1)) return;
      next.metrics.constituencyPop = clamp(next.metrics.constituencyPop + 3, 0, 100);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 2, 0, 100);
      next.player.mediaBuzz = clamp(next.player.mediaBuzz + 6, 0, 100);
      next.player.seniority = clamp(next.player.seniority + 2, 1, 100);
      const homeSt = next.states.find((s) => s.id === next.player.homeStateId);
      if (homeSt) homeSt.playerStatePop = clamp(homeSt.playerStatePop + 2, 0, 100);
      if (next.player.role === 'MP' || next.player.role === 'MINISTER') {
        next.micGrantedThisTurn = false;
      }
      next.newsTicker.unshift({
        id: `news_sp_${Date.now()}`,
        turn: next.turn,
        dateLabel: formatDateLabel(next.month, next.year),
        headline: `Lok Sabha Speech: ${next.player.name} raises "${topic}" to thumping benches.`,
        category: 'Parliament',
      });
      setGameState(next);
      pushToast(`Delivered floor speech on "${topic}". Seat +3%, State +2%, National +2%.`, 'success');
    }
  };

  // Sansad: Draft Custom Bill
  const handleDraftCustomBill = async (titleAndIntent: string) => {
    if (!gameState || gameState.actionPoints < 1) return;
    setAiBusy(true);
    const result = await runPoliticalAI('custom_bill', titleAndIntent, gameState);
    setAiBusy(false);
    const updated = applyAIOutcome(gameState, result, `Draft Bill: ${titleAndIntent.slice(0, 50)}`);
    updated.actionPoints = Math.max(0, updated.actionPoints - 1);
    setGameState(updated);
    pushToast(`Custom bill drafted and added to the Sansad legislative pipeline!`, 'success');
  };

  // Sansad: Advance Bill Stage
  const handleAdvanceBillStage = (billId: string, action: 'Approve' | 'Debate' | 'Amend' | 'IssueWhip') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const bill = next.bills.find((b) => b.id === billId);
    if (!bill) return;

    if (action === 'IssueWhip') {
      bill.whipIssued = true;
      setGameState(next);
      pushToast(`Three-line Party Whip issued on "${bill.title}".`, 'warning');
      return;
    }

    if (!spendAP(next, 1)) return;

    if (action === 'Approve') {
      bill.stage = bill.stage === 'Draft' ? 'Cabinet' : 'Introduced';
      pushToast(`"${bill.shortCode}" advanced to ${bill.stage} stage.`, 'success');
    } else if (action === 'Debate') {
      bill.stage = 'Debate';
      const rival = next.npcs.find((n) => n.partyId !== bill.sponsorPartyId);
      const ally = next.npcs.find((n) => n.partyId === bill.sponsorPartyId);
      bill.debateLog.push(
        {
          speaker: ally?.name ?? next.player.name,
          party: next.parties.find((p) => p.id === bill.sponsorPartyId)?.shortName ?? 'MP',
          stance: 'For',
          text: `This legislation addresses long-overdue structural reform and serves national interest.`,
        },
        {
          speaker: rival?.name ?? 'Opposition Whip',
          party: next.parties.find((p) => p.id === rival?.partyId)?.shortName ?? 'OPP',
          stance: 'Against',
          text: `We demand referral to a Select Committee—federal consultations are incomplete.`,
        }
      );
      pushToast(`Floor debate recorded for "${bill.shortCode}". Ready for amendments or Division Vote.`, 'info');
    } else if (action === 'Amend') {
      bill.amendmentsAccepted += 1;
      bill.debateLog.push({
        speaker: next.player.name,
        party: next.parties.find((p) => p.id === next.player.partyId)?.shortName ?? 'MP',
        stance: 'Neutral',
        text: 'Accepted bipartisan floor amendment to broaden coalition backing (+16 projected Ayes).',
      });
      pushToast(`Compromise amendment accepted on "${bill.shortCode}" (+16 vote swing).`, 'success');
    }
    setGameState(next);
  };

  // Sansad: Division Vote
  const handleVoteBill = (billId: string, vote: 'Aye' | 'No' | 'Abstain') => {
    if (!gameState) return;
    if (gameState.actionPoints < 1) {
      pushToast('Not enough AP remaining.', 'warning');
      return;
    }
    const res = evaluateBillVote(gameState, billId, vote);
    res.nextState.actionPoints = Math.max(0, res.nextState.actionPoints - 1);
    setGameState(res.nextState);
    if (res.disqualificationWarning) {
      pushToast(res.disqualificationWarning, 'danger');
    } else {
      pushToast(
        `Division Result: ${res.passed ? 'PASSED' : 'DEFEATED'} (${res.ayes} Ayes – ${res.noes} Noes).`,
        res.passed ? 'success' : 'warning'
      );
    }
  };

  // Governance: PM Policy Slider
  const handleUpdatePolicy = (key: keyof PolicySliders, value: number) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    next.policies[key] = clamp(value, 15, 95);
    setGameState(next);
  };

  // Governance: Ministry Actions (Cabinet Minister / PM Reshuffle)
  const handleMinistryAction = (
    ministryId: MinistryId,
    action: 'Slider' | 'ReformDrive' | 'CleanTender' | 'SkimTender' | 'Reshuffle',
    value?: number
  ) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const min = next.ministries.find((m) => m.id === ministryId);
    if (!min) return;

    if (action === 'Slider' && typeof value === 'number') {
      min.budgetSlider = clamp(value, 20, 95);
      setGameState(next);
      return;
    }

    if (!spendAP(next, 1)) return;

    if (action === 'ReformDrive') {
      min.performanceIndex = clamp(min.performanceIndex + 6, 10, 100);
      min.publicApproval = clamp(min.publicApproval + 5, 10, 100);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 2, 0, 100);
      next.metrics.partyTrust = clamp(next.metrics.partyTrust + 3, 0, 100);
      pushToast(`${min.name}: Flagship scheme audit boosted Performance to ${min.performanceIndex}!`, 'success');
    } else if (action === 'CleanTender') {
      min.pendingTenders = Math.max(0, min.pendingTenders - 1);
      min.performanceIndex = clamp(min.performanceIndex + 4, 10, 100);
      min.corruptionExposure = clamp(min.corruptionExposure - 5, 0, 100);
      next.player.cleanImage = clamp(next.player.cleanImage + 4, 0, 100);
      pushToast(`Transparent e-tender awarded in ${min.name}. Exposure reduced & Clean Image boosted.`, 'success');
    } else if (action === 'SkimTender') {
      min.pendingTenders = Math.max(0, min.pendingTenders - 1);
      min.corruptionExposure = clamp(min.corruptionExposure + 15, 0, 100);
      next.player.corruptionExposure = clamp(next.player.corruptionExposure + 15, 0, 100);
      next.finances.slushFundCr = round1(next.finances.slushFundCr + 30);
      pushToast(`Inflated tender cleared! +₹30 Cr Slush Fund, but Corruption Exposure jumped +15%.`, 'warning');
    } else if (action === 'Reshuffle') {
      min.performanceIndex = clamp(min.performanceIndex + 8, 40, 92);
      min.corruptionExposure = clamp(min.corruptionExposure - 10, 5, 80);
      min.ministerName = `Senior Appointee (${formatDateLabel(next.month, next.year).split(' ')[0]})`;
      next.metrics.partyTrust = clamp(next.metrics.partyTrust - 2, 0, 100);
      next.newsTicker.unshift({
        id: `news_resh_${Date.now()}`,
        turn: next.turn,
        dateLabel: formatDateLabel(next.month, next.year),
        headline: `PM executes Cabinet Reshuffle at ${min.name} to sharpen delivery.`,
        category: 'Politics',
      });
      pushToast(`Cabinet Reshuffle completed at ${min.name}. Performance +8, Exposure -10.`, 'success');
    }
    setGameState(next);
  };

  // Governance: LoP & MP Specific Actions
  const handleOppositionAction = (action: 'BharatBandh' | 'ExposeMinistry' | 'EarlyCampaign') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;

    if (action === 'BharatBandh') {
      if (next.finances.partyTreasuryCr < 25) {
        pushToast('Need ₹25 Cr Party Treasury for Bharat Bandh logistics.', 'warning');
        return;
      }
      next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - 25);
      next.metrics.cadreSupport = clamp(next.metrics.cadreSupport + 6, 0, 100);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 3, 0, 100);
      next.player.mediaBuzz = clamp(next.player.mediaBuzz + 10, 0, 100);
      next.newsTicker.unshift({
        id: `news_bandh_${Date.now()}`,
        turn: next.turn,
        dateLabel: formatDateLabel(next.month, next.year),
        headline: `Nationwide Bharat Bandh led by ${next.player.name} halts highways across 9 states!`,
        category: 'Politics',
      });
      pushToast('Bharat Bandh mobilized grassroots cadres (+6 Cadre, +3 Nat Pop, +10 Buzz).', 'success');
    } else if (action === 'ExposeMinistry') {
      const mostExposed = [...next.ministries].sort((a, b) => b.corruptionExposure - a.corruptionExposure)[0];
      if (mostExposed) {
        mostExposed.publicApproval = clamp(mostExposed.publicApproval - 8, 10, 100);
        mostExposed.corruptionExposure = clamp(mostExposed.corruptionExposure + 10, 0, 100);
      }
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 4, 0, 100);
      next.player.mediaBuzz = clamp(next.player.mediaBuzz + 8, 0, 100);
      pushToast(`Released explosive procurement dossier targeting ${mostExposed?.name}! National Pop +4%.`, 'success');
    } else if (action === 'EarlyCampaign') {
      if (next.finances.partyTreasuryCr < 20) {
        pushToast('Need ₹20 Cr Party Treasury for Early Yatra.', 'warning');
        return;
      }
      next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - 20);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 3, 0, 100);
      next.states.slice(0, 5).forEach((s) => {
        s.playerStatePop = clamp(s.playerStatePop + 3, 0, 100);
      });
      pushToast('Early Battleground Yatra lifted state approval across top 5 states (+3%).', 'success');
    }
    setGameState(next);
  };

  const handleMPAction = (action: 'LobbyHighCommand' | 'CommitteeReport' | 'JanataDarbar') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;

    if (action === 'JanataDarbar') {
      next.metrics.constituencyPop = clamp(next.metrics.constituencyPop + 4, 0, 100);
      next.metrics.cadreSupport = clamp(next.metrics.cadreSupport + 2, 0, 100);
      pushToast('Janata Darbar resolved local water & pension grievances (+4% Seat Pop, +2% Cadre).', 'success');
    } else if (action === 'CommitteeReport') {
      next.player.seniority = clamp(next.player.seniority + 5, 1, 100);
      next.player.whipFavor = clamp(next.player.whipFavor + 4, 0, 100);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 1, 0, 100);
      pushToast('Standing Committee report praised across Sansad (+5 Seniority, +4 Whip Favor).', 'success');
    } else if (action === 'LobbyHighCommand') {
      next.metrics.partyTrust = clamp(next.metrics.partyTrust + 5, 0, 100);
      const inRuling = next.coalitionPartnerIds.includes(next.player.partyId);
      if (inRuling && next.metrics.partyTrust >= 72 && next.metrics.loyalMPs >= 10) {
        next.player.role = 'MINISTER';
        next.player.assignedMinistryId = 'health';
        next.ministries.forEach((m) => {
          m.isPlayerControlled = m.id === 'health';
          if (m.id === 'health') m.ministerName = next.player.name;
        });
        pushToast('PROMOTED! High Command inducted you into the Union Cabinet as Health Minister!', 'success');
      } else {
        pushToast(
          `Lobbied Party High Command (+5% Trust -> ${next.metrics.partyTrust}%). Need ruling alliance, ≥72% Trust & ≥10 Loyal MPs for Cabinet induction.`,
          'info'
        );
      }
    }
    setGameState(next);
  };

  // Geography: Fund Constituency Project & State Tour
  const handleFundProject = (projectId: string, skimKickback: boolean) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const proj = next.constituencyProjects.find((p) => p.id === projectId);
    if (!proj || proj.status !== 'Planned') return;

    const mpladsCover = Math.min(next.player.mpladsRemainingCr, proj.costCr);
    const partyNeeded = Math.max(0, proj.costCr - mpladsCover);
    if (next.finances.partyTreasuryCr < partyNeeded) {
      pushToast(`Insufficient funds! Need ₹${partyNeeded} Cr from Party Treasury after MPLADS.`, 'warning');
      return;
    }
    if (!spendAP(next, 1)) return;

    next.player.mpladsRemainingCr = round1(next.player.mpladsRemainingCr - mpladsCover);
    next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - partyNeeded);
    proj.status = 'In Progress';
    proj.progress = 34;
    proj.skimmedKickback = skimKickback;

    if (skimKickback) {
      const kickback = round1(proj.costCr * 0.15);
      next.finances.slushFundCr = round1(next.finances.slushFundCr + kickback);
      next.player.corruptionExposure = clamp(next.player.corruptionExposure + 8, 0, 100);
      pushToast(`Project sanctioned with 15% skim (+₹${kickback}Cr Slush, +8% Exposure).`, 'warning');
    } else {
      next.metrics.constituencyPop = clamp(next.metrics.constituencyPop + 2, 0, 100);
      pushToast(`Sanctioned "${proj.name}" cleanly! Seat Pop +2% now, +${proj.seatPopReward}% on completion.`, 'success');
    }
    setGameState(next);
  };

  const handleStateTour = (stateId: string) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;
    const st = next.states.find((s) => s.id === stateId);
    if (!st) return;
    st.playerStatePop = clamp(st.playerStatePop + 4, 0, 100);
    st.partyStrength[next.player.partyId] = clamp((st.partyStrength[next.player.partyId] ?? 15) + 2, 5, 75);
    next.metrics.nationalPop = clamp(next.metrics.nationalPop + 1, 0, 100);
    setGameState(next);
    pushToast(`Completed roadshow & rally tour in ${st.name} (+4% State Pop, +2 Party Strength).`, 'success');
  };

  // Backroom: Poach NPC, Fund Faction, Secret Deals, Party Maneuvers
  const handlePoachNPC = (npcId: string, method: 'Slush' | 'Berth') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const npc = next.npcs.find((n) => n.id === npcId);
    if (!npc || npc.isPoached) return;
    if (method === 'Slush' && next.finances.slushFundCr < 25) {
      pushToast('Need ₹25 Cr Slush Fund for resort-politics poaching.', 'warning');
      return;
    }
    if (!spendAP(next, 1)) return;

    if (method === 'Slush') {
      next.finances.slushFundCr = round1(next.finances.slushFundCr - 25);
      next.player.corruptionExposure = clamp(next.player.corruptionExposure + 10, 0, 100);
      const success = npc.greed + (100 - npc.loyalty) >= 80;
      if (success) {
        npc.isPoached = true;
        npc.loyalty = 82;
        next.metrics.loyalMPs += Math.max(3, Math.round(npc.seatStrength * 0.4));
        pushToast(`SUCCESS! ${npc.name} flew loyal MLAs/MPs to your resort camp (+${Math.max(3, Math.round(npc.seatStrength * 0.4))} Loyal MPs).`, 'success');
      } else {
        pushToast(`${npc.name} pocketed the whisper and declined — Loyalty too firm, Exposure +10%.`, 'warning');
      }
    } else {
      const success = npc.ambition >= 75 && next.metrics.partyTrust >= 50;
      if (success) {
        npc.isPoached = true;
        npc.loyalty = 78;
        next.metrics.loyalMPs += Math.max(2, Math.round(npc.seatStrength * 0.3));
        next.metrics.partyTrust = clamp(next.metrics.partyTrust - 4, 0, 100);
        pushToast(`Cabinet berth assurance won over ${npc.name}'s faction!`, 'success');
      } else {
        pushToast(`${npc.name} rejected the berth offer as premature.`, 'info');
      }
    }
    setGameState(next);
  };

  const handleFundFaction = () => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (next.finances.slushFundCr < 15) return;
    if (!spendAP(next, 1)) return;
    next.finances.slushFundCr = round1(next.finances.slushFundCr - 15);
    next.metrics.loyalMPs += 3;
    next.player.corruptionExposure = clamp(next.player.corruptionExposure + 5, 0, 100);
    setGameState(next);
    pushToast('Funded constituency war chests for friendly backbenchers (+3 Loyal MPs, +5% Exposure).', 'success');
  };

  const handleDeal = (dealId: string, accept: boolean) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const deal = next.secretDeals.find((d) => d.id === dealId);
    if (!deal || deal.status !== 'Pending') return;

    if (accept) {
      deal.status = 'Accepted';
      next.finances.slushFundCr = round1(next.finances.slushFundCr + deal.slushOfferCr);
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr + deal.whiteOfferCr);
      next.player.corruptionExposure = clamp(next.player.corruptionExposure + deal.exposureDelta, 0, 100);
      next.metrics.partyTrust = clamp(next.metrics.partyTrust + deal.loyaltyDelta, 0, 100);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + deal.popDelta, 0, 100);
      next.player.cleanImage = clamp(next.player.cleanImage - Math.round(deal.exposureDelta / 2), 0, 100);
      pushToast(`Deal accepted: +₹${deal.slushOfferCr}Cr Slush. Exposure rose +${deal.exposureDelta}%.`, 'warning');
    } else {
      deal.status = 'Rejected';
      next.player.cleanImage = clamp(next.player.cleanImage + 3, 0, 100);
      pushToast(`Rejected "${deal.title}". Clean Image strengthened (+3%).`, 'success');
    }
    setGameState(next);
  };

  const handlePartyManeuver = (
    action: 'SplitNewParty' | 'DefectParty' | 'ChallengePresident',
    targetPartyId?: string
  ) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;
    const tenth = getTenthScheduleStatus(next);

    if (action === 'ChallengePresident') {
      if (next.metrics.loyalMPs >= 30) {
        next.metrics.partyTrust = clamp(next.metrics.partyTrust + 18, 0, 100);
        if (next.coalitionPartnerIds.includes(next.player.partyId)) {
          next.player.role = 'PM';
          next.ministries.forEach((m) => (m.isPlayerControlled = true));
        } else {
          next.player.role = 'LOP';
        }
        pushToast(`FACTION COUP SUCCEEDED! Your loyal MPs backed you to seize top leadership (${next.player.role})!`, 'success');
      }
    } else if (action === 'SplitNewParty') {
      const newId = `brk_${next.turn}`;
      const newSeats = Math.max(1, next.metrics.loyalMPs);
      const oldParty = next.parties.find((p) => p.id === next.player.partyId);
      if (oldParty) oldParty.seats = Math.max(1, oldParty.seats - newSeats);
      next.parties.push({
        id: newId,
        name: `${next.player.name.split(' ')[0]} Kranti Lok Dal`,
        shortName: 'KLD',
        archetype: 'Independent / New',
        ideology: next.player.ideology,
        color: '#EC4899',
        seats: newSeats,
        treasury: Math.max(40, Math.round(next.finances.whiteWealthCr)),
        allianceId: 'NONE',
        leaderName: next.player.name,
        strongStates: [next.player.homeStateId],
        description: 'Breakaway sovereign front forged by your parliamentary faction.',
      });
      next.states.forEach((s) => {
        s.partyStrength[newId] = s.id === next.player.homeStateId ? 28 : 8;
      });
      next.player.partyId = newId;
      next.player.isSuspendedFromParty = false;
      next.player.role = 'MP';
      next.player.assignedMinistryId = null;
      next.ministries.forEach((m) => (m.isPlayerControlled = false));
      pushToast(
        tenth.canLegallySplit
          ? `Legal 2/3rds Split under 10th Schedule! Launched ${next.player.name.split(' ')[0]} Kranti Lok Dal (${newSeats} MPs).`
          : `Split launched below 2/3rds threshold — Election Commission & Speaker challenges incoming!`,
        tenth.canLegallySplit ? 'success' : 'danger'
      );
    } else if (action === 'DefectParty' && targetPartyId) {
      const target = next.parties.find((p) => p.id === targetPartyId);
      if (!target) return;
      next.player.partyId = target.id;
      next.player.isSuspendedFromParty = false;
      next.metrics.partyTrust = 52;
      next.player.role = next.coalitionPartnerIds.includes(target.id) ? 'MINISTER' : 'MP';
      if (next.player.role === 'MINISTER') {
        next.player.assignedMinistryId = 'agriculture';
        next.ministries.forEach((m) => {
          m.isPlayerControlled = m.id === 'agriculture';
          if (m.id === 'agriculture') m.ministerName = next.player.name;
        });
      }
      pushToast(`Crossed the floor to ${target.name} (${target.shortName})!`, 'warning');
    }
    setGameState(next);
  };

  // Business Empire Actions
  const handleBusinessAction = (bizId: string, action: 'Buy' | 'Upgrade' | 'Divest') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const biz = next.businesses.find((b) => b.id === bizId);
    if (!biz) return;

    if (action === 'Buy') {
      if (next.finances.whiteWealthCr < biz.purchaseCostCr) return;
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr - biz.purchaseCostCr);
      biz.owned = true;
      biz.level = 1;
      pushToast(`Acquired ${biz.name} for ₹${biz.purchaseCostCr} Cr White.`, 'success');
    } else if (action === 'Upgrade') {
      const cost = Math.round(biz.purchaseCostCr * (0.75 * biz.level));
      if (biz.level >= 3 || next.finances.whiteWealthCr < cost) return;
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr - cost);
      biz.level += 1;
      pushToast(`Expanded ${biz.name} to Tier ${biz.level}! Monthly yield increased.`, 'success');
    } else if (action === 'Divest') {
      const saleValue = round1(biz.purchaseCostCr * 0.7 * biz.level);
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr + saleValue);
      biz.owned = false;
      biz.level = 1;
      next.player.auditRisk = clamp(next.player.auditRisk - 8, 0, 100);
      pushToast(`Divested ${biz.name} for ₹${saleValue} Cr White (-8% Audit Risk).`, 'info');
    }
    setGameState(next);
  };

  const handleTransferFunds = (action: 'WhiteToParty' | 'LaunderSlush' | 'PartyToSlush') => {
    if (!gameState) return;
    const next = structuredClone(gameState);

    if (action === 'WhiteToParty') {
      if (next.finances.whiteWealthCr < 20) return;
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr - 20);
      next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr + 20);
      next.metrics.partyTrust = clamp(next.metrics.partyTrust + 4, 0, 100);
      pushToast('Donated ₹20 Cr White to Official Party Treasury (+4% Party Trust).', 'success');
    } else if (action === 'LaunderSlush') {
      if (next.finances.slushFundCr < 25 || !spendAP(next, 1)) return;
      next.finances.slushFundCr = round1(next.finances.slushFundCr - 25);
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr + 18);
      next.player.auditRisk = clamp(next.player.auditRisk + 9, 0, 100);
      next.player.corruptionExposure = clamp(next.player.corruptionExposure + 6, 0, 100);
      pushToast('Layered ₹25 Cr Slush into ₹18 Cr White Wealth (+9% Audit Risk).', 'warning');
    } else if (action === 'PartyToSlush') {
      if (next.finances.partyTreasuryCr < 30 || !spendAP(next, 1)) return;
      next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - 30);
      next.finances.slushFundCr = round1(next.finances.slushFundCr + 24);
      next.metrics.partyTrust = clamp(next.metrics.partyTrust - 8, 0, 100);
      next.player.corruptionExposure = clamp(next.player.corruptionExposure + 12, 0, 100);
      pushToast('Diverted ₹30 Cr Party Treasury to Slush (+₹24 Cr Slush, -8% Party Trust).', 'danger');
    }
    setGameState(next);
  };

  // Courts & Agencies
  const handleLegalAction = (
    caseId: string,
    action: 'HireSenior' | 'HireLuminary' | 'AnticipatoryBail' | 'HighCourtAppeal' | 'DelayHearing'
  ) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const c = next.courtCases.find((x) => x.id === caseId);
    if (!c) return;

    if (action === 'HireSenior') {
      if (next.finances.whiteWealthCr < 10) return;
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr - 10);
      c.advocateTier = 'Senior Advocate';
      c.convictionRisk = clamp(c.convictionRisk - 12, 5, 95);
      pushToast(`Retained Senior Advocate for "${c.title}" (-12% Conviction Risk).`, 'success');
    } else if (action === 'HireLuminary') {
      if (next.finances.whiteWealthCr < 25) return;
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr - 25);
      c.advocateTier = 'Constitutional Luminary';
      c.convictionRisk = clamp(c.convictionRisk - 24, 5, 95);
      pushToast(`Supreme Court Constitutional Luminary retained (-24% Conviction Risk).`, 'success');
    } else if (action === 'AnticipatoryBail') {
      if (next.finances.whiteWealthCr < 6 || !spendAP(next, 1)) return;
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr - 6);
      c.bailStatus = 'Anticipatory Bail';
      if (next.player.inCustodyTurns > 0) {
        next.player.inCustodyTurns = 0;
        next.maxActionPoints = 5;
      }
      pushToast(`Anticipatory Bail granted on "${c.title}" — protected from remand!`, 'success');
    } else if (action === 'HighCourtAppeal') {
      if (next.finances.whiteWealthCr < 8 || !spendAP(next, 1)) return;
      next.finances.whiteWealthCr = round1(next.finances.whiteWealthCr - 8);
      c.stage = 'High Court Stay';
      c.convictionRisk = clamp(c.convictionRisk - 15, 5, 95);
      c.monthsRemaining += 3;
      pushToast(`High Court issued interim stay on "${c.title}" (-15% Risk, +3m).`, 'success');
    } else if (action === 'DelayHearing') {
      if (!spendAP(next, 1)) return;
      c.monthsRemaining += 3;
      pushToast(`Adjournment granted (+3 months added to hearing timeline).`, 'info');
    }
    setGameState(next);
  };

  const handleWeaponizeAgency = (npcId: string, agency: 'ED' | 'CBI' | 'Income Tax') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;
    const npc = next.npcs.find((n) => n.id === npcId);
    if (!npc) return;

    next.courtCases.unshift({
      id: `case_weap_${Date.now()}`,
      title: `${agency} Financial & Disproportionate Assets Inquiry`,
      agency,
      target: 'Rival',
      targetName: npc.name,
      severity: 'High',
      stage: 'Preliminary Inquiry',
      convictionRisk: clamp(100 - npc.cleanliness, 25, 80),
      advocateTier: 'Senior Advocate',
      bailStatus: 'Not Required',
      monthsRemaining: 6,
    });
    npc.seatStrength = Math.max(4, npc.seatStrength - 5);
    // Backlash risk: judicial/public sympathy critique
    next.kpis.socialHarmony = clamp(next.kpis.socialHarmony - 3, 10, 100);
    next.metrics.nationalPop = clamp(next.metrics.nationalPop - 1, 0, 100);
    next.newsTicker.unshift({
      id: `news_weap_${Date.now()}`,
      turn: next.turn,
      dateLabel: formatDateLabel(next.month, next.year),
      headline: `${agency} launches sweeping raids linked to ${npc.name}; Opposition alleges vendetta!`,
      category: 'Courts',
    });
    setGameState(next);
    pushToast(`${agency} inquiry initiated against ${npc.name}. Rival sway -5 MPs; Social Harmony -3.`, 'warning');
  };

  const handleCustodyDirective = () => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;
    next.player.sympathyWave = clamp(next.player.sympathyWave + 5, 0, 28);
    next.metrics.cadreSupport = clamp(next.metrics.cadreSupport + 3, 0, 100);
    setGameState(next);
    pushToast('Letter from jail read aloud at rallies (+5% Sympathy Wave, +3% Cadre).', 'success');
  };

  // Media, Social Feed & Live TV Interviews
  const handleSocialAction = (action: 'Statement' | 'ITCell' | 'FactCheck' | 'DropLeak') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;

    if (action === 'Statement') {
      next.player.mediaBuzz = clamp(next.player.mediaBuzz + 5, 0, 100);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 1, 0, 100);
      next.socialFeed.unshift({
        id: `sp_${Date.now()}`,
        author: next.player.name,
        handle: `@${next.player.name.replace(/\s+/g, '')}`,
        roleTag: 'Official Handle',
        content: `Committed to transparent governance, jobs, and constitutional progress for every citizen of India.`,
        hashtag: '#SovereignIndia',
        likes: 12400,
        reposts: 3900,
        sentiment: 'Supportive',
        timestamp: 'Just now',
      });
      pushToast('Official JanManch statement published (+5 Buzz, +1% Nat Pop).', 'success');
    } else if (action === 'ITCell') {
      if (next.finances.partyTreasuryCr < 15) return;
      next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - 15);
      next.player.mediaBuzz = clamp(next.player.mediaBuzz + 12, 0, 100);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 2, 0, 100);
      next.socialFeed.unshift({
        id: `sp_${Date.now()}`,
        author: 'National Digital War Room',
        handle: '@JanManchTrendHQ',
        roleTag: 'IT Cell Trend #1',
        content: `Trending #1 across India! Over 450,000 citizens share ${next.player.name}'s development scorecard.`,
        hashtag: '#IndiaWithLeader',
        likes: 34500,
        reposts: 14200,
        sentiment: 'Viral',
        timestamp: 'Just now',
      });
      pushToast('IT Cell pushed #1 nationwide trend (-₹15Cr Party, +12 Buzz, +2% Nat Pop).', 'success');
    } else if (action === 'FactCheck') {
      next.player.corruptionExposure = clamp(next.player.corruptionExposure - 6, 0, 100);
      next.player.cleanImage = clamp(next.player.cleanImage + 4, 0, 100);
      pushToast('Fact-Check campaign debunked hostile viral clips (-6% Exposure, +4% Clean Image).', 'success');
    } else if (action === 'DropLeak') {
      next.player.mediaBuzz = clamp(next.player.mediaBuzz + 9, 0, 100);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 2, 0, 100);
      next.socialFeed.unshift({
        id: `sp_${Date.now()}`,
        author: 'Lutyens Scoop',
        handle: '@LutyensScoop',
        roleTag: 'Breaking Leak',
        content: `Leaked internal memo reveals major friction inside rival party war room over state tickets!`,
        hashtag: '#SansadLeak',
        likes: 21800,
        reposts: 8900,
        sentiment: 'Viral',
        timestamp: 'Just now',
      });
      pushToast('Opposition strategy leak went viral (+9 Buzz, +2% Nat Pop).', 'success');
    }
    setGameState(next);
  };

  const handleCustomSocialPost = async (text: string) => {
    if (!gameState || gameState.actionPoints < 1) return;
    setAiBusy(true);
    const result = await runPoliticalAI('social_post', text, gameState);
    setAiBusy(false);
    const updated = applyAIOutcome(gameState, result, `JanManch Post: ${text.slice(0, 48)}`);
    updated.actionPoints = Math.max(0, updated.actionPoints - 1);
    setGameState(updated);
    pushToast(`Post live on JanManch! ${result.narrative.slice(0, 100)}`, 'success');
  };

  const handleStartInterview = async (networkId: string) => {
    if (!gameState || gameState.actionPoints < 1) return;
    const net = gameState.tvNetworks.find((n) => n.id === networkId);
    if (!net) return;

    setAiBusy(true);
    const result = await runPoliticalAI(
      'tv_interview_start',
      `Prime-time TV interview on ${net.name} (${net.slant}) anchored by ${net.anchor}`,
      gameState
    );
    setAiBusy(false);

    const updated = applyAIOutcome(gameState, result, `TV Interview: ${net.name}`);
    updated.actionPoints = Math.max(0, updated.actionPoints - 1);
    const qs =
      result.interviewQuestions && result.interviewQuestions.length >= 1
        ? result.interviewQuestions
        : [
            {
              question: `Inflation is at ${updated.kpis.inflation}% — what concrete relief can families expect next quarter?`,
              context: 'Economy',
            },
            {
              question: `Can your coalition survive a surprise Floor Test in Lok Sabha?`,
              context: 'Parliamentary Math',
            },
            {
              question: `What is your pitch to undecided youth voters before the General Election?`,
              context: 'Electoral Mandate',
            },
          ];

    updated.activeInterview = {
      networkId: net.id,
      networkName: net.name,
      anchor: net.anchor,
      slant: net.slant,
      currentQuestionIndex: 0,
      questions: qs.map((q) => ({ ...q, answered: false })),
      completed: false,
      totalPopDelta: 0,
      totalTrp: net.trpRating,
    };
    setGameState(updated);
    pushToast(`Live broadcast started on ${net.name} with ${net.anchor}!`, 'info');
  };

  const handleAnswerInterview = async (stance: string, customAnswer?: string) => {
    if (!gameState || !gameState.activeInterview) return;
    const iv = gameState.activeInterview;
    const qObj = iv.questions[iv.currentQuestionIndex];
    if (!qObj) return;

    setAiBusy(true);
    const answerText = customAnswer ? `${stance}: ${customAnswer}` : stance;
    const result = await runPoliticalAI(
      'tv_interview_answer',
      `Question: "${qObj.question}" | Player Answer: "${answerText}" on ${iv.networkName} (${iv.slant})`,
      gameState
    );
    setAiBusy(false);

    const updated = applyAIOutcome(gameState, result, `TV Answer (${iv.networkName})`);
    const nextIv = updated.activeInterview;
    if (nextIv) {
      const targetQ = nextIv.questions[nextIv.currentQuestionIndex];
      const popDelta = result.deltas?.nationalPop ?? 1;
      targetQ.answered = true;
      targetQ.playerResponse = answerText;
      targetQ.anchorReaction =
        result.anchorReaction || 'The anchor pressed back briskly while studio panelists debated your reply.';
      targetQ.popDelta = popDelta;
      targetQ.trpDelta = 4;
      nextIv.totalPopDelta += popDelta;
      nextIv.totalTrp += 4;
      if (nextIv.currentQuestionIndex + 1 >= nextIv.questions.length) {
        nextIv.completed = true;
      } else {
        nextIv.currentQuestionIndex += 1;
      }
    }
    setGameState(updated);
  };

  // Elections & Coalition Actions
  const handleCampaignAction = (action: 'MegaRally' | 'BoothDrive' | 'TicketDistribution') => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    if (!spendAP(next, 1)) return;

    if (action === 'MegaRally') {
      if (next.finances.partyTreasuryCr < 30) return;
      next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - 30);
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + 4, 0, 100);
      next.states.slice(0, 4).forEach((s) => (s.playerStatePop = clamp(s.playerStatePop + 3, 0, 100)));
      pushToast('National Mega Rally Blitz electrified crowds (+4% Nat Pop, +3% top 4 states).', 'success');
    } else if (action === 'BoothDrive') {
      if (next.finances.partyTreasuryCr < 20) return;
      next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - 20);
      next.metrics.cadreSupport = clamp(next.metrics.cadreSupport + 5, 0, 100);
      next.metrics.constituencyPop = clamp(next.metrics.constituencyPop + 4, 0, 100);
      pushToast('Panna Pramukh booth drive strengthened ground turnout (+5% Cadre, +4% Seat Pop).', 'success');
    } else if (action === 'TicketDistribution') {
      next.metrics.partyTrust = clamp(next.metrics.partyTrust + 4, 0, 100);
      next.metrics.loyalMPs += 3;
      pushToast('Winnability Ticket Audit rewarded loyalists (+4% Party Trust, +3 Loyal MPs).', 'success');
    }
    setGameState(next);
  };

  const handleToggleCoalitionAlly = (partyId: string) => {
    if (!gameState) return;
    const next = structuredClone(gameState);
    const playerInRuling = next.coalitionPartnerIds.includes(next.player.partyId);
    const myBloc = playerInRuling ? next.coalitionPartnerIds : next.grandAllianceIds;
    const otherBloc = playerInRuling ? next.grandAllianceIds : next.coalitionPartnerIds;
    const party = next.parties.find((p) => p.id === partyId);
    if (!party) return;

    const alreadyAllied = myBloc.includes(partyId);
    if (!alreadyAllied && next.finances.partyTreasuryCr < 35) {
      pushToast('Need ₹35 Cr Party Treasury to seal seat-sharing pact.', 'warning');
      return;
    }
    if (!spendAP(next, 1)) return;

    if (alreadyAllied) {
      const idx = myBloc.indexOf(partyId);
      if (idx >= 0) myBloc.splice(idx, 1);
      if (!otherBloc.includes(partyId)) otherBloc.push(partyId);
      pushToast(`Parted ways with ${party.name} (${party.shortName}).`, 'warning');
    } else {
      next.finances.partyTreasuryCr = round1(next.finances.partyTreasuryCr - 35);
      const otherIdx = otherBloc.indexOf(partyId);
      if (otherIdx >= 0) otherBloc.splice(otherIdx, 1);
      myBloc.push(partyId);
      pushToast(`Alliance pact sealed with ${party.name} (${party.shortName})!`, 'success');
    }
    setGameState(next);
  };

  const handleTriggerFloorTest = () => {
    if (!gameState) return;
    if (gameState.actionPoints < 1) return;
    const next = structuredClone(gameState);
    next.actionPoints -= 1;
    const rulingSeats = next.coalitionPartnerIds.reduce(
      (s, id) => s + (next.parties.find((p) => p.id === id)?.seats ?? 0),
      0
    );
    const poached = next.npcs.filter((n) => n.isPoached).reduce((s, n) => s + n.seatStrength, 0);
    const effectiveRuling = next.coalitionPartnerIds.includes(next.player.partyId)
      ? rulingSeats + Math.round(poached * 0.5)
      : rulingSeats - Math.round(poached * 0.5);

    if (effectiveRuling >= 272) {
      next.metrics.nationalPop = clamp(next.metrics.nationalPop + (next.coalitionPartnerIds.includes(next.player.partyId) ? 3 : -2), 0, 100);
      next.newsTicker.unshift({
        id: `news_ft_${Date.now()}`,
        turn: next.turn,
        dateLabel: formatDateLabel(next.month, next.year),
        headline: `FLOOR TEST SURVIVED: Treasury coalition wins Lok Sabha trust vote (${effectiveRuling} MPs).`,
        category: 'Parliament',
      });
      setGameState(next);
      pushToast(`Floor Test survived by Treasury benches (${effectiveRuling}/543).`, 'info');
    } else {
      const afterSnap = resolveElection(next, 'Snap Election after Floor Test');
      setGameState(afterSnap);
      pushToast(`GOVERNMENT FELL IN FLOOR TEST (${effectiveRuling}/543)! Snap General Election resolved!`, 'danger');
    }
  };

  const handleCallSnapElection = () => {
    if (!gameState) return;
    const afterSnap = resolveElection(gameState, 'Scheduled General Election');
    setGameState(afterSnap);
    setActiveTab('overview');
    pushToast(afterSnap.lastElectionResult?.summary ?? 'General Election concluded!', 'info');
  };

  // All-Party Summit, Custom Maneuver & Dynamic AI Scenario
  const handleSummitNegotiate = async (proposal: string) => {
    if (!gameState || gameState.actionPoints < 1) return;
    setAiBusy(true);
    const result = await runPoliticalAI('all_party', proposal, gameState);
    setAiBusy(false);
    const updated = applyAIOutcome(gameState, result, `All-Party Summit: ${proposal.slice(0, 48)}`);
    updated.actionPoints = Math.max(0, updated.actionPoints - 1);
    setGameState(updated);
    pushToast(`All-Party Summit concluded: ${result.narrative.slice(0, 110)}`, 'success');
  };

  const handleCustomManeuver = async (text: string) => {
    if (!gameState || gameState.actionPoints < 1) return;
    setAiBusy(true);
    const result = await runPoliticalAI('custom_move', text, gameState);
    setAiBusy(false);
    const updated = applyAIOutcome(gameState, result, `Custom Move: ${text.slice(0, 48)}`);
    updated.actionPoints = Math.max(0, updated.actionPoints - 1);
    setGameState(updated);
    pushToast(
      `${result.headline}${result.source === 'fallback' ? ' (Local Fallback)' : ` (${result.modelUsed})`}`,
      'success'
    );
  };

  const handleTriggerDynamicScenario = async () => {
    if (!gameState) return;
    setAiBusy(true);
    const result = await runPoliticalAI(
      'dynamic_scenario',
      'Generate a realistic, urgent unscripted Indian political crisis, sting operation, Supreme Court intervention, or coalition revolt tailored to the current game state.',
      gameState
    );
    setAiBusy(false);
    const updated = applyAIOutcome(gameState, result, 'Dynamic AI Crisis Trigger');
    setGameState(updated);
    setActiveTab('overview');
    pushToast(`NEW SCENARIO: ${result.headline}`, 'warning');
  };

  if (!gameState) {
    return (
      <NewGameSetup
        hasSavedGame={hasSavedGame}
        onStartNewGame={handleStartNewGame}
        onResumeSaved={handleResumeSaved}
        onImportSave={handleImportSave}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0B111E] text-slate-100 flex flex-col">
      <TopBar
        state={gameState}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((d) => !d)}
        onToggleMobileNav={() => setMobileNavOpen((m) => !m)}
        onOpenSettings={() => setSettingsOpen(true)}
        onEndMonth={handleEndMonth}
      />

      <div className="flex-1 flex min-w-0">
        <Sidebar
          state={gameState}
          activeTab={activeTab}
          mobileOpen={mobileNavOpen}
          onSelectTab={setActiveTab}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main className="flex-1 min-w-0 p-5 sm:p-6 overflow-x-hidden">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'overview' && (
              <OverviewTab
                state={gameState}
                onResolveCrisis={handleResolveCrisis}
                onOpenSummit={() => setSummitOpen(true)}
                onJumpTab={setActiveTab}
              />
            )}
            {activeTab === 'sansad' && (
              <SansadTab
                state={gameState}
                aiBusy={aiBusy}
                onRequestMic={handleRequestMic}
                onDeliverSpeech={handleDeliverSpeech}
                onDraftCustomBill={handleDraftCustomBill}
                onAdvanceBillStage={handleAdvanceBillStage}
                onVoteBill={handleVoteBill}
                onOpenSummit={() => setSummitOpen(true)}
              />
            )}
            {activeTab === 'governance' && (
              <GovernanceTab
                state={gameState}
                onUpdatePolicy={handleUpdatePolicy}
                onMinistryAction={handleMinistryAction}
                onOppositionAction={handleOppositionAction}
                onMPAction={handleMPAction}
              />
            )}
            {activeTab === 'geography' && (
              <GeographyTab
                state={gameState}
                onFundProject={handleFundProject}
                onStateTour={handleStateTour}
              />
            )}
            {activeTab === 'backroom' && (
              <BackroomTab
                state={gameState}
                onPoachNPC={handlePoachNPC}
                onFundFaction={handleFundFaction}
                onHandleDeal={handleDeal}
                onPartyManeuver={handlePartyManeuver}
              />
            )}
            {activeTab === 'business' && (
              <BusinessTab
                state={gameState}
                onBusinessAction={handleBusinessAction}
                onTransferFunds={handleTransferFunds}
              />
            )}
            {activeTab === 'courts' && (
              <CourtsTab
                state={gameState}
                onLegalAction={handleLegalAction}
                onWeaponizeAgency={handleWeaponizeAgency}
                onCustodyDirective={handleCustodyDirective}
              />
            )}
            {activeTab === 'media' && (
              <MediaTab
                state={gameState}
                aiBusy={aiBusy}
                onSocialAction={handleSocialAction}
                onCustomSocialPost={handleCustomSocialPost}
                onStartInterview={handleStartInterview}
                onAnswerInterview={handleAnswerInterview}
                onCloseInterview={() =>
                  setGameState((prev) => (prev ? { ...prev, activeInterview: null } : prev))
                }
              />
            )}
            {activeTab === 'elections' && (
              <ElectionsTab
                state={gameState}
                onCampaignAction={handleCampaignAction}
                onToggleCoalitionAlly={handleToggleCoalitionAlly}
                onTriggerFloorTest={handleTriggerFloorTest}
                onCallSnapElection={handleCallSnapElection}
              />
            )}
          </div>
        </main>

        {drawerOpen && (
          <div className="hidden lg:block">
            <RightDrawer
              state={gameState}
              aiBusy={aiBusy}
              onCustomManeuver={handleCustomManeuver}
              onTriggerDynamicScenario={handleTriggerDynamicScenario}
            />
          </div>
        )}
      </div>

      {/* Live Feedback Toasts */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-md w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-md border text-xs font-medium shadow-lg ${
              t.tone === 'success'
                ? 'bg-emerald-950/95 border-emerald-700 text-emerald-100'
                : t.tone === 'danger'
                ? 'bg-red-950/95 border-red-700 text-red-100'
                : t.tone === 'warning'
                ? 'bg-amber-950/95 border-amber-700 text-amber-100'
                : 'bg-slate-900/95 border-slate-700 text-slate-100'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      <SettingsModal
        open={settingsOpen}
        aiModel={gameState.aiModel}
        onChangeModel={(model: AIModelId) => {
          setGameState((prev) => (prev ? { ...prev, aiModel: model } : prev));
          pushToast(`AI engine switched to ${model}.`, 'info');
        }}
        onExportSave={handleExportSave}
        onImportSave={handleImportSave}
        onResetNewGame={() => setGameState(null)}
        onClose={() => setSettingsOpen(false)}
      />

      <AllPartySummitModal
        open={summitOpen}
        state={gameState}
        aiBusy={aiBusy}
        onNegotiate={handleSummitNegotiate}
        onClose={() => setSummitOpen(false)}
      />
    </div>
  );
}
