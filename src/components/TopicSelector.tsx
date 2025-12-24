"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { pacingOptions, topics } from "@/src/data/topics";
import type { SessionStats, Topic } from "@/src/data/topics";
import { Icon } from "@/src/components/Icons";

type TopicSelectorProps = {
  pace: number;
  onPaceChange: (pace: number) => void;
  onSelect: (topic: Topic, text?: string) => void;
};

const iconTone: Record<Topic["icon"], string> = {
  briefcase: "bg-[#202521] text-[#c5d6a0]",
  spark: "bg-[#24221c] text-[#e2cb87]",
  chat: "bg-[#1d2428] text-[#9cc4ce]",
  sound: "bg-[#27201f] text-[#e5a89a]",
  script: "bg-[#22221c] text-[#cad49a]",
};

function subscribeToProgress(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function getProgressSnapshot() {
  try {
    return window.localStorage.getItem("speaksync.sessions") ?? "";
  } catch (error) {
    console.error("Could not read SpeakSync progress from local storage.", error);
    return "";
  }
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return minutes ? `${minutes}:${String(remainder).padStart(2, "0")}` : `0:${String(remainder).padStart(2, "0")}`;
}

export default function TopicSelector({ pace, onPaceChange, onSelect }: TopicSelectorProps) {
  const [showCustom, setShowCustom] = useState(false);
  const [customText, setCustomText] = useState("");
  const savedProgress = useSyncExternalStore(subscribeToProgress, getProgressSnapshot, () => "");
  const recent = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(savedProgress || "[]");
      return Array.isArray(parsed) ? parsed.slice(0, 4) as SessionStats[] : [];
    } catch (error) {
      console.error("Could not parse SpeakSync progress from local storage.", error);
      return [];
    }
  }, [savedProgress]);

  function startCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = customText.trim();
    if (!cleaned) return;
    onSelect(
      {
        id: "custom",
        title: "Your own script",
        description: "A practice script written by you.",
        duration: "Your pace",
        label: "CUSTOM SCRIPT",
        icon: "script",
        text: cleaned,
      },
      cleaned,
    );
    setShowCustom(false);
  }

  return (
    <main className="relative min-h-screen overflow-hidden pb-16">
      <div aria-hidden="true" className="soft-grid pointer-events-none absolute inset-x-0 top-0 h-[560px]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[-120px] h-[340px] w-[620px] -translate-x-1/2 rounded-full bg-[#d7f56a]/[0.07] blur-[110px]" />
      <header className="page-shell relative z-10 flex h-[82px] items-center justify-between border-b border-white/[0.07]">
        <a href="#" className="group flex items-center gap-2.5 text-white no-underline" aria-label="SpeakSync home">
          <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#d7f56a] text-[#161a0e] shadow-[0_0_24px_rgba(215,245,106,0.22)] transition group-hover:scale-105">
            <Icon name="wave" size={18} strokeWidth={2} />
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.055em]">speak<span className="text-[#d7f56a]">sync</span></span>
        </a>
        <div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 text-[11px] text-[#9ea39b]">
          <span className="pulse-dot size-1.5 rounded-full bg-[#d7f56a]" />
          A little practice goes a long way
        </div>
      </header>

      <div className="page-shell relative z-10">
        <section className="fade-up mx-auto max-w-[720px] pt-[70px] text-center sm:pt-[88px]">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d7f56a]/20 bg-[#d7f56a]/[0.05] px-3.5 py-1.5 text-[10px] font-medium tracking-[0.16em] text-[#cde08a]">
            <span className="size-1.5 rounded-full bg-[#d7f56a]" />
            YOUR VOICE, IN MOTION
          </div>
          <h1 className="text-[clamp(2.5rem,6.6vw,4.55rem)] leading-[1.05] font-medium tracking-[-0.07em] text-[#f3f4ef]">
            What do you want to
            <br className="hidden sm:block" /> practice <span className="font-serif italic text-[#d7f56a]">today?</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[460px] text-[14px] leading-7 text-[#989d96]">
            Pick a moment, find your rhythm, and let the words come naturally. No pressure. Just progress.
          </p>
        </section>

        <section className="fade-up mx-auto mt-12 max-w-[900px]" style={{ animationDelay: "90ms" }}>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="text-[11px] font-medium tracking-[0.13em] text-[#8f948b]">CHOOSE YOUR SCENARIO</p>
              <p className="mt-1 text-[12px] text-[#727871]">A starting point for whatever’s on your mind.</p>
            </div>
            <span className="hidden text-[11px] tabular-nums text-[#626861] sm:block">01 — 05</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {topics.map((topic, index) => (
              <button
                key={topic.id}
                onClick={() => onSelect(topic)}
                className="topic-card group min-h-[152px] rounded-[16px] border border-white/[0.085] bg-[#101214]/88 p-5 text-left"
              >
                <div className="flex items-start justify-between">
                  <span className={`flex size-[40px] items-center justify-center rounded-[12px] ring-1 ring-inset ring-white/[0.06] transition duration-200 group-hover:scale-105 ${iconTone[topic.icon]}`}>
                    <Icon name={topic.icon} size={19} />
                  </span>
                  <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10px] tabular-nums tracking-wide text-[#858b82]">{topic.duration}</span>
                </div>
                <div className="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <span className="text-[9px] font-medium tracking-[0.16em] text-[#858d7f]">{topic.label}</span>
                    <h2 className="mt-1 text-[16px] font-medium tracking-[-0.035em] text-[#eef0e9] transition group-hover:text-white">{topic.title}</h2>
                    <p className="mt-1 text-[12px] leading-5 text-[#8a9088]">{topic.description}</p>
                  </div>
                  <span className="mb-1 flex size-8 shrink-0 items-center justify-center rounded-full border border-white/[0.1] text-[#82877d] transition duration-200 group-hover:translate-x-0.5 group-hover:border-[#d7f56a]/50 group-hover:bg-[#d7f56a]/10 group-hover:text-[#d7f56a]">
                    <Icon name="arrow" size={14} />
                  </span>
                </div>
                <span className="sr-only">Scenario {index + 1}</span>
              </button>
            ))}

            <button
              onClick={() => setShowCustom(true)}
              className="topic-card group min-h-[152px] rounded-[16px] border border-dashed border-white/[0.16] bg-white/[0.018] p-5 text-left"
            >
              <div className="flex items-start justify-between">
                <span className={`flex size-[40px] items-center justify-center rounded-[12px] ring-1 ring-inset ring-white/[0.06] transition duration-200 group-hover:scale-105 ${iconTone.script}`}>
                  <Icon name="script" size={19} />
                </span>
                <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10px] tracking-wide text-[#858b82]">YOUR WORDS</span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <span className="text-[9px] font-medium tracking-[0.16em] text-[#858d7f]">MAKE IT YOURS</span>
                  <h2 className="mt-1 text-[16px] font-medium tracking-[-0.035em] text-[#eef0e9] transition group-hover:text-white">Custom script</h2>
                  <p className="mt-1 text-[12px] leading-5 text-[#8a9088]">Bring your own words to practice.</p>
                </div>
                <span className="mb-1 flex size-8 shrink-0 items-center justify-center rounded-full border border-white/[0.1] text-[#82877d] transition duration-200 group-hover:translate-x-0.5 group-hover:border-[#d7f56a]/50 group-hover:bg-[#d7f56a]/10 group-hover:text-[#d7f56a]">
                  <Icon name="arrow" size={14} />
                </span>
              </div>
            </button>
          </div>
        </section>

        <section className="fade-up mx-auto mt-7 flex max-w-[900px] flex-col gap-5 rounded-[16px] border border-white/[0.08] bg-white/[0.022] px-5 py-[18px] sm:flex-row sm:items-center sm:justify-between sm:px-6" style={{ animationDelay: "160ms" }}>
          <div>
            <p className="text-[12px] font-medium text-[#e2e4dc]">Find a comfortable pace</p>
            <p className="mt-1 text-[11px] text-[#7c827a]">You can change it whenever you like.</p>
          </div>
          <div className="flex w-fit items-center gap-1 rounded-[11px] border border-white/[0.08] bg-[#0a0c0d] p-1">
            {pacingOptions.map((option) => (
              <button
                key={option.wpm}
                onClick={() => onPaceChange(option.wpm)}
                className={`rounded-[8px] px-3.5 py-2 text-[11px] font-medium transition ${pace === option.wpm ? "bg-[#d7f56a] text-[#171a0f] shadow-[0_0_20px_rgba(215,245,106,0.22)]" : "text-[#8f948c] hover:bg-white/[0.04] hover:text-white"}`}
                aria-pressed={pace === option.wpm}
              >
                {option.label} <span className="tabular-nums opacity-70">{option.wpm}</span>
              </button>
            ))}
            <span className="px-1.5 text-[10px] text-[#6d736b]">WPM</span>
          </div>
        </section>

        <div className="mx-auto mt-4 flex max-w-[900px] items-center gap-2 text-[11px] text-[#737971]">
          <Icon name="mic" size={14} className="text-[#9ca08f]" />
          Open in Chrome or Edge and allow microphone access for the best experience.
          <span className="ml-auto hidden text-[#575d56] sm:inline">Speech privacy follows your browser’s settings.</span>
        </div>

        {recent.length > 0 && (
          <section className="fade-up mx-auto mt-14 max-w-[900px]" style={{ animationDelay: "220ms" }}>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.07] pb-3">
              <div>
                <p className="text-[10px] font-medium tracking-[0.15em] text-[#8f9882]">YOUR MOMENTUM</p>
                <h2 className="mt-1 text-[17px] font-medium tracking-[-0.04em]">Recent progress</h2>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#7b8179]">
                <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 tabular-nums text-[#c8cec2]">
                  {recent.length} {recent.length === 1 ? "session" : "sessions"}
                </span>
                <span className="rounded-full border border-[#d7f56a]/15 bg-[#d7f56a]/[0.05] px-2.5 py-1 tabular-nums text-[#d7f56a]">
                  Avg {Math.round(recent.reduce((sum, s) => sum + s.averageWpm, 0) / recent.length)} WPM
                </span>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {recent.map((session) => (
                <div key={session.id} className="rounded-[12px] border border-white/[0.075] bg-white/[0.022] p-3.5 transition hover:border-white/[0.14] hover:bg-white/[0.035]">
                  <p className="truncate text-[11px] font-medium text-[#c8cdc2]">{session.title}</p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] tabular-nums">
                    <span className="font-medium text-[#d7f56a]">{session.averageWpm} <span className="font-normal text-[#858a80]">WPM</span></span>
                    <span className="text-[#7c827a]">{formatDuration(session.elapsedSeconds)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="mx-auto mt-14 flex max-w-[900px] items-center justify-between border-t border-white/[0.06] pt-4 text-[10px] text-[#5c625c]">
          <span>Small steps. Stronger voice.</span>
          <span>SpeakSync · Practice at your pace</span>
        </footer>
      </div>

      {showCustom && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowCustom(false);
        }}>
          <form onSubmit={startCustom} className="pop-in w-full max-w-[500px] rounded-[20px] border border-white/[0.12] bg-[#121516] p-5 shadow-[0_32px_90px_rgba(0,0,0,0.6)] sm:p-7">
            <div className="flex items-start justify-between">
              <div>
                <span className={`flex size-10 items-center justify-center rounded-xl ring-1 ring-inset ring-white/[0.08] ${iconTone.script}`}><Icon name="script" /></span>
                <h2 className="mt-4 text-[21px] font-medium tracking-[-0.045em]">Bring your own words</h2>
                <p className="mt-1 text-[12px] text-[#8b9088]">Paste a speech, a paragraph, or anything you’d like to say out loud.</p>
              </div>
              <button type="button" onClick={() => setShowCustom(false)} className="rounded-full p-2 text-[#878d84] transition hover:bg-white/[0.06] hover:text-white" aria-label="Close dialog">
                <Icon name="close" size={17} />
              </button>
            </div>
            <label htmlFor="custom-script" className="mt-6 block text-[11px] font-medium text-[#c3c7bd]">YOUR PRACTICE SCRIPT</label>
            <textarea
              id="custom-script"
              autoFocus
              value={customText}
              onChange={(event) => setCustomText(event.target.value)}
              placeholder="Start typing or paste your script here…"
              rows={7}
              maxLength={5000}
              className="mt-2 w-full resize-y rounded-xl border border-white/[0.1] bg-[#0a0c0d] p-3.5 text-[13px] leading-6 text-[#eff0eb] outline-none transition placeholder:text-[#555b57] focus:border-[#d7f56a]/55 focus:ring-2 focus:ring-[#d7f56a]/15"
            />
            <div className="mt-2 flex justify-between text-[10px] tabular-nums text-[#6d736c]">
              <span>Up to 5,000 characters</span>
              <span>{customText.length} / 5,000</span>
            </div>
            <button type="submit" disabled={!customText.trim()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-[11px] bg-[#d7f56a] px-4 py-3 text-[12px] font-semibold text-[#171a0f] shadow-[0_0_24px_rgba(215,245,106,0.18)] transition hover:bg-[#e1ff80] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
              Start with this script <Icon name="arrow" size={15} />
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
