// Real, deterministic logic (not mock) — the same shape a backend would
// eventually compute from a points total, so wiring a real endpoint later
// only means replacing where `points` comes from, not this math.
export const LEVELS = [
  { level: 1, title: "Getting started", minPoints: 0 },
  { level: 2, title: "Building momentum", minPoints: 300 },
  { level: 3, title: "Steady learner", minPoints: 700 },
  { level: 4, title: "Consistent learner", minPoints: 1000 },
  { level: 5, title: "Team champion", minPoints: 1500 },
  { level: 6, title: "Guru", minPoints: 2500 },
] as const;

export type LevelProgress = {
  level: number;
  levelTitle: string;
  points: number;
  currentLevelMinPoints: number;
  nextLevelMinPoints: number | null;
  pointsToNextLevel: number;
  progressPct: number;
};

export function getLevelProgress(points: number): LevelProgress {
  let current: (typeof LEVELS)[number] = LEVELS[0];
  for (const tier of LEVELS) {
    if (points >= tier.minPoints) current = tier;
  }
  const next = LEVELS.find((tier) => tier.minPoints > current.minPoints && points < tier.minPoints);
  const nextLevelMinPoints = next?.minPoints ?? null;
  const pointsToNextLevel = nextLevelMinPoints === null ? 0 : nextLevelMinPoints - points;
  const progressPct =
    nextLevelMinPoints === null
      ? 100
      : Math.round(((points - current.minPoints) / (nextLevelMinPoints - current.minPoints)) * 100);

  return {
    level: current.level,
    levelTitle: current.title,
    points,
    currentLevelMinPoints: current.minPoints,
    nextLevelMinPoints,
    pointsToNextLevel,
    progressPct,
  };
}
