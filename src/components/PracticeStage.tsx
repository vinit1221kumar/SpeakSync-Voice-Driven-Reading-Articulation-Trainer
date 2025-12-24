"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { Topic } from "@/src/data/topics";
import { Icon } from "@/src/components/Icons";
import { useSpeechTracker } from "@/src/hooks/useSpeechTracker";
import type { TrackerCompletion } from "@/src/hooks/useSpeechTracker";

const subscribeToRuntime = () => () => {};
const getRuntimeSnapshot = () => /\bElectron\//i.test(navigator.userAgent);
const getServerRuntimeSnapshot = () => false;

type PracticeStageProps = {
  topic: Topic;
  text: string;
  pace: number;
  onComplete: (result: TrackerCompletion) => void;
  onBack: () => void;
};

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function PracticeStage({ topic, text, pace, onComplete, onBack }: PracticeStageProps) {
  const tracker = useSpeechTracker(text, pace, onComplete);
  const isEmbeddedBrowser = useSyncExternalStore(
    subscribeToRuntime,
    getRuntimeSnapshot,
    getServerRuntimeSnapshot,
  );
  const percentage = tracker.targetWords.length
    ? Math.round((tracker.cursor / tracker.targetWords.length) * 100)
    : 0;
  const renderedWords = useMemo(() => {
    const parts: ReactNode[] = [];
    const expression = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
    let previousEnd = 0;
    let wordIndex = 0;
    for (const match of text.matchAll(expression)) {
      const start = match.index ?? 0;
      if (start > previousEnd) parts.push(text.slice(previousEnd, start));
      const word = match[0];
      const isWrong = tracker.wrongWordIndices.has(wordIndex)
        || tracker.interimWrongWordIndices.has(wordIndex);
      const wordClass = isWrong
        ? "word word-wrong"
        : wordIndex < tracker.cursor
          ? "word word-done"
          : wordIndex === tracker.cursor
            ? "word word-active"
            : "word word-upcoming";
      parts.push(
        <span key={`word-${wordIndex}`} className={wordClass}>
          {word}
        </span>,
      );
      previousEnd = start + word.length;
      wordIndex += 1;
    }
    if (previousEnd < text.length) parts.push(text.slice(previousEnd));
    return parts;
  }, [text, tracker.cursor, tracker.interimWrongWordIndices, tracker.wrongWordIndices]);

  const notice = isEmbeddedBrowser
    ? "This page is open in VS Code’s embedded browser, where speech recognition may not work. Open http://localhost:3000 in Chrome or Edge to practice."
    : tracker.status === "unsupported"
    ? "Speech recognition isn’t available in this browser. Try the latest Chrome or Edge."
    : tracker.status === "error"
      ? tracker.errorMessage
      : null;

  return (
    <main className="min-h-screen">
      <header className="border-b border-white/[0.075] bg-[#0b0d0e]/90">
        <div className="page-shell flex min-h-[72px] items-center justify-between gap-5">
          <button onClick={onBack} className="flex items-center gap-2 text-[12px] text-[#9da198] transition hover:text-white" aria-label="Back to topics">
            <span className="rotate-180"><Icon name="arrow" size={15} /></span>
            <span className="hidden sm:inline">All topics</span>
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[12px] font-medium text-[#dfe1da]">{topic.title}</p>
            <p className="mt-0.5 text-[10px] text-[#777d74]">{pace} WPM target</p>
          </div>
          <div className="flex items-center gap-4 text-[11px] tabular-nums text-[#aeb2aa] sm:gap-6">
            <span className="flex items-center gap-1.5"><Icon name="clock" size={14} className="text-[#777d74]" />{formatTime(tracker.elapsedSeconds)}</span>
            <span className="hidden sm:flex items-center gap-1.5"><Icon name="wave" size={15} className="text-[#a4b777]" />{tracker.estimatedWpm} <span className="text-[#737970]">WPM</span></span>
          </div>
        </div>
        <div className="h-[2px] bg-white/[0.055]">
          <div className="meter-bar h-full bg-[#d7f56a]" style={{ width: `${percentage}%` }} />
        </div>
      </header>

      <div className="page-shell pb-12">
        <div className="mx-auto max-w-[880px]">
          <div className="mt-8 flex items-center justify-between text-[10px] text-[#747a72] sm:mt-10">
            <span className="tracking-[0.13em]">{topic.label}</span>
            <span className="tabular-nums">{percentage}% <span className="ml-1 text-[#575d56]">COMPLETE</span></span>
          </div>
          <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-white/[0.07]">
            <div className="meter-bar h-full rounded-full bg-[#d7f56a]" style={{ width: `${percentage}%` }} />
          </div>

          <section
            aria-label="Practice text"
            className={`fade-up mt-9 min-h-[300px] rounded-[20px] border bg-[#101314]/85 px-5 py-7 transition-all duration-300 sm:mt-11 sm:px-10 sm:py-10 ${
              tracker.status === "listening"
                ? "border-[#d7f56a]/28 shadow-[0_30px_90px_rgba(0,0,0,0.22),0_0_0_1px_rgba(215,245,106,0.08)]"
                : "border-white/[0.08] shadow-[0_30px_90px_rgba(0,0,0,0.16)]"
            }`}
          >
            <div className="mb-7 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[10px] tracking-[0.12em] text-[#7c837a]">
                <span className={`size-1.5 rounded-full bg-[#d7f56a] ${tracker.status === "listening" ? "pulse-dot" : ""}`} />
                {tracker.status === "listening" ? "LISTENING LIVE" : "READ AT YOUR OWN PACE"}
              </div>
              {tracker.estimatedWpm > 0 && (
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium tabular-nums ${
                  Math.abs(tracker.estimatedWpm - pace) <= 15
                    ? "border-[#d7f56a]/25 bg-[#d7f56a]/[0.08] text-[#d7f56a]"
                    : tracker.estimatedWpm > pace
                      ? "border-[#e2cb87]/25 bg-[#e2cb87]/[0.08] text-[#e2cb87]"
                      : "border-[#9cc4ce]/25 bg-[#9cc4ce]/[0.08] text-[#9cc4ce]"
                }`}>
                  {Math.abs(tracker.estimatedWpm - pace) <= 15
                    ? "On target pace"
                    : tracker.estimatedWpm > pace
                      ? "Slightly brisk"
                      : "Gentle pace"}
                </span>
              )}
            </div>
            <p className="text-[clamp(1.38rem,3vw,2.1rem)] leading-[1.9] tracking-[-0.035em] font-normal text-[#e5e7e1]">
              {renderedWords}
            </p>
            {notice && (
              <div role="status" className="mt-7 rounded-[10px] border border-[#d6a270]/25 bg-[#d6a270]/[0.08] px-4 py-3 text-[12px] leading-5 text-[#e4c29d]">
                {notice}
              </div>
            )}
          </section>

          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-h-[40px]">
              {tracker.status === "listening" ? (
                <div className="flex items-start gap-2.5 text-[11px] text-[#c4cabd]">
                  <span aria-hidden="true" className="mt-1 flex h-3 items-end gap-[2px]">
                    <span className="eq-bar h-full w-[2.5px] rounded-full bg-[#d7f56a]" />
                    <span className="eq-bar eq-bar-2 h-full w-[2.5px] rounded-full bg-[#d7f56a]" />
                    <span className="eq-bar eq-bar-3 h-full w-[2.5px] rounded-full bg-[#d7f56a]" />
                  </span>
                  <p className="line-clamp-2 max-w-[500px] leading-5">
                    Listening
                    {tracker.transcript
                      ? <span className="text-[#92998f]"> · Heard: {tracker.transcript}</span>
                      : <span className="text-[#6c726a]"> · Speak your first line to begin.</span>}
                  </p>
                </div>
              ) : tracker.transcript ? (
                <p className="line-clamp-2 max-w-[490px] text-[11px] leading-5 text-[#787f77]">
                  <span className="mr-1.5 text-[#9ca392]">HEARD</span>{tracker.transcript}
                </p>
              ) : (
                <p className="text-[11px] leading-5 text-[#7c827a]">Take a breath. Your first word is ready when you are.</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={tracker.restart}
                className="flex size-[44px] items-center justify-center rounded-[11px] border border-white/[0.1] text-[#a1a69d] transition hover:border-white/[0.2] hover:bg-white/[0.04] hover:text-white"
                aria-label="Restart practice"
                title="Restart"
              >
                <Icon name="refresh" size={17} />
              </button>
              <button
                onClick={tracker.status === "listening" ? tracker.pause : tracker.start}
                disabled={tracker.supported === false}
                className={`flex min-w-[168px] items-center justify-center gap-2 rounded-[11px] px-5 py-[13px] text-[12px] font-semibold transition active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40 ${
                  tracker.status === "listening"
                    ? "border border-[#d7f56a]/40 bg-[#d7f56a]/15 text-[#e4fb8f] hover:bg-[#d7f56a]/22"
                    : "bg-[#d7f56a] text-[#171a0f] shadow-[0_0_26px_rgba(215,245,106,0.22)] hover:bg-[#e2ff83]"
                }`}
              >
                <Icon name={tracker.status === "listening" ? "pause" : "mic"} size={16} />
                {tracker.status === "listening" ? "Pause session" : tracker.status === "paused" ? "Resume speaking" : "Start speaking"}
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-3 divide-x divide-white/[0.07] rounded-[15px] border border-white/[0.08] bg-white/[0.022] py-4">
            <div className="px-3 text-center">
              <p className="text-[17px] font-medium tabular-nums text-[#e8eae3]">{tracker.cursor}<span className="text-[#697067]">/{tracker.targetWords.length}</span></p>
              <p className="mt-1 text-[9px] tracking-[0.12em] text-[#7c827a]">WORDS TRACKED</p>
            </div>
            <div className="px-3 text-center">
              <p className="text-[17px] font-medium tabular-nums text-[#e8eae3]">{tracker.estimatedWpm}</p>
              <p className="mt-1 text-[9px] tracking-[0.12em] text-[#7c827a]">CURRENT WPM</p>
            </div>
            <div className="px-3 text-center">
              <p className={`text-[17px] font-medium tabular-nums ${tracker.fillerCount === 0 ? "text-[#b6d796]" : "text-[#e8eae3]"}`}>{tracker.fillerCount}</p>
              <p className="mt-1 text-[9px] tracking-[0.12em] text-[#7c827a]">FILLER WORDS</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
