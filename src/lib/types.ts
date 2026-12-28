export type Player = 1 | 2;

export type ContestItem = {
  id: string;
  player: Player;
  repo: string;
  issue: number;
  url: string;
  title: string;
  language: string;
  difficulty: string;
  estimate: string;
  platform: string;
  whyHard: string;
  howToTest: string;
  evidence: string;
  rules: string;
};

export type Status = "todo" | "working" | "pr" | "merged";

export type Progress = {
  status: Status;
  prUrl?: string;
  screenshots: string[];
  updatedAt?: string;
  /** When the item first reached "pr", used to break ties. */
  prAt?: string;
};

export const POINTS: Record<Status, number> = { todo: 0, working: 0, pr: 2, merged: 3 };
