import { useState } from "react";
import type { CompilerProfile, ToolchainInfo } from "@platform/shared-types";
import { SettingsView } from "./SettingsView";
import { ToolchainView } from "./ToolchainView";
import { SyncView } from "./SyncView";
import { NotesView } from "./NotesView";
import { AdminView } from "./AdminView";
import { t, type UiLanguage } from "../i18n";
import { useAdminAccess } from "../hooks/useAdminAccess";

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
  const adminAccess = useAdminAccess();
  const isAdmin = adminAccess.status === "admin";
  return (
    <>
      <div className="toolbar compact-tab-bar settings-tabs page-tab-dock" role="tablist">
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
        {isAdmin && (
          <button
            className={tab === "admin" ? "primary" : "secondary"}
            onClick={() => setTab("admin")}
          >
            {t(uiLang, "settings.tabAdmin")}
          </button>
        )}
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
      {adminAccess.status === "error" && (
        <p className="notice" role="status">
          {adminAccess.message}
        </p>
      )}
      {tab === "admin" && isAdmin && (
        <AdminView toolchains={toolchains} uiLang={uiLang} onError={onError} />
      )}
    </>
  );
}
