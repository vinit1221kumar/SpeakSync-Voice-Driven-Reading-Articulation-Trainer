"use client";

import { Icon } from "@/src/components/Icons";
import type { SessionStats } from "@/src/data/topics";

type ScorecardProps = {
  stats: SessionStats;
  onPracticeAgain: () => void;
  onChooseTopic: () => void;
};

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function Scorecard({ stats, onPracticeAgain, onChooseTopic }: ScorecardProps) {
  const accuracy = stats.totalWords
    ? Math.round((stats.trackedWords / stats.totalWords) * 100)
    : 0;
  const wordsNotMatched = Math.max(0, stats.totalWords - stats.trackedWords);
  const fillerRate = stats.elapsedSeconds > 0
    ? (stats.fillerCount * 60 / stats.elapsedSeconds).toFixed(1)
    : null;
  const paceDifference = stats.averageWpm - stats.targetWpm;
  const paceMessage = Math.abs(paceDifference) <= 10
    ? "Right in your rhythm"
    : paceDifference > 0
      ? `${paceDifference} WPM above your target`
      : `${Math.abs(paceDifference)} WPM below your target`;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div aria-hidden="true" className="soft-grid pointer-events-none absolute inset-x-0 top-0 h-[540px]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/4 h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-[#d7f56a]/[0.06] blur-[110px]" />
      <section role="dialog" aria-modal="true" aria-labelledby="score-title" className="pop-in relative w-full max-w-[680px] rounded-[22px] border border-white/[0.1] bg-[#101314]/95 p-5 shadow-[0_35px_110px_rgba(0,0,0,0.5)] sm:p-8">
        <div className="flex items-center justify-between border-b border-white/[0.075] pb-5">
          <div className="flex items-center gap-2 text-[12px] font-semibold tracking-[-0.04em]">
            <span className="flex size-7 items-center justify-center rounded-[9px] bg-[#d7f56a] text-[#15190d] shadow-[0_0_20px_rgba(215,245,106,0.2)]"><Icon name="wave" size={15} /></span>
            speak<span className="-ml-2 text-[#d7f56a]">sync</span>
          </div>
          <span className="rounded-full border border-[#d7f56a]/20 bg-[#d7f56a]/[0.06] px-3 py-1 text-[9px] font-medium tracking-[0.13em] text-[#cde08a]">SESSION COMPLETE</span>
        </div>
        <div className="pt-7 text-center">
          <div className="ring-pulse mx-auto flex size-[56px] items-center justify-center rounded-full border border-[#d7f56a]/35 bg-[#d7f56a]/[0.1] text-[#d7f56a]">
            <Icon name="check" size={26} strokeWidth={2.2} />
          </div>
          <p className="mt-5 text-[10px] tracking-[0.16em] text-[#92998a]">{stats.title.toUpperCase()}</p>
          <h1 id="score-title" className="mt-2 text-[32px] font-medium tracking-[-0.065em] text-[#f0f1ec]">
            {accuracy >= 90 ? "Strong finish." : "That’s a wrap."}
          </h1>
          <p className="mt-2 text-[12px] text-[#8f958c]">
            {Math.abs(paceDifference) <= 10 && stats.fillerCount === 0
              ? "Steady pace and zero filler words — nicely done."
              : "You showed up. That’s how confidence grows."}
          </p>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div className="rounded-[13px] border border-white/[0.08] bg-white/[0.024] p-4">
            <p className="text-[9px] tracking-[0.13em] text-[#858b80]">TIME ELAPSED</p>
            <p className="mt-2 text-[26px] font-medium tabular-nums tracking-[-0.05em] text-[#f0f1ec]">{formatTime(stats.elapsedSeconds)}</p>
          </div>
          <div className="rounded-[13px] border border-white/[0.08] bg-white/[0.024] p-4">
            <p className="text-[9px] tracking-[0.13em] text-[#858b80]">READING PACE</p>
            <p className="mt-2 text-[26px] font-medium tabular-nums tracking-[-0.05em] text-[#f0f1ec]">{stats.averageWpm}<span className="ml-1 text-[12px] font-normal text-[#858b80]">WPM</span></p>
            <p className="mt-0.5 text-[10px] text-[#939c84]">{paceMessage}</p>
            <p className="mt-1 text-[10px] text-[#737a70]">Target: {stats.targetWpm} WPM</p>
          </div>
          <div className="rounded-[13px] border border-white/[0.08] bg-white/[0.024] p-4">
            <p className="text-[9px] tracking-[0.13em] text-[#858b80]">SCRIPT MATCH</p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="text-[26px] font-medium tabular-nums tracking-[-0.05em] text-[#f0f1ec]">{accuracy}<span className="ml-0.5 text-[14px] text-[#798076]">%</span></p>
              <span className="text-[10px] tabular-nums text-[#a2a89a]">{stats.trackedWords} / {stats.totalWords} words</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.08]"><div className="meter-bar h-full rounded-full bg-[#d7f56a]" style={{ width: `${accuracy}%` }} /></div>
          </div>
          <div className="rounded-[13px] border border-white/[0.08] bg-white/[0.024] p-4">
            <p className="text-[9px] tracking-[0.13em] text-[#858b80]">WORDS NOT MATCHED</p>
            <p className={`mt-2 text-[26px] font-medium tabular-nums tracking-[-0.05em] ${wordsNotMatched === 0 ? "text-[#b6d796]" : "text-[#f0f1ec]"}`}>{wordsNotMatched}</p>
            <p className="mt-0.5 text-[10px] text-[#858c82]">Not confirmed in the transcript</p>
          </div>
          <div className="rounded-[13px] border border-white/[0.08] bg-white/[0.024] p-4">
            <p className="text-[9px] tracking-[0.13em] text-[#858b80]">FILLER WORDS</p>
            <p className={`mt-2 text-[26px] font-medium tabular-nums tracking-[-0.05em] ${stats.fillerCount === 0 ? "text-[#b6d796]" : "text-[#f0f1ec]"}`}>{stats.fillerCount}</p>
            <p className="mt-0.5 text-[10px] text-[#858c82]">{fillerRate === null ? "Rate unavailable" : `${fillerRate} per minute`}</p>
          </div>
        </div>
        <p className="mt-4 text-[10px] leading-5 text-[#737a70]">
          Script match is based on browser speech recognition output; it is not a pronunciation or accent score.
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button onClick={onPracticeAgain} className="flex flex-1 items-center justify-center gap-2 rounded-[11px] bg-[#d7f56a] px-4 py-[13px] text-[12px] font-semibold text-[#171a0f] shadow-[0_0_24px_rgba(215,245,106,0.18)] transition hover:bg-[#e2ff83] active:scale-[0.985]">
            <Icon name="refresh" size={15} /> Practice again
          </button>
          <button onClick={onChooseTopic} className="flex flex-1 items-center justify-center gap-2 rounded-[11px] border border-white/[0.11] px-4 py-[13px] text-[12px] font-medium text-[#d4d7ce] transition hover:border-white/[0.2] hover:bg-white/[0.05]">
            Choose another topic <Icon name="arrow" size={15} />
          </button>
        </div>
        <p className="mt-4 text-center text-[10px] text-[#62685f]">Your progress is saved privately on this device.</p>
      </section>
    </main>
  );
}
