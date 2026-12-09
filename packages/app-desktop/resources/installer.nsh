; custom: Customix Writer appears under "Open with" for Markdown files.
; The default program of .md files is NOT changed, which is why the
; "fileAssociations" setting of electron-builder is not used.

!macro customInstall
  WriteRegStr SHCTX "Software\Classes\CustomixWriter.Markdown" "" "Markdown file"
  WriteRegStr SHCTX "Software\Classes\CustomixWriter.Markdown\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr SHCTX "Software\Classes\CustomixWriter.Markdown\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr SHCTX "Software\Classes\.md\OpenWithProgids" "CustomixWriter.Markdown" ""
  WriteRegStr SHCTX "Software\Classes\.markdown\OpenWithProgids" "CustomixWriter.Markdown" ""
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  DeleteRegValue SHCTX "Software\Classes\.md\OpenWithProgids" "CustomixWriter.Markdown"
  DeleteRegValue SHCTX "Software\Classes\.markdown\OpenWithProgids" "CustomixWriter.Markdown"
  DeleteRegKey SHCTX "Software\Classes\CustomixWriter.Markdown"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
