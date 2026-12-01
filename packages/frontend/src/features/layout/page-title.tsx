import { Home } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import TitlebarNavTrigger from "./titlebar-nav-trigger";

export default function PageTitle() {
  const pathname = useLocation().pathname;
  const { t } = useTranslation();
  switch (pathname) {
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
