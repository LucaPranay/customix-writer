import type { IOnboardingAPI } from "@darkwrite/common";
import { okAsync } from "neverthrow";
import { type HandlerImplements, handler } from "@/types";
import { pathExists, readFileUtf8, writeFileUtf8 } from "./fs";

export const CURRENT_VERSION = "v1";

export function OnboardingService(
  onboardSentinel: string,
  versionSentinel: string,
) {
  const isNewUser = () => pathExists(onboardSentinel).map((t) => !t);

  const markOnboardingCompleted = () =>
    writeFileUtf8(onboardSentinel, "onboarded");

  const hasMigratedToVersion = (version: string) =>
    readFileUtf8(versionSentinel)
      .map((s) => s.trim())
      .map((v) => v === version);

  // custom: do not rewrite the marker when it already holds this version.
  // The original rewrote it at every start, which is the write that failed.
  const markVersionMigrated = (v: string) =>
    hasMigratedToVersion(v)
      .orElse(() => okAsync(false))
      .andThen((already) =>
        already ? okAsync(undefined) : writeFileUtf8(versionSentinel, v),
      );

  const hasMigratedToCurrentVersion = () =>
    hasMigratedToVersion(CURRENT_VERSION);

  const ipcHandlers: HandlerImplements<IOnboardingAPI> = {
    isNewUser: handler(isNewUser),
    markFinished: handler(markOnboardingCompleted),
  };

  return {
    isNewUser,
    markVersionMigrated,
    markOnboardingCompleted,
    hasMigratedToVersion,
    hasMigratedToCurrentVersion,
    ipcHandlers,
  };
}
