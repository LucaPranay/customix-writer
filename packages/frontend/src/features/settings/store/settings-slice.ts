import type { DeepPartial } from "@darkwrite/common";
import {
  type DarkwriteUserSettings,
  getDefaultUserSettings,
} from "@darkwrite/common";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import _ from "lodash";

export const SETTINGS_SLICE_NAME = "settings";

// custom: lists (like the spell check languages) are replaced as a whole.
// Plain _.merge joins lists by position, so a removed item would stay.
const mergeSettings = (
  state: DarkwriteUserSettings,
  partial: DeepPartial<DarkwriteUserSettings>,
) =>
  _.mergeWith(state, partial, (_old: unknown, incoming: unknown) =>
    Array.isArray(incoming) ? incoming : undefined,
  );

export const settingsSlice = createSlice({
  initialState: getDefaultUserSettings(),
  name: SETTINGS_SLICE_NAME,
  reducers: {
    update(state, action: PayloadAction<DeepPartial<DarkwriteUserSettings>>) {
      mergeSettings(state, action.payload);
    },
    updateWithDebounce(
      state,
      action: PayloadAction<DeepPartial<DarkwriteUserSettings>>,
    ) {
      mergeSettings(state, action.payload);
    },
    initialize(_state, action: PayloadAction<DarkwriteUserSettings>) {
      return action.payload;
    },
  },
});
