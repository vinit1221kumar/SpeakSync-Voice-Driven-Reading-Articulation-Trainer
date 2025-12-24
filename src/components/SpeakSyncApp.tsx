"use client";

import { useCallback, useState } from "react";
import type { SessionStats, Topic } from "@/src/data/topics";
import TopicSelector from "@/src/components/TopicSelector";
import PracticeStage from "@/src/components/PracticeStage";
import Scorecard from "@/src/components/Scorecard";
import type { TrackerCompletion } from "@/src/hooks/useSpeechTracker";

type Screen = "topics" | "practice" | "score";

export default function SpeakSyncApp() {
  const [screen, setScreen] = useState<Screen>("topics");
  const [topic, setTopic] = useState<Topic | null>(null);
  const [script, setScript] = useState("");
  const [pace, setPace] = useState(140);
  const [session, setSession] = useState<SessionStats | null>(null);
  const [practiceKey, setPracticeKey] = useState(0);

  const chooseTopic = useCallback((nextTopic: Topic, customText?: string) => {
    setTopic(nextTopic);
    setScript(customText ?? nextTopic.text);
    setSession(null);
    setScreen("practice");
  }, []);

  const finishSession = useCallback((result: TrackerCompletion) => {
    if (!topic) return;
    const completed: SessionStats = {
      ...result,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: topic.title,
      completedAt: new Date().toISOString(),
    };
    setSession(completed);
    setScreen("score");
    try {
      const saved = window.localStorage.getItem("speaksync.sessions");
      const existing: SessionStats[] = saved ? JSON.parse(saved) as SessionStats[] : [];
      window.localStorage.setItem("speaksync.sessions", JSON.stringify([completed, ...existing].slice(0, 4)));
    } catch (error) {
      console.error("Could not save SpeakSync progress to local storage.", error);
    }
  }, [topic]);

  function practiceAgain() {
    setSession(null);
    setPracticeKey((key) => key + 1);
    setScreen("practice");
  }

  if (screen === "practice" && topic) {
    return (
      <PracticeStage
        key={practiceKey}
        topic={topic}
        text={script}
        pace={pace}
        onComplete={finishSession}
        onBack={() => setScreen("topics")}
      />
    );
  }

  if (screen === "score" && session) {
    return (
      <Scorecard
        stats={session}
        onPracticeAgain={practiceAgain}
        onChooseTopic={() => setScreen("topics")}
      />
    );
  }

  return (
    <TopicSelector
      pace={pace}
      onPaceChange={setPace}
      onSelect={chooseTopic}
    />
  );
}
