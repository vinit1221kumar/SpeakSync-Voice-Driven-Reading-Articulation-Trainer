"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SessionStats } from "@/src/data/topics";

type RecognitionResult = {
  isFinal: boolean;
  0: { transcript: string };
};

type RecognitionEvent = {
  results: ArrayLike<RecognitionResult>;
};

type RecognitionErrorEvent = { error: string };

type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

type TrackerStatus = "idle" | "listening" | "paused" | "unsupported" | "error" | "complete";
export type TrackerCompletion = Omit<SessionStats, "id" | "title" | "completedAt">;

function wordsFrom(text: string) {
  return text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? [];
}

function normalize(word: string) {
  return word.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function editDistance(left: string, right: string) {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const previous = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (left[i - 1] === right[j - 1] ? 0 : 1));
      diagonal = previous;
    }
  }
  return row[right.length];
}

function similarity(left: string, right: string) {
  if (left === right) return 1;
  if (left.length < 3 || right.length < 3) return 0;
  return 1 - editDistance(left, right) / Math.max(left.length, right.length);
}

function countFillers(tokens: string[], previousWord = "") {
  let count = 0;
  for (const rawWord of tokens) {
    const word = normalize(rawWord);
    if (previousWord === "you" && word === "know") {
      count += 1;
    } else if (["um", "uh", "erm", "ah", "like"].includes(word)) {
      count += 1;
    }
    previousWord = word;
  }
  return count;
}

function matchWords(target: string[], spokenWords: string[], startCursor: number) {
  let cursor = startCursor;
  const wrongIndices: number[] = [];
  const matchedIndices: number[] = [];
  const fillers = new Set(["um", "uh", "erm", "ah", "like"]);
  for (let transcriptIndex = 0; transcriptIndex < spokenWords.length; transcriptIndex += 1) {
    const spoken = normalize(spokenWords[transcriptIndex]);
    if (!spoken || fillers.has(spoken)) continue;
    if (spoken === "you" && normalize(spokenWords[transcriptIndex + 1] ?? "") === "know") {
      transcriptIndex += 1;
      continue;
    }
    let bestIndex = -1;
    let bestScore = 0;
    for (let offset = 0; offset < 3 && cursor + offset < target.length; offset += 1) {
      const score = similarity(spoken, normalize(target[cursor + offset]));
      if (score > bestScore) {
        bestScore = score;
        bestIndex = cursor + offset;
      }
    }
    if (bestIndex >= 0 && bestScore >= 0.68) {
      for (let skippedIndex = cursor; skippedIndex < bestIndex; skippedIndex += 1) {
        wrongIndices.push(skippedIndex);
      }
      matchedIndices.push(bestIndex);
      cursor = bestIndex + 1;
    } else if (cursor < target.length) {
      wrongIndices.push(cursor);
    }
  }
  return { cursor, wrongIndices, matchedIndices };
}

function sameNumbers(left: Set<number>, right: Set<number>) {
  if (left.size !== right.size) return false;
  for (const value of left) {
    if (!right.has(value)) return false;
  }
  return true;
}

export function useSpeechTracker(
  targetText: string,
  targetWpm: number,
  onComplete: (result: TrackerCompletion) => void,
) {
  const targetWords = useMemo(() => wordsFrom(targetText), [targetText]);
  const [cursor, setCursor] = useState(0);
  const [confirmedCursor, setConfirmedCursor] = useState(0);
  const [matchedWordCount, setMatchedWordCount] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [fillerCount, setFillerCount] = useState(0);
  const [wrongWordIndices, setWrongWordIndices] = useState<Set<number>>(() => new Set());
  const [interimWrongWordIndices, setInterimWrongWordIndices] = useState<Set<number>>(() => new Set());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [status, setStatus] = useState<TrackerStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [supported, setSupported] = useState<boolean | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const runningRef = useRef(false);
  const startedAtRef = useRef(0);
  const elapsedBeforeRef = useRef(0);
  const matchedCursorRef = useRef(0);
  const matchedWordCountRef = useRef(0);
  const lastFinalResultIndexRef = useRef(0);
  const finalTranscriptRef = useRef("");
  const finalFillerCountRef = useRef(0);
  const previousFinalWordRef = useRef("");
  const wrongWordIndicesRef = useRef(new Set<number>());
  const noSpeechCountRef = useRef(0);
  const completionHandledRef = useRef(false);
  const generationRef = useRef(0);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const elapsedNow = useCallback(() => {
    if (!runningRef.current) return elapsedBeforeRef.current;
    return elapsedBeforeRef.current + Math.floor((Date.now() - startedAtRef.current) / 1000);
  }, []);

  const stopRecognition = useCallback((abort = false) => {
    if (reconnectRef.current) clearTimeout(reconnectRef.current);
    reconnectRef.current = null;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      if (abort) recognition.abort();
      else recognition.stop();
    }
  }, []);

  const start = useCallback(() => {
    const speechWindow = window as RecognitionWindow;
    const RecognitionConstructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!RecognitionConstructor) {
      setSupported(false);
      setStatus("unsupported");
      return;
    }
    if (runningRef.current) return;
    runningRef.current = true;
    startedAtRef.current = Date.now();
    noSpeechCountRef.current = 0;
    setErrorMessage("");
    setStatus("listening");

    const generation = ++generationRef.current;
    const recognition = new RecognitionConstructor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    lastFinalResultIndexRef.current = 0;
    recognition.onstart = () => setStatus("listening");
    recognition.onresult = (event) => {
      if (event.results.length < lastFinalResultIndexRef.current) {
        lastFinalResultIndexRef.current = 0;
      }
      const newFinalWords: string[] = [];
      const interimParts: string[] = [];
      for (let index = lastFinalResultIndexRef.current; index < event.results.length; index += 1) {
        const result = event.results[index];
        const resultText = result[0].transcript;
        if (result.isFinal) {
          const words = wordsFrom(resultText);
          newFinalWords.push(...words);
          finalTranscriptRef.current = `${finalTranscriptRef.current} ${resultText}`.trim().slice(-240);
          lastFinalResultIndexRef.current = index + 1;
        } else if (resultText) {
          interimParts.push(resultText);
        }
      }

      const finalMatch = matchWords(targetWords, newFinalWords, matchedCursorRef.current);
      matchedCursorRef.current = finalMatch.cursor;
      matchedWordCountRef.current += finalMatch.matchedIndices.length;
      setMatchedWordCount(matchedWordCountRef.current);
      setConfirmedCursor(finalMatch.cursor);
      for (const index of finalMatch.wrongIndices) wrongWordIndicesRef.current.add(index);
      for (const index of finalMatch.matchedIndices) wrongWordIndicesRef.current.delete(index);
      setWrongWordIndices((current) =>
        sameNumbers(current, wrongWordIndicesRef.current)
          ? current
          : new Set(wrongWordIndicesRef.current),
      );

      const interimWords = wordsFrom(interimParts.join(" "));
      if (newFinalWords.length || interimWords.length) noSpeechCountRef.current = 0;
      const interimMatch = matchWords(targetWords, interimWords, matchedCursorRef.current);
      setInterimWrongWordIndices((current) => {
        const next = new Set(interimMatch.wrongIndices);
        return sameNumbers(current, next) ? current : next;
      });
      setCursor(Math.max(finalMatch.cursor, interimMatch.cursor));

      const finalFillers = countFillers(newFinalWords, previousFinalWordRef.current);
      if (newFinalWords.length) {
        previousFinalWordRef.current = normalize(newFinalWords[newFinalWords.length - 1]);
        finalFillerCountRef.current += finalFillers;
      }
      setFillerCount(finalFillerCountRef.current + countFillers(interimWords, previousFinalWordRef.current));
      const nextTranscript = `${finalTranscriptRef.current} ${interimParts.join(" ")}`.trim().slice(-240);
      setTranscript((current) => current === nextTranscript ? current : nextTranscript);
    };
    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      if (event.error === "no-speech") {
        noSpeechCountRef.current += 1;
        if (noSpeechCountRef.current < 2) return;
        runningRef.current = false;
        elapsedBeforeRef.current = elapsedNow();
        setElapsedSeconds(elapsedBeforeRef.current);
        setErrorMessage("No speech was detected. Check that the right microphone is selected, then try again.");
        setStatus("error");
        return;
      }
      noSpeechCountRef.current = 0;
      const messages: Record<string, string> = {
        "not-allowed": "Microphone access was blocked. Allow microphone access in your browser, then try again.",
        "service-not-allowed": "Speech recognition is blocked by this browser. Try the latest Chrome or Edge.",
        "audio-capture": "No microphone was found. Connect a microphone and try again.",
        network: "The browser’s speech recognition service is unavailable. Check your connection and try again.",
        "language-not-supported": "Speech recognition does not support the selected language in this browser.",
      };
      runningRef.current = false;
      elapsedBeforeRef.current = elapsedNow();
      setElapsedSeconds(elapsedBeforeRef.current);
      setErrorMessage(messages[event.error] ?? `Speech recognition stopped (${event.error}). Try again or use Chrome or Edge.`);
      setStatus("error");
    };
    recognition.onend = () => {
      if (generation !== generationRef.current || !runningRef.current) return;
      reconnectRef.current = setTimeout(() => {
        if (generation !== generationRef.current || !runningRef.current) return;
        try {
          lastFinalResultIndexRef.current = 0;
          recognition.start();
        } catch {
          if (runningRef.current) {
            elapsedBeforeRef.current = elapsedNow();
            setElapsedSeconds(elapsedBeforeRef.current);
            runningRef.current = false;
            setErrorMessage("Speech recognition disconnected and could not reconnect. Press Start speaking to retry.");
            setStatus("error");
          }
        }
      }, 240);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (error) {
      runningRef.current = false;
      setErrorMessage(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Microphone access was blocked. Allow microphone access in your browser, then try again."
          : "Speech recognition could not start. Check your microphone and browser permissions, then try again.",
      );
      setStatus("error");
    }
  }, [elapsedNow, targetWords]);

  const pause = useCallback(() => {
    if (!runningRef.current) return;
    elapsedBeforeRef.current = elapsedNow();
    setElapsedSeconds(elapsedBeforeRef.current);
    runningRef.current = false;
    generationRef.current += 1;
    stopRecognition();
    setStatus("paused");
  }, [elapsedNow, stopRecognition]);

  const restart = useCallback(() => {
    const wasRunning = runningRef.current;
    runningRef.current = false;
    generationRef.current += 1;
    stopRecognition(true);
    elapsedBeforeRef.current = 0;
    matchedCursorRef.current = 0;
    matchedWordCountRef.current = 0;
    lastFinalResultIndexRef.current = 0;
    finalTranscriptRef.current = "";
    finalFillerCountRef.current = 0;
    previousFinalWordRef.current = "";
    wrongWordIndicesRef.current.clear();
    completionHandledRef.current = false;
    startedAtRef.current = 0;
    setElapsedSeconds(0);
    setCursor(0);
    setConfirmedCursor(0);
    setMatchedWordCount(0);
    setTranscript("");
    setFillerCount(0);
    setWrongWordIndices(new Set());
    setInterimWrongWordIndices(new Set());
    setErrorMessage("");
    setStatus("idle");
    if (wasRunning) window.setTimeout(start, 0);
  }, [start, stopRecognition]);

  useEffect(() => {
    if (status !== "listening") return;
    const interval = window.setInterval(() => setElapsedSeconds(elapsedNow()), 500);
    return () => window.clearInterval(interval);
  }, [elapsedNow, status]);

  useEffect(() => {
    if (confirmedCursor < targetWords.length || targetWords.length === 0 || completionHandledRef.current) return;
    completionHandledRef.current = true;
    elapsedBeforeRef.current = elapsedNow();
    setElapsedSeconds(elapsedBeforeRef.current);
    runningRef.current = false;
    generationRef.current += 1;
    stopRecognition();
    setStatus("complete");
    onComplete({
      elapsedSeconds: elapsedBeforeRef.current,
      averageWpm: elapsedBeforeRef.current
        ? Math.round((matchedWordCount / elapsedBeforeRef.current) * 60)
        : 0,
      targetWpm,
      fillerCount,
      trackedWords: matchedWordCount,
      totalWords: targetWords.length,
    });
  }, [confirmedCursor, elapsedNow, fillerCount, matchedWordCount, onComplete, status, stopRecognition, targetWpm, targetWords.length]);

  useEffect(
    () => () => {
      runningRef.current = false;
      generationRef.current += 1;
      stopRecognition(true);
    },
    [stopRecognition],
  );

  const estimatedWpm = elapsedSeconds > 0
    ? Math.round((matchedWordCount / elapsedSeconds) * 60)
    : 0;

  return {
    targetWords,
    cursor,
    wrongWordIndices,
    interimWrongWordIndices,
    transcript,
    fillerCount,
    elapsedSeconds,
    estimatedWpm,
    status,
    errorMessage,
    supported,
    start,
    pause,
    restart,
  };
}
