import { IconLayoutSidebar } from "@tabler/icons-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { HeaderbarButton } from "@/components/headerbar-button";
import { TextTooltip } from "@/components/ui/tooltip";
import { useLocalStore } from "@/context/local-state";
import { EXTERNAL_FILE_ROUTE } from "@/features/external-file/store";
import { ExternalFileToolbar } from "@/features/external-file/toolbar";
import { useNoteFromURL } from "@/features/note/hooks/use-note-from-url";
import { cn } from "@/lib/utils";
import { useLayoutStore } from "./layout-store";
import { HistoryNavigation } from "./navigation";
import NoteDropdown from "./note-dropdown";
import PageTitle from "./page-title";
import Toolbar from "./toolbar";
import TrafficLightsPlaceholder from "./traffic-lights-placeholder";
import { useBarMode, useMinimumWindowWidth } from "./use-narrow-window";

export function Titlebar() {
  const isSidebarCollapsed = useLocalStore((s) => s.isSidebarCollapsed);
  const sidebarWidth = useLocalStore((s) => s.sidebarWidth);
  const wco = useLayoutStore((s) => s.wco);
  const { t } = useTranslation();
  const expandCallback = () => {
    useLocalStore.setState({ isSidebarCollapsed: false });
  };
  const noteId = useNoteFromURL();
  const { pathname } = useLocation();
  // custom: narrow window handling
  const barRef = useRef<HTMLDivElement>(null);
  const barMode = useBarMode(barRef);
  const tiny = barMode === "tiny";
  // the screen of a .md file keeps the sidebar button next to its two buttons
  useMinimumWindowWidth(pathname === EXTERNAL_FILE_ROUTE ? 12 : 0);
  const overlayStyle = wco.visible
    ? {
        width: isSidebarCollapsed ? wco.right : wco.right - (sidebarWidth + 1),
        paddingLeft: isSidebarCollapsed ? wco.insetLeft + 8 : undefined,
      }
    : undefined;
  return (
    <div
      ref={barRef}
      style={overlayStyle}
      className={cn(
        "titlebar h-12 bg-background shrink-0 flex [&>div]:shrink-0 p-2 justify-start gap-2 items-center",
        isSidebarCollapsed && "bg-view-1",
        isSidebarCollapsed &&
          noteId &&
          "bg-(--dw-editor-background) text-(--dw-editor-foreground)",
      )}
    >
      <TrafficLightsPlaceholder />
      <TextTooltip text={t("sidebar.button.showSidebar")}>
        <HeaderbarButton
          data-testid="button-expand-sidebar"
          // in the tiny bar the sidebar button lives in the menu (when a note is open)
          className={cn(
            (!isSidebarCollapsed || (tiny && !!noteId)) && "hidden",
          )}
          onClick={expandCallback}
          aria-label={t("sidebar.button.showSidebar")}
        >
          <IconLayoutSidebar size={18} />
        </HeaderbarButton>
      </TextTooltip>
      {!tiny && <HistoryNavigation />}
      {!tiny && (noteId ? <NoteDropdown id={noteId} /> : <PageTitle />)}
      <div className="grow"></div>
      {noteId && <Toolbar noteId={noteId} mode={barMode} />}
      {/* custom: read/write switch and Save As for a .md file */}
      {pathname === EXTERNAL_FILE_ROUTE && <ExternalFileToolbar />}
    </div>
  );
}
