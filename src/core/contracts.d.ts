export type WorldId = "entrepreneur" | "technology" | "finance" | "creator" | "career" | "engineering";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export type Skill = "Entrepreneurship" | "Financial literacy" | "Digital literacy" |
  "Communication" | "Problem-solving" | "Creativity" | "Productivity";
export type AppId = "mail" | "spreadsheet" | "calculator" | "notes" | "files" |
  "calendar" | "tasks" | "browser" | "business" | "design";

export interface Objective { label: string; pass: boolean }
export interface Message { id: string; from: string; subject: string; body: string }
export interface Choice { value: string; label: string }

export type Field =
  | { id: string; label: string; kind: "number"; limit: number; min?: number }
  | { id: string; label: string; kind: "select"; options: Choice[] };

export type Forecast = { error: string } | {
  [key: string]: number | null | undefined | { name: string; spend: number; visits: number; customers: number }[];
};

export interface FileEntry {
  id: string;
  name: string;
  type: "file" | "folder";
  parent: string;
  content: string;
}

export interface AppWindow {
  app: AppId;
  state: "minimized" | "maximized" | "normal";
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}

export interface DesignItem {
  id: string;
  type: "text" | "circle" | "rectangle";
  text: string;
  color: string;
  x: number;
  y: number;
  size: number;
}

export interface MissionRun {
  fields: Record<string, string>;
  cells: Record<string, string>;
  locked: string[];
  tried: boolean;
  read: string[];
  selectedMail: string;
  files: FileEntry[];
  folder: string;
  notes: { id: string; title: string; body: string }[];
  events: { id: string; title: string; date: string }[];
  design: DesignItem[];
  tasks: { id: string; title: string; done: boolean }[];
  shortcuts: AppId[];
  windows: AppWindow[];
  calculator: string;
  calculatorResult: string;
  browserPage: string;
  sheetFilter: string;
  sheetSort: string;
  sheetDescending: boolean;
}

export interface Mission {
  id: string;
  title: string;
  world: WorldId;
  level: Difficulty;
  minutes: number;
  xp: number;
  skills: Skill[];
  apps: AppId[];
  story: string;
  hint: string;
  feedback: string;
  initial?: Partial<MissionRun>;
  fields?: Field[];
  mail?: Message[];
  preview?: (run: MissionRun) => Forecast;
  check: (run: MissionRun) => Objective[];
}
