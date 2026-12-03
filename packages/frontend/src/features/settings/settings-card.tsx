import type * as React from "react";
import { cn } from "@/lib/utils";

type SettingsCardProps = React.ComponentProps<"div">;

export default function SettingsCard({
  className,
  children,
}: SettingsCardProps) {
  return (
    <div
      className={cn(
        // custom: 640px wide when there is room, otherwise as wide as the dialog
        "flex flex-col w-160 max-w-full min-w-0 bg-view-2/75 p-4 gap-4 rounded-lg drop-shadow-sm top-highlight",
        className,
      )}
    >
      {children}
    </div>
  );
}
