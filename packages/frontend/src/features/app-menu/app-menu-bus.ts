import { EventBus } from "@darkwrite/common";
import { openShortcuts } from "../help/shortcuts";

export enum AppMenuBusEvent {
  CREATE_NOTE = "create-note",
}

export type AppMenuBusEventMap = {
  [AppMenuBusEvent.CREATE_NOTE]: undefined;
};

export const AppMenuBus = new EventBus<AppMenuBusEventMap>();

export function setupAppMenuEvents() {
  if (window.events) {
    window.events.menu.onCreateNote(() => {
      AppMenuBus.emit(AppMenuBusEvent.CREATE_NOTE, undefined);
    });
    window.events.menu.onOpenShortcuts?.(() => openShortcuts());
  }
}
