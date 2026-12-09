import { IconFileText } from "@tabler/icons-react";
import { Home } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import {
  EXTERNAL_FILE_ROUTE,
  useExternalFile,
} from "@/features/external-file/store";
import TitlebarNavTrigger from "./titlebar-nav-trigger";

export default function PageTitle() {
  const pathname = useLocation().pathname;
  const { t } = useTranslation();
  // custom: the name of the .md file shown read only
  const fileName = useExternalFile((s) => s.file?.name);
  switch (pathname) {
    case EXTERNAL_FILE_ROUTE:
      return (
        <div className="flex items-center gap-2 min-w-0 overflow-hidden shrink!">
          <IconFileText size={18} className="shrink-0" />
          <span className="truncate">{fileName}</span>
        </div>
      );
    case "/":
      return (
        <TitlebarNavTrigger className="min-w-0 overflow-hidden">
          <>
            <Home size={18} className="shrink-0" />
            <span className="truncate">{t("sidebar.button.home")}</span>
          </>
        </TitlebarNavTrigger>
      );
  }
  return null;
}
