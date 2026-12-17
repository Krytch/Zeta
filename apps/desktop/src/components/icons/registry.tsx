import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BookMarked,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Brain,
  Braces,
  ChartNetwork,
  Code2,
  Compass,
  Database,
  Eye,
  FileCode2,
  FlaskConical,
  Gauge,
  GraduationCap,
  House,
  Info,
  Languages,
  Layers,
  LibraryBig,
  Map as MapIcon,
  Network,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Route,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Swords,
  TerminalSquare,
  Trophy,
  User,
  Workflow,
} from "lucide-react";

export type AppIconName =
  | "home"
  | "wiki"
  | "exercises"
  | "ide"
  | "visualizer"
  | "graph"
  | "mapset"
  | "stl"
  | "settings"
  | "admin"
  | "lesson"
  | "python"
  | "cpp"
  | "search"
  | "progress"
  | "judge"
  | "notes"
  | "profile"
  | "contest"
  | "brand"
  | "bookmark"
  | "bookmark-filled"
  | "info"
  | "panel-close"
  | "panel-open";

export const APP_ICONS: Record<AppIconName, LucideIcon> = {
  home: House,
  wiki: BookOpen,
  exercises: Swords,
  ide: Code2,
  visualizer: Activity,
  graph: ChartNetwork,
  mapset: Route,
  stl: LibraryBig,
  settings: Settings2,
  admin: Shield,
  lesson: GraduationCap,
  python: Braces,
  cpp: TerminalSquare,
  search: Search,
  progress: Gauge,
  judge: FlaskConical,
  notes: NotebookPen,
  profile: User,
  contest: Trophy,
  brand: Sparkles,
  bookmark: Bookmark,
  "bookmark-filled": BookmarkCheck,
  info: Info,
  "panel-close": PanelLeftClose,
  "panel-open": PanelLeftOpen,
};

export const APP_ICON_SIZES = {
  xs: 14,
  sm: 16,
  md: 18,
  lg: 20,
  xl: 24,
} as const;

export type AppIconSize = keyof typeof APP_ICON_SIZES;

export const NAV_ICON_HINTS = {
  graph: Network,
  mapset: MapIcon,
  stl: Layers,
  visualizer: Eye,
  knowledge: BookMarked,
  path: Workflow,
  db: Database,
  code: FileCode2,
  play: Play,
  language: Languages,
  explore: Compass,
  brain: Brain,
} as const;
