import { useState } from "react";
import type { CompilerProfile, ToolchainInfo } from "@platform/shared-types";
import { SettingsView } from "./SettingsView";
import { ToolchainView } from "./ToolchainView";
import { SyncView } from "./SyncView";
import { NotesView } from "./NotesView";
import { AdminView } from "./AdminView";
import { t, type UiLanguage } from "../i18n";

interface Props {
  toolchains: ToolchainInfo[];
  profiles: CompilerProfile[];
  onReloadToolchains: () => void;
  onError: (message: string) => void;
  uiLang?: UiLanguage;
}

type Tab = "general" | "toolchain" | "sync" | "data" | "admin";

export function SettingsHubView({
  toolchains,
  profiles,
  onReloadToolchains,
  onError,
  uiLang = "vi",
}: Props) {
  const [tab, setTab] = useState<Tab>("general");
  return (
    <>
      <div className="page-head">
        <h2>{t(uiLang, "settings.title")}</h2>
      </div>
      <div className="toolbar compact-sticky-bar" style={{ marginBottom: 12 }}>
        <button
          className={tab === "general" ? "primary" : "secondary"}
          onClick={() => setTab("general")}
        >
          {t(uiLang, "settings.tabGeneral")}
        </button>
        <button
          className={tab === "toolchain" ? "primary" : "secondary"}
          onClick={() => setTab("toolchain")}
        >
          {t(uiLang, "settings.tabToolchain")}
        </button>
        <button className={tab === "sync" ? "primary" : "secondary"} onClick={() => setTab("sync")}>
          {t(uiLang, "settings.tabSync")}
        </button>
        <button className={tab === "data" ? "primary" : "secondary"} onClick={() => setTab("data")}>
          {t(uiLang, "settings.tabData")}
        </button>
        <button
          className={tab === "admin" ? "primary" : "secondary"}
          onClick={() => setTab("admin")}
        >
          {t(uiLang, "settings.tabAdmin")}
        </button>
      </div>
      {tab === "general" && (
        <SettingsView
          onError={onError}
          onReloadToolchains={onReloadToolchains}
          onNavigateSync={() => setTab("sync")}
          uiLang={uiLang}
        />
      )}
      {tab === "toolchain" && (
        <ToolchainView
          toolchains={toolchains}
          profiles={profiles}
          onReload={onReloadToolchains}
          onError={onError}
          uiLang={uiLang}
        />
      )}
      {tab === "sync" && <SyncView onError={onError} uiLang={uiLang} />}
      {tab === "data" && <NotesView onError={onError} uiLang={uiLang} />}
      {tab === "admin" && <AdminView toolchains={toolchains} uiLang={uiLang} onError={onError} />}
    </>
  );
}
