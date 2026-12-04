; Установщик NEON DASH для Windows: выбор папки, ярлыки, удаление. Права администратора не нужны.
Unicode true
!include "MUI2.nsh"
!include "x64.nsh"

Name "NEON DASH"
OutFile "${OUTFILE}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\NEON DASH"
InstallDirRegKey HKCU "Software\NEON DASH" "InstallDir"
SetCompressor /SOLID lzma
!define MUI_ICON "${ICON}"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\NEON DASH"

!define MUI_WELCOMEPAGE_TITLE "Установка NEON DASH"
!insertmacro MUI_PAGE_WELCOME
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE OwnFolder
!define MUI_DIRECTORYPAGE_TEXT_TOP "Выберите, в какую папку установить игру. Кнопка «Обзор» позволяет указать любую свою папку."
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\NEON DASH.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Запустить NEON DASH"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "NEON DASH работает только на 64-разрядной Windows." /SD IDOK
    Abort
  ${EndIf}
FunctionEnd

; Игра всегда ставится в собственную папку, даже если выбрали, например, диск или «Документы»
Function OwnFolder
  StrCpy $0 $INSTDIR "" -9
  StrCmp $0 "NEON DASH" done
  StrCpy $0 $INSTDIR "" -1
  StrCmp $0 "\" 0 +2
  StrCpy $INSTDIR $INSTDIR -1
  StrCpy $INSTDIR "$INSTDIR\NEON DASH"
  done:
FunctionEnd

Section
  SetOutPath "$INSTDIR"
  File /r "${APPDIR}\*.*"
  WriteUninstaller "$INSTDIR\uninstall.exe"
  CreateShortcut "$DESKTOP\NEON DASH.lnk" "$INSTDIR\NEON DASH.exe"
  CreateShortcut "$SMPROGRAMS\NEON DASH.lnk" "$INSTDIR\NEON DASH.exe"
  WriteRegStr HKCU "Software\NEON DASH" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "NEON DASH"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\NEON DASH.exe"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
SectionEnd

Section "Uninstall"
  !include "${FILELIST}"
  Delete "$INSTDIR\uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\NEON DASH.lnk"
  Delete "$SMPROGRAMS\NEON DASH.lnk"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"
  DeleteRegKey HKCU "Software\NEON DASH"
SectionEnd
