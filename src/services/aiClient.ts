import { generateLocalFallbackAI } from '../engine/gameEngine';
import type { AIActionResult, GameState } from '../types/game';

export type AIActionKind =
  | 'speech'
  | 'custom_bill'
  | 'social_post'
  | 'tv_interview_start'
  | 'tv_interview_answer'
  | 'all_party'
  | 'custom_move'
  | 'dynamic_scenario';

export async function runPoliticalAI(
  kind: AIActionKind,
  userText: string,
  state: GameState
): Promise<AIActionResult> {
  const party = state.parties.find((p) => p.id === state.player.partyId);
  const homeConst = state.constituencies.find((c) => c.id === state.player.homeConstituencyId);
  const myMin = state.player.assignedMinistryId
    ? state.ministries.find((m) => m.id === state.player.assignedMinistryId)
    : null;

  const snapshot = {
    turn: state.turn,
    month: state.month,
    year: state.year,
    monthsToElection: state.monthsToElection,
    session: state.session,
    leader: state.player.name,
    role: state.player.role,
    ministry: myMin?.name ?? null,
    party: party?.name,
    partyShort: party?.shortName,
    constituency: homeConst?.name,
    metrics: state.metrics,
    corruptionExposure: state.player.corruptionExposure,
    inCustody: state.player.inCustodyTurns > 0,
    kpis: state.kpis,
    activeCrises: state.crises.filter((c) => !c.resolved).map((c) => c.title),
    recentHeadlines: state.newsTicker.slice(0, 4).map((n) => n.headline),
  };

  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind,
        userText,
        model: state.aiModel,
        snapshot,
      }),
    });

    if (!res.ok) {
      let errMsg = `AI service unavailable (HTTP ${res.status})`;
      try {
        const body = await res.json();
        if (body?.error) errMsg = body.error;
      } catch {
        // ignore JSON parse error on non-JSON body
      }
      return generateLocalFallbackAI(kind, userText, state, errMsg);
    }

    const data = (await res.json()) as AIActionResult;
    if (!data || !data.narrative) {
      return generateLocalFallbackAI(kind, userText, state, 'Empty structured response from AI');
    }
    return data;
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Network error calling AI route';
    return generateLocalFallbackAI(kind, userText, state, errMsg);
  }
}
