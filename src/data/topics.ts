export type Topic = {
  id: string;
  title: string;
  description: string;
  duration: string;
  label: string;
  icon: "briefcase" | "spark" | "chat" | "sound" | "script";
  text: string;
};

export const topics: Topic[] = [
  {
    id: "interview",
    title: "Job interview",
    description: "Make your first impression count.",
    duration: "2 min",
    label: "CAREER",
    icon: "briefcase",
    text: "I’m excited about this opportunity because it brings together the kind of thoughtful problem solving and collaborative work I enjoy most. In my previous role, I learned to turn complex challenges into clear next steps, while keeping the people affected by each decision at the center. I’m proud of the progress we made as a team, and I’m looking forward to bringing that same curiosity, care, and steady energy to what comes next.",
  },
  {
    id: "pitch",
    title: "Technical pitch",
    description: "Make a complex idea feel simple.",
    duration: "90 sec",
    label: "PRESENTING",
    icon: "spark",
    text: "The best tools don’t ask people to change how they think. They make the work they already do feel a little easier. Our approach brings the important information into one clear view, so teams can spend less time searching and more time making good decisions. It’s a practical improvement, designed around real workflows, and built to grow alongside the people who use it.",
  },
  {
    id: "conversation",
    title: "Casual conversation",
    description: "Find an easy, natural rhythm.",
    duration: "1 min",
    label: "EVERYDAY",
    icon: "chat",
    text: "I’ve been trying to make more room for the little things that make a day feel good. A walk without checking my phone, a proper catch-up with a friend, or finding a new place for coffee. It sounds simple, but those small moments help me slow down and notice what’s around me. I’m curious, what’s something you’ve been enjoying lately?",
  },
  {
    id: "articulation",
    title: "Articulation",
    description: "Warm up with a playful challenge.",
    duration: "45 sec",
    label: "WARM UP",
    icon: "sound",
    text: "Betty Botter bought a bit of butter, but she said the butter’s bitter. If I put it in my batter, it will make my batter bitter. So she bought a bit of better butter, better than the bitter butter, and she put it in her batter. Then her batter was not bitter. So it was better Betty Botter bought a bit of better butter.",
  },
];

export const pacingOptions = [
  { label: "Slow", wpm: 110 },
  { label: "Natural", wpm: 140 },
  { label: "Fast", wpm: 170 },
] as const;

export type SessionStats = {
  id: string;
  title: string;
  elapsedSeconds: number;
  averageWpm: number;
  targetWpm: number;
  fillerCount: number;
  trackedWords: number;
  totalWords: number;
  completedAt: string;
};
