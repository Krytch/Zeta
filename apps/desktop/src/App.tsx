import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { CURRICULUM } from "@platform/curriculum";
import { newId } from "@platform/core";
import type { CompilerProfile, Lesson, ProgressEvent, ToolchainInfo } from "@platform/shared-types";
import type { BuiltinProblem } from "@platform/problems";
import { BUILTIN_PROBLEMS } from "@platform/problems";
import { firebaseStatus, drainCloud } from "./adapters/firebase";
import { platform, type StorageInfo, type SyncPayload } from "./adapters/platform";
import { HomeView } from "./views/HomeView";
import { IDEView } from "./views/IDEView";
import { LessonView } from "./views/LessonView";
import { SettingsHubView } from "./views/SettingsHubView";
import { StlView } from "./views/StlView";
import { RoadmapView } from "./views/RoadmapView";
import {
  readInitialUiLanguage,
  t,
  UI_LANGUAGE_STORAGE_KEY,
  type UiLanguage,
  type UiStringKey,
} from "./i18n";
import { AppIcon } from "./components/icons/AppIcon";
import type { AppIconName } from "./components/icons/registry";
import { BrandMark } from "./components/brand/BrandMark";

const WikiView = lazy(() => import("./views/WikiView").then((m) => ({ default: m.WikiView })));
const VisualizerView = lazy(() =>
  import("./views/VisualizerView").then((m) => ({ default: m.VisualizerView })),
);
const ExercisesView = lazy(() =>
  import("./views/ExercisesView").then((m) => ({ default: m.ExercisesView })),
);

type View =
  "home" | "wiki" | "exercises" | "ide" | "visualizer" | "roadmap" | "stl" | "settings" | "lesson";
type LanguageModeUi = "cpp" | "python";

const API_BASE = String(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

const NAV_ITEMS: Array<{
  id: View;
  labelKey: UiStringKey;
  icon: AppIconName;
}> = [
  { id: "home", labelKey: "nav.home", icon: "home" },
  { id: "wiki", labelKey: "nav.wiki", icon: "wiki" },
  { id: "exercises", labelKey: "nav.exercises", icon: "exercises" },
  { id: "ide", labelKey: "nav.ide", icon: "ide" },
  { id: "visualizer", labelKey: "nav.visualizer", icon: "visualizer" },
  { id: "roadmap", labelKey: "nav.roadmap", icon: "mapset" },
  { id: "stl", labelKey: "nav.stl", icon: "stl" },
  { id: "settings", labelKey: "nav.settings", icon: "settings" },
];

const NAV_GROUPS: Array<{ labelKey: UiStringKey | null; ids: View[] }> = [
  { labelKey: "nav.groupPractice", ids: ["home", "exercises", "ide", "visualizer"] },
  { labelKey: "nav.groupDiscover", ids: ["wiki", "roadmap", "stl"] },
  { labelKey: "nav.groupSystem", ids: ["settings"] },
];

export function App() {
  const [view, setView] = useState<View>("home");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem("cpls.sidebarCollapsed");
    return saved === null ? window.matchMedia("(max-width: 760px)").matches : saved === "true";
  });
  const [languageMode, setLanguageMode] = useState<LanguageModeUi>(() =>
    localStorage.getItem("cpls.languageMode") === "python" ? "python" : "cpp",
  );
  const [uiLang, setUiLang] = useState<UiLanguage>(() => readInitialUiLanguage());
  const switchUiLang = (next: UiLanguage) => {
    setUiLang(next);
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, next);
    document.documentElement.lang = next;
  };
  const [lessonId, setLessonId] = useState<string>("cpp-io");
  const [lessonForIde, setLessonForIde] = useState<Lesson | null>(null);
  const switchMode = (mode: LanguageModeUi) => {
    setLanguageMode(mode);
    localStorage.setItem("cpls.languageMode", mode);
    setLessonForIde(null);
    setProblemForIde(null);
  };
  const [problemForIde, setProblemForIde] = useState<BuiltinProblem | null>(null);
  const [toolchains, setToolchains] = useState<ToolchainInfo[]>([]);
  const [profiles, setProfiles] = useState<CompilerProfile[]>([]);
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  const [sync, setSync] = useState<SyncPayload | null>(null);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [solvedProblems, setSolvedProblems] = useState<Set<string>>(new Set());
  const [progressEvents, setProgressEvents] = useState<ProgressEvent[]>([]);
  const [visualizerId, setVisualizerId] = useState<string | undefined>(undefined);
  const [wikiArticleId, setWikiArticleId] = useState<string | undefined>(undefined);
  const [graphFocusId, setGraphFocusId] = useState<string | undefined>(undefined);
  const [roadmapSection, setRoadmapSection] = useState<"graph" | "mapset">("graph");
  const [error, setError] = useState("");

  const showError = useCallback((message: string) => setError(message), []);

  const reloadToolchains = useCallback(async () => {
    try {
      const configured = await platform
        .getSetting("toolchain")
        .then((raw) => {
          if (!raw) return [];
          const parsed = JSON.parse(raw) as { compilerPath?: string; debuggerPath?: string };
          return [parsed.compilerPath, parsed.debuggerPath].filter((value): value is string =>
            Boolean(value),
          );
        })
        .catch(() => []);
      setToolchains(await platform.toolchains(configured));
    } catch (cause) {
      showError(String(cause));
    }
  }, [showError]);

  const reloadProgress = useCallback(async () => {
    try {
      const events = await platform.allProgress();
      setProgressEvents(events);
      setCompleted(
        new Set(
          events
            .filter((event) => event.eventType === "lesson_completed")
            .map((event) => event.entityId),
        ),
      );
      setSolvedProblems(
        new Set(
          events
            .filter((event) => event.eventType === "problem_solved")
            .map((event) => event.entityId),
        ),
      );
    } catch {
      // Browser preview may not have progress storage yet; keep empty sets.
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        setStorage(await platform.storageInfo());
        document.documentElement.dataset.theme =
          (await platform.getSetting("ui.theme")) === "light" ? "light" : "dark";
        setProfiles(await platform.profiles());
        setSync(await platform.syncStatus());
        if (platform.kind === "desktop") {
          await platform.seedCurriculum(CURRICULUM.lessons, CURRICULUM.edges);
        }
        await reloadProgress();
      } catch (cause) {
        showError(String(cause));
      }
      await reloadToolchains();
    })();
  }, [reloadProgress, reloadToolchains, showError]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void (async () => {
        try {
          if ((await platform.getSetting("sync.auto")) !== "true") return;
          if (!firebaseStatus().signedIn || !navigator.onLine) return;
          await drainCloud();
          setSync(await platform.syncStatus());
        } catch {
          // Sync errors are shown in Settings > Đồng bộ.
        }
      })();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const openLesson = (id: string) => {
    setLessonId(id);
    setView("lesson");
  };

  const openIde = (lesson: Lesson | null) => {
    setLessonForIde(lesson);
    setProblemForIde(null);
    setView("ide");
  };

  const openProblem = (problem: BuiltinProblem) => {
    setProblemForIde(problem);
    setLessonForIde(null);
    setView("ide");
  };

  const openVisualizer = (id: string) => {
    setVisualizerId(id);
    setView("visualizer");
  };

  const openWiki = (articleId?: string) => {
    if (articleId) setWikiArticleId(articleId);
    setView("wiki");
  };

  const openGraph = (lessonId?: string) => {
    if (lessonId) setGraphFocusId(lessonId);
    setRoadmapSection("graph");
    setView("roadmap");
  };

  const recordEvent = useCallback(
    async (
      entityId: string,
      titleVi: string,
      eventType: ProgressEvent["eventType"] = "lesson_completed",
    ) => {
      try {
        const event: ProgressEvent = {
          id: newId("evt"),
          entityId,
          eventType,
          payload: { titleVi },
          occurredAt: new Date().toISOString(),
          version: 1,
          syncedAt: null,
        };
        await platform.recordProgress(event);
        setProgressEvents((prev) => [event, ...prev]);
        if (eventType === "lesson_completed") setCompleted((prev) => new Set(prev).add(entityId));
        else if (eventType === "problem_solved")
          setSolvedProblems((prev) => new Set(prev).add(entityId));
      } catch (cause) {
        showError(String(cause));
      }
    },
    [showError],
  );

  const selectedLesson = useMemo(
    () => CURRICULUM.lessons.find((l) => l.id === lessonId) ?? null,
    [lessonId],
  );
  const recentLessons = useMemo(
    () => CURRICULUM.lessons.filter((l) => !completed.has(l.id)).slice(0, 5),
    [completed],
  );
  const activePageLabel =
    view === "lesson"
      ? (selectedLesson?.titleVi ?? t(uiLang, "nav.wiki"))
      : t(uiLang, NAV_ITEMS.find((item) => item.id === view)?.labelKey ?? "nav.home");
  const toggleSidebar = () => {
    setSidebarCollapsed((collapsed) => {
      const next = !collapsed;
      localStorage.setItem("cpls.sidebarCollapsed", String(next));
      return next;
    });
  };

  return (
    <div className={`app${sidebarCollapsed ? " is-collapsed" : ""}`}>
      <aside className="app-sidebar" aria-label="Zeta navigation">
        <div className="app-sidebar-head">
          <button
            type="button"
            className="sidebar-brand"
            onClick={() => setView("home")}
            title={t(uiLang, "nav.home")}
          >
            <span className="brand-mark zeta-mark" aria-hidden="true">
              <BrandMark className="zeta-logo" size={28} />
            </span>
            <span className="sidebar-brand-text">
              <strong className="brand-name">Zeta</strong>
            </span>
          </button>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={toggleSidebar}
            aria-label={t(uiLang, sidebarCollapsed ? "nav.expand" : "nav.collapse")}
            aria-expanded={!sidebarCollapsed}
            title={t(uiLang, sidebarCollapsed ? "nav.expand" : "nav.collapse")}
          >
            <AppIcon
              name={sidebarCollapsed ? "panel-open" : "panel-close"}
              size="md"
              strokeWidth={2.2}
            />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Điều hướng chính">
          {NAV_GROUPS.map((group) => (
            <div className="sidebar-nav-group" key={group.labelKey ?? "main"}>
              {group.labelKey && <p className="sidebar-group-label">{t(uiLang, group.labelKey)}</p>}
              {NAV_ITEMS.filter((item) => group.ids.includes(item.id)).map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`sidebar-nav-item${view === item.id ? " active" : ""}`}
                  onClick={() => {
                    if (item.id !== "ide") setLessonForIde(null);
                    setView(item.id);
                  }}
                  title={t(uiLang, item.labelKey)}
                  aria-current={view === item.id ? "page" : undefined}
                >
                  <AppIcon name={item.icon} size={19} strokeWidth={2.15} />
                  <span className="sidebar-nav-label">{t(uiLang, item.labelKey)}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="app-workspace">
        <header className="topbar">
          <div className="topbar-left">
            <span className="workspace-title">{activePageLabel}</span>
          </div>
          <div className="topbar-right">
            <div className="mode-switch" role="group" aria-label="Chọn ngôn ngữ">
              <button
                className={languageMode === "cpp" ? "active" : ""}
                onClick={() => switchMode("cpp")}
              >
                C++
              </button>
              <button
                className={languageMode === "python" ? "active" : ""}
                onClick={() => switchMode("python")}
              >
                Python
              </button>
            </div>
            <div className="mode-switch" role="group" aria-label={t(uiLang, "lang.ariaLabel")}>
              <button
                className={uiLang === "vi" ? "active" : ""}
                onClick={() => switchUiLang("vi")}
              >
                VI
              </button>
              <button
                className={uiLang === "en" ? "active" : ""}
                onClick={() => switchUiLang("en")}
              >
                EN
              </button>
            </div>
            <span className="topbar-meta">{storage?.mode ?? "..."}</span>
          </div>
        </header>

        <main
          className={`${view === "wiki" ? "main wiki-main" : "main"}${
            ["settings", "exercises", "roadmap"].includes(view) ? " main-with-tab-dock" : ""
          }`}
        >
          {error && (
            <div className="error" style={{ marginBottom: 12 }}>
              {error}{" "}
              <button className="secondary" style={{ marginLeft: 8 }} onClick={() => setError("")}>
                {t(uiLang, "common.close")}
              </button>
            </div>
          )}

          {view === "home" && (
            <HomeView
              storage={storage}
              sync={sync}
              lessonCount={
                CURRICULUM.lessons.filter((l) => (l.language ?? "cpp") === languageMode).length
              }
              completedCount={completed.size}
              recentLessons={recentLessons.filter((l) => (l.language ?? "cpp") === languageMode)}
              progressEvents={progressEvents}
              onOpenLesson={openLesson}
              onNavigate={setView}
              languageMode={languageMode}
              uiLang={uiLang}
            />
          )}

          {view === "wiki" && (
            <Suspense fallback={<div className="card">{t(uiLang, "common.loadingWiki")}</div>}>
              <WikiView
                initialArticleId={wikiArticleId}
                onOpenLesson={openLesson}
                onOpenVisualizer={openVisualizer}
                onOpenIde={openIde}
                languageMode={languageMode}
              />
            </Suspense>
          )}

          {view === "stl" && (
            <StlView
              onOpenLesson={openLesson}
              onOpenIde={openIde}
              languageMode={languageMode}
              uiLang={uiLang}
            />
          )}

          {view === "exercises" && (
            <Suspense fallback={<div className="card">{t(uiLang, "common.loadingExercises")}</div>}>
              <ExercisesView
                onOpenLesson={openLesson}
                onOpenVisualizer={openVisualizer}
                onOpenGraph={openGraph}
                onOpenProblem={openProblem}
                languageMode={languageMode}
                uiLang={uiLang}
                solvedIds={solvedProblems}
                apiBase={API_BASE}
              />
            </Suspense>
          )}

          {view === "ide" && (
            <IDEView
              lesson={lessonForIde}
              problem={problemForIde}
              toolchains={toolchains}
              profiles={profiles}
              languageMode={languageMode}
              uiLang={uiLang}
              onProgress={(entityId, title, eventType) =>
                void recordEvent(
                  entityId,
                  title ??
                    CURRICULUM.lessons.find((l) => l.id === entityId)?.titleVi ??
                    BUILTIN_PROBLEMS.find((p) => p.id === entityId)?.titleVi ??
                    "IDE run",
                  eventType ?? "lesson_completed",
                )
              }
              onError={showError}
            />
          )}

          {view === "visualizer" && (
            <Suspense
              fallback={<div className="card">{t(uiLang, "common.loadingVisualizer")}</div>}
            >
              <VisualizerView
                initialId={visualizerId}
                onBack={() => openWiki()}
                onOpenWiki={openWiki}
                onOpenLesson={openLesson}
                onOpenProblem={(id) => {
                  const problem = BUILTIN_PROBLEMS.find((item) => item.id === id);
                  if (problem) openProblem(problem);
                }}
                uiLang={uiLang}
              />
            </Suspense>
          )}

          {view === "roadmap" && (
            <RoadmapView
              section={roadmapSection}
              onSectionChange={setRoadmapSection}
              focusLessonId={graphFocusId}
              onFocusLesson={setGraphFocusId}
              onOpenLesson={openLesson}
              onOpenIde={(lesson: Lesson | null) => {
                setProblemForIde(null);
                setLessonForIde(lesson);
                if (lesson) setLessonId(lesson.id);
                setView("ide");
              }}
              languageMode={languageMode}
              uiLang={uiLang}
            />
          )}

          {view === "settings" && (
            <SettingsHubView
              toolchains={toolchains}
              profiles={profiles}
              onReloadToolchains={() => void reloadToolchains()}
              onError={showError}
              uiLang={uiLang}
            />
          )}

          {view === "lesson" && selectedLesson && (
            <LessonView
              lesson={selectedLesson}
              onBack={() => setView("wiki")}
              onOpenIde={openIde}
              onComplete={(lesson) => void recordEvent(lesson.id, lesson.titleVi)}
              uiLang={uiLang}
            />
          )}
        </main>
      </div>
    </div>
  );
}
