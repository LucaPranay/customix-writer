import type { Workspace } from "@darkwrite/common";
import { IconEdit } from "@tabler/icons-react";
import { Archive, FolderDown, Languages } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
  Input,
  Label,
  Switch,
} from "@/components/ui";
import WorkspaceIcon from "@/components/workspace-icon";
import useBackup from "@/features/backup/hooks/use-backup";
import { useWorkspaceExport } from "@/features/workspaces/hooks/use-workspace-export";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { useCurrentWorkspace } from "../workspaces/hooks/use-workspace";
import { updateWorkspace } from "../workspaces/store/workspace.thunk";
import { selectWorkspaceCount } from "../workspaces/store/workspace-selectors";
import { LanguageChooser } from "./components/language-chooser";
import { DeleteWorkspaceDialog } from "./delete-workspace-dialog";
import EditWorkspaceDialog from "./edit-workspace-dialog";
import { useSettings } from "./hooks/use-settings";
import { RestoreDataDialog } from "./restore-dialog";
import SettingsCard from "./settings-card";
import { useSettingsActions } from "./store/settings-actions";

// custom: dictionaries offered for spell checking (Chromium dictionary codes).
// Codes the system has no dictionary for are skipped by the desktop side.
const SPELLCHECK_LANGUAGES_ENGLISH_FIRST = ["en-US", "en-GB"];
const SPELLCHECK_LANGUAGES_OTHER = [
  "ro",
  "de",
  "fr",
  "es",
  "it",
  "pt-PT",
  "pt-BR",
  "nl",
  "pl",
  "hu",
  "bg",
  "cs",
  "sk",
  "sl",
  "hr",
  "sr",
  "sv",
  "da",
  "nb",
  "fi",
  "et",
  "lv",
  "lt",
  "el",
  "tr",
  "ru",
  "uk",
  "ca",
  "he",
  "hi",
  "id",
  "ko",
  "vi",
];

const languageName = (code: string) => {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
};

// English first, then all other languages in alphabetical order of their name
const SPELLCHECK_LANGUAGES = [
  ...SPELLCHECK_LANGUAGES_ENGLISH_FIRST,
  ...[...SPELLCHECK_LANGUAGES_OTHER].sort((a, b) =>
    languageName(a).localeCompare(languageName(b), "en"),
  ),
];

function SpellcheckLanguagesRow() {
  const settings = useSettings();
  const { updateSettings } = useSettingsActions();
  const selected = settings.editor.spellcheckLanguages ?? ["en-US"];
  const toggle = (code: string, on: boolean) => {
    const next = on ? [...selected, code] : selected.filter((c) => c !== code);
    // at least one language stays selected
    if (next.length === 0) return;
    updateSettings({ editor: { spellcheckLanguages: next } });
  };
  return (
    <div className="flex justify-between items-center gap-4">
      <div className="flex flex-col gap-1">
        <Label>Spell check languages</Label>
        <p className="text-sm text-foreground/70">
          A word is underlined only if it is wrong in every chosen language. A
          language downloads its dictionary the first time it is used (internet
          needed).
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" className="max-w-56 truncate">
            {selected.map(languageName).join(", ")}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-80 overflow-y-auto">
          {SPELLCHECK_LANGUAGES.map((code) => (
            <DropdownMenuSwitchItem
              key={code}
              checked={selected.includes(code)}
              onCheckedChange={(on) => toggle(code, on)}
            >
              {languageName(code)}
            </DropdownMenuSwitchItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function WorkspaceSettings() {
  const currentWorkspace = useCurrentWorkspace();
  const workspaceCount = useAppSelector((state) => selectWorkspaceCount(state));
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const save = (w: Workspace) => {
    dispatch(updateWorkspace(w.id, w)).map(() => setEditDialogOpen(false));
  };
  const settings = useSettings();
  const exporter = useWorkspaceExport();
  const backup = useBackup();
  const { updateSettings } = useSettingsActions();
  const handleUpdateCheck = (val: boolean) => {
    updateSettings({ client: { autoUpdateCheck: val } });
  };

  const setIndentSize = (val: number) => {
    updateSettings({ editor: { codeIndentSize: val } });
  };

  // custom: page margin and paragraph spacing
  const setPageMargin = (val: number) => {
    updateSettings({ editor: { pageMargin: val } });
  };

  const setPageMarginFillWidth = (val: number) => {
    updateSettings({ editor: { pageMarginFillWidth: val } });
  };

  const setParagraphSpacing = (val: number) => {
    updateSettings({ editor: { paragraphSpacing: val } });
  };

  const toggleTextDirectionControls = (val: boolean) => {
    updateSettings({ editor: { showTextDirectionControls: val } });
  };

  const toggleOpenFilesOnDoubleClick = (val: boolean) => {
    updateSettings({ editor: { openFilesOnDoubleClick: val } });
  };

  return (
    <div className="w-full flex flex-col items-center pt-3 gap-4">
      {currentWorkspace && (
        <SettingsCard>
          <div className="flex gap-4 items-center">
            <WorkspaceIcon
              className="size-18 rounded-md text-3xl"
              workspace={currentWorkspace}
            />
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-medium">{currentWorkspace.name}</h1>
              <div className="flex gap-1">
                <EditWorkspaceDialog
                  open={editDialogOpen}
                  onOpenChange={setEditDialogOpen}
                  workspace={currentWorkspace}
                  onSave={save}
                  key={`${currentWorkspace.id}:${editDialogOpen}`}
                >
                  <Button variant={"secondary"} size="sm">
                    <IconEdit size={16} />
                    {t("settings.workspace.editWorkspace")}
                  </Button>
                </EditWorkspaceDialog>
                <DeleteWorkspaceDialog
                  open={deleteDialogOpen}
                  onOpenChange={setDeleteDialogOpen}
                  workspace={currentWorkspace}
                >
                  <Button
                    variant={"destructive"}
                    disabled={workspaceCount <= 1}
                    size="sm"
                  >
                    {t("settings.workspace.deleteWorkspace")}
                  </Button>
                </DeleteWorkspaceDialog>
              </div>
            </div>
          </div>
        </SettingsCard>
      )}
      <SettingsCard>
        <div className="flex justify-between items-center">
          <Label className="items-center flex gap-2">
            <Languages className="size-5" />
            {t("settings.workspace.languageText")}
          </Label>
          <LanguageChooser
            value={i18n.language}
            onValueChange={i18n.changeLanguage}
          />
        </div>
      </SettingsCard>
      <SettingsCard>
        <div className="flex justify-between items-center">
          <Label htmlFor="auto-update-check-switch">
            {t("settings.privacy.autoUpdateCheckLabel")}
          </Label>
          <Switch
            id="auto-update-check-switch"
            checked={settings.client.autoUpdateCheck}
            onCheckedChange={handleUpdateCheck}
          />
        </div>
      </SettingsCard>
      <SettingsCard>
        <div className="flex justify-between items-center">
          <div className="flex flex-col gap-1">
            <Label htmlFor="indent-size-input">
              {t("settings.workspace.codeBlockIndentSize")}
            </Label>
            <p className="text-sm text-foreground/70">
              {t("settings.workspace.codeBlockIndentSizeDescription")}
            </p>
          </div>
          <Input
            type="number"
            className="w-fit max-w-16 bg-secondary border-none top-highlight"
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val > 0) {
                setIndentSize(val);
              }
            }}
            value={settings.editor.codeIndentSize}
          />
        </div>
        <hr />
        <SpellcheckLanguagesRow />
        <hr />
        <div className="flex justify-between items-center">
          <div className="flex flex-col gap-1">
            <Label htmlFor="page-margin-input">
              {t("settings.workspace.pageMargin")}
            </Label>
            <p className="text-sm text-foreground/70">
              {t("settings.workspace.pageMarginDescription")}
            </p>
          </div>
          <Input
            id="page-margin-input"
            type="number"
            min={0}
            max={400}
            className="w-fit max-w-20 bg-secondary border-none top-highlight"
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val >= 0 && val <= 400) {
                setPageMargin(val);
              }
            }}
            value={settings.editor.pageMargin}
          />
        </div>
        <hr />
        <div className="flex justify-between items-center">
          <div className="flex flex-col gap-1">
            <Label htmlFor="page-margin-fill-input">
              {t("settings.workspace.pageMarginFillWidth")}
            </Label>
            <p className="text-sm text-foreground/70">
              {t("settings.workspace.pageMarginFillWidthDescription")}
            </p>
          </div>
          <Input
            id="page-margin-fill-input"
            type="number"
            min={0}
            max={400}
            className="w-fit max-w-20 bg-secondary border-none top-highlight"
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val >= 0 && val <= 400) {
                setPageMarginFillWidth(val);
              }
            }}
            value={settings.editor.pageMarginFillWidth}
          />
        </div>
        <hr />
        <div className="flex justify-between items-center">
          <div className="flex flex-col gap-1">
            <Label htmlFor="paragraph-spacing-input">
              {t("settings.workspace.paragraphSpacing")}
            </Label>
            <p className="text-sm text-foreground/70">
              {t("settings.workspace.paragraphSpacingDescription")}
            </p>
          </div>
          <Input
            id="paragraph-spacing-input"
            type="number"
            min={0}
            max={100}
            className="w-fit max-w-20 bg-secondary border-none top-highlight"
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val >= 0 && val <= 100) {
                setParagraphSpacing(val);
              }
            }}
            value={settings.editor.paragraphSpacing}
          />
        </div>
        <hr />
        <div className="flex justify-between items-center">
          <div className="flex flex-col gap-1">
            <Label htmlFor="line-spacing-input">
              {t("settings.workspace.lineSpacing")}
            </Label>
            <p className="text-sm text-foreground/70">
              {t("settings.workspace.lineSpacingDescription")}
            </p>
          </div>
          <Input
            id="line-spacing-input"
            type="number"
            min={100}
            max={400}
            className="w-fit max-w-20 bg-secondary border-none top-highlight"
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val >= 100 && val <= 400) {
                updateSettings({ editor: { lineSpacing: val } });
              }
            }}
            value={settings.editor.lineSpacing}
          />
        </div>
        <hr />
        <div className="flex justify-between items-center">
          <Label htmlFor="rtl-switch">
            {t("settings.workspace.showRtlControls")}
          </Label>
          <Switch
            id="rtl-switch"
            checked={settings.editor.showTextDirectionControls}
            onCheckedChange={toggleTextDirectionControls}
          />
        </div>
        <hr />
        <div className="flex justify-between items-center">
          <Label htmlFor="double-click-files-switch">
            {t("settings.workspace.openFilesOnDoubleClick")}
          </Label>
          <Switch
            id="double-click-files-switch"
            checked={settings.editor.openFilesOnDoubleClick}
            onCheckedChange={toggleOpenFilesOnDoubleClick}
          />
        </div>
      </SettingsCard>
      <SettingsCard>
        <div className="flex justify-between items-center">
          <span>{t("settings.workspace.exportAllText")}</span>
          <Button
            disabled={exporter.exporting}
            variant={"secondary"}
            onClick={() => exporter.export()}
          >
            <FolderDown size={20} />
            {t("settings.workspace.exportAllButton")}
          </Button>
        </div>
        <hr />
        <div className="flex justify-between items-center">
          <span>{t("settings.workspace.backupAndRestoreText")}</span>
          <div className="flex gap-2">
            <Button
              variant={"secondary"}
              onClick={backup.startBackup}
              disabled={backup.isWorking}
            >
              <Archive size={20} />
              {t("settings.workspace.backupButton")}
            </Button>
            <RestoreDataDialog />
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}
