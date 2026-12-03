export interface ContextMenuEditActions {
  cut: boolean;
  copy: boolean;
  paste: boolean;
  pasteWithoutFormatting: boolean;
  selectAll: boolean;
  delete: boolean;
}

export interface NativeContextMenuData {
  editActions: ContextMenuEditActions;
  spellingSuggestions: string[];
  /** custom: the misspelled word under the cursor (empty if none), for "Add to dictionary" */
  misspelledWord?: string;
  editable: boolean;
  x: number;
  y: number;
}
