!macro customInit
  ${StdUtils.TestParameter} $0 "force-install"
  StrCmp "$0" "true" continueInstall 0

  IfFileExists "$LOCALAPPDATA\Programs\desktop-excel-sticker\桌面贴纸.exe" 0 continueInstall
    Exec "$LOCALAPPDATA\Programs\desktop-excel-sticker\桌面贴纸.exe"
    Quit

  continueInstall:
!macroend
