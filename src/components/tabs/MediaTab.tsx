import React, { useState } from 'react';
import { Flame, MessageSquare, Radio, Send, Tv } from 'lucide-react';
import type { GameState } from '../../types/game';

interface MediaTabProps {
  state: GameState;
  aiBusy: boolean;
  onSocialAction: (action: 'Statement' | 'ITCell' | 'FactCheck' | 'DropLeak') => void;
  onCustomSocialPost: (text: string) => Promise<void>;
  onStartInterview: (networkId: string) => Promise<void>;
  onAnswerInterview: (stance: string, customAnswer?: string) => Promise<void>;
  onCloseInterview: () => void;
}

const INTERVIEW_STANCES = [
  { id: 'Aggressive Counter-Attack', desc: 'Turn the tables on rivals & question the anchor framing' },
  { id: 'Data & Policy Defense', desc: 'Cite GDP, capex, and parliamentary committee statistics' },
  { id: 'Emotional Grassroots Appeal', desc: 'Speak directly to farmers, youth, and ordinary families' },
  { id: 'Diplomatic Deflection', desc: 'Pivot smoothly toward national unity & upcoming projects' },
];

export const MediaTab: React.FC<MediaTabProps> = ({
  state,
  aiBusy,
  onSocialAction,
  onCustomSocialPost,
  onStartInterview,
  onAnswerInterview,
  onCloseInterview,
}) => {
  const [customPost, setCustomPost] = useState('');
  const [customAnswer, setCustomAnswer] = useState('');

  const interview = state.activeInterview;
  const activeQuestion =
    interview && !interview.completed ? interview.questions[interview.currentQuestionIndex] : null;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-50">Media War Room · JanManch & Prime-Time TV</h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Media Buzz: {state.player.mediaBuzz}/100 · National Popularity: {state.metrics.nationalPop}% · Party
            Treasury: ₹{state.finances.partyTreasuryCr.toFixed(0)} Cr
          </p>
        </div>
      </div>

      {/* LIVE INTERACTIVE PRIME-TIME TV INTERVIEW STUDIO */}
      {interview && (
        <section className="p-5 rounded-lg border border-amber-500 bg-[#111827] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <div className="text-xs font-mono text-red-400 font-semibold">
                ON AIR · {interview.networkName} ({interview.slant})
              </div>
              <h2 className="text-base font-bold text-slate-50 mt-0.5">
                Live Prime-Time Interview with {interview.anchor}
              </h2>
            </div>
            <div className="text-right font-mono text-xs tabular-nums">
              <div className="text-amber-400">
                Question {Math.min(interview.currentQuestionIndex + 1, interview.questions.length)} of{' '}
                {interview.questions.length}
              </div>
              <div className="text-slate-300">
                Net Pop Shift: {interview.totalPopDelta >= 0 ? `+${interview.totalPopDelta}` : interview.totalPopDelta}%
              </div>
            </div>
          </div>

          {/* Previous Q&A History */}
          {interview.questions.filter((q) => q.answered).length > 0 && (
            <div className="space-y-2">
              {interview.questions
                .filter((q) => q.answered)
                .map((q, idx) => (
                  <div key={idx} className="p-3 rounded bg-[#0B111E] border border-slate-800 text-xs space-y-1">
                    <div className="text-slate-400 font-medium">Q{idx + 1}: {q.question}</div>
                    <div className="text-amber-200">Your Stance: {q.playerResponse}</div>
                    <div className="text-slate-300 italic">{q.anchorReaction}</div>
                  </div>
                ))}
            </div>
          )}

          {!interview.completed && activeQuestion ? (
            <div className="space-y-4">
              <div className="p-4 rounded-md bg-[#0B111E] border border-slate-700">
                <div className="text-[11px] font-mono text-amber-400 mb-1">Topic: {activeQuestion.context}</div>
                <p className="text-sm font-medium text-slate-50 leading-relaxed">“{activeQuestion.question}”</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {INTERVIEW_STANCES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={aiBusy}
                    onClick={() => onAnswerInterview(s.id)}
                    className="text-left p-3 rounded-md border border-slate-700 bg-slate-900 hover:border-amber-500 disabled:opacity-50 transition-colors"
                  >
                    <div className="text-xs font-semibold text-slate-100">{s.id}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{s.desc}</div>
                  </button>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!customAnswer.trim() || aiBusy) return;
                  const txt = customAnswer.trim();
                  setCustomAnswer('');
                  await onAnswerInterview('Custom Live Answer', txt);
                }}
                className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800"
              >
                <label htmlFor="custom-tv-answer" className="sr-only">
                  Write a custom television interview answer
                </label>
                <input
                  id="custom-tv-answer"
                  type="text"
                  value={customAnswer}
                  onChange={(e) => setCustomAnswer(e.target.value)}
                  placeholder="Or deliver your own custom prime-time comeback live..."
                  className="flex-1 px-3 py-2 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
                />
                <button
                  type="submit"
                  disabled={aiBusy || !customAnswer.trim()}
                  className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap"
                >
                  {aiBusy ? 'Broadcasting...' : 'Deliver Custom Answer'}
                </button>
              </form>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-emerald-300 font-mono">
                Broadcast Wrapped! TRP Peak: {interview.totalTrp} · Total National Popularity Shift:{' '}
                {interview.totalPopDelta >= 0 ? `+${interview.totalPopDelta}%` : `${interview.totalPopDelta}%`}
              </div>
              <button
                type="button"
                onClick={onCloseInterview}
                className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs"
              >
                Exit Studio
              </button>
            </div>
          )}
        </section>
      )}

      {/* Two-Column Split: JanManch Social Feed + TV Networks */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: JanManch Social Feed & PR Operations */}
        <section className="xl:col-span-7 space-y-4">
          <div className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-amber-400" aria-hidden="true" />
              JanManch Digital Command & IT Cell
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                disabled={state.actionPoints < 1}
                onClick={() => onSocialAction('Statement')}
                className="p-2.5 rounded border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 text-xs font-medium text-slate-100 text-left"
              >
                <div>Official Statement</div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">1 AP · +Buzz, +Pop</div>
              </button>
              <button
                type="button"
                disabled={state.actionPoints < 1 || state.finances.partyTreasuryCr < 15}
                onClick={() => onSocialAction('ITCell')}
                className="p-2.5 rounded border border-slate-700 bg-[#0B111E] hover:border-amber-500 disabled:opacity-50 text-xs font-medium text-slate-100 text-left"
              >
                <div>IT Cell Trend</div>
                <div className="text-[10px] font-mono text-amber-400 mt-0.5">1 AP · -₹15Cr Party</div>
              </button>
              <button
                type="button"
                disabled={state.actionPoints < 1}
                onClick={() => onSocialAction('FactCheck')}
                className="p-2.5 rounded border border-slate-700 bg-[#0B111E] hover:border-emerald-500 disabled:opacity-50 text-xs font-medium text-slate-100 text-left"
              >
                <div>Fact-Check Drive</div>
                <div className="text-[10px] font-mono text-emerald-400 mt-0.5">1 AP · -Exposure</div>
              </button>
              <button
                type="button"
                disabled={state.actionPoints < 1}
                onClick={() => onSocialAction('DropLeak')}
                className="p-2.5 rounded border border-red-900/70 bg-red-950/20 hover:border-red-500 disabled:opacity-50 text-xs font-medium text-red-100 text-left"
              >
                <div>Drop Rival Leak</div>
                <div className="text-[10px] font-mono text-red-300 mt-0.5">1 AP · +Viral Hit</div>
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!customPost.trim() || aiBusy || state.actionPoints < 1) return;
                const txt = customPost.trim();
                setCustomPost('');
                await onCustomSocialPost(txt);
              }}
              className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800"
            >
              <label htmlFor="janmanch-post-input" className="sr-only">
                Write custom JanManch post
              </label>
              <input
                id="janmanch-post-input"
                type="text"
                value={customPost}
                onChange={(e) => setCustomPost(e.target.value)}
                placeholder="Write a custom JanManch post or hashtag challenge (AI generates replies & virality)..."
                className="flex-1 px-3 py-2 text-xs rounded-md bg-[#0B111E] border border-slate-700 text-slate-100"
              />
              <button
                type="submit"
                disabled={aiBusy || !customPost.trim() || state.actionPoints < 1}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                {aiBusy ? 'Posting...' : 'Post Live (1 AP)'}
              </button>
            </form>
          </div>

          {/* Live Social Stream */}
          <div className="rounded-lg border border-slate-800 bg-[#111827] divide-y divide-slate-800/80">
            <div className="px-5 py-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                Live JanManch Stream
              </h3>
              <span className="text-[11px] font-mono text-slate-400">Real-time public & rival reactions</span>
            </div>
            {state.socialFeed.map((post) => (
              <article key={post.id} className="p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-100">{post.author}</span>{' '}
                    <span className="font-mono text-slate-400">{post.handle}</span>{' '}
                    <span className="text-slate-500">· {post.roleTag}</span>
                  </div>
                  <span
                    className={`font-mono text-[11px] ${
                      post.sentiment === 'Supportive'
                        ? 'text-emerald-400'
                        : post.sentiment === 'Hostile'
                        ? 'text-red-400'
                        : post.sentiment === 'Viral'
                        ? 'text-amber-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {post.sentiment} · {post.timestamp}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{post.content}</p>
                <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400 tabular-nums pt-0.5">
                  <span className="text-amber-400">{post.hashtag}</span>
                  <span>Likes: {post.likes.toLocaleString()}</span>
                  <span>Reposts: {post.reposts.toLocaleString()}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Right: TV Networks & Interview Invitations */}
        <section className="xl:col-span-5 space-y-3">
          <div className="p-5 rounded-lg border border-slate-800 bg-[#111827] space-y-4">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Tv className="w-4 h-4 text-amber-400" aria-hidden="true" />
              National Television Networks
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Accept a prime-time interview to face 3 dynamic questions grounded in your latest bills, KPIs, and
              exposure index. Owning Rashtra 24x7 in Business Empire boosts network favorability.
            </p>

            <div className="space-y-3">
              {state.tvNetworks.map((net) => (
                <div
                  key={net.id}
                  className="p-4 rounded-md bg-[#0B111E] border border-slate-800 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <Radio className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                        {net.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Anchor: {net.anchor} · {net.slant}
                      </div>
                    </div>
                    <div className="text-right font-mono text-[11px] tabular-nums">
                      <div className="text-slate-200">TRP {net.trpRating}</div>
                      <div className={net.playerFavorability >= 55 ? 'text-emerald-400' : 'text-amber-400'}>
                        Fav {net.playerFavorability}%
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={aiBusy || Boolean(interview) || state.actionPoints < 1}
                    onClick={() => onStartInterview(net.id)}
                    className="w-full py-2 px-3 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-50 text-xs font-semibold text-slate-100 transition-colors"
                  >
                    {aiBusy ? 'Preparing Studio...' : 'Accept Prime-Time Interview (1 AP)'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
