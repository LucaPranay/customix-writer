; custom: Flowy Writer appears under "Open with" for Markdown files.
; The default program of .md files is NOT changed, which is why the
; "fileAssociations" setting of electron-builder is not used.

!macro customInstall
  WriteRegStr SHCTX "Software\Classes\FlowyWriter.Markdown" "" "Markdown file"
  WriteRegStr SHCTX "Software\Classes\FlowyWriter.Markdown\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr SHCTX "Software\Classes\FlowyWriter.Markdown\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr SHCTX "Software\Classes\.md\OpenWithProgids" "FlowyWriter.Markdown" ""
  WriteRegStr SHCTX "Software\Classes\.markdown\OpenWithProgids" "FlowyWriter.Markdown" ""
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  DeleteRegValue SHCTX "Software\Classes\.md\OpenWithProgids" "FlowyWriter.Markdown"
  DeleteRegValue SHCTX "Software\Classes\.markdown\OpenWithProgids" "FlowyWriter.Markdown"
  DeleteRegKey SHCTX "Software\Classes\FlowyWriter.Markdown"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
