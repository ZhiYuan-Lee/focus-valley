Unicode true
RequestExecutionLevel user
Name "Focus Valley"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\Focus Valley"
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "x64.nsh"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\FocusValley"
!define MUI_FINISHPAGE_RUN "$INSTDIR\专注山谷.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "SimpChinese"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Focus Valley"
VIAddVersionKey "FileDescription" "Focus Valley Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "See bundled licenses"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Focus Valley requires 64-bit Windows."
    Abort
  ${EndIf}
FunctionEnd

Section
  SetOutPath "$INSTDIR"
  File /r "${APPDIR}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Focus Valley.lnk" "$INSTDIR\专注山谷.exe"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "Focus Valley (专注山谷)"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\专注山谷.exe"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section "Uninstall"
  !include "${REMOVAL}"
  Delete "$SMPROGRAMS\Focus Valley.lnk"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
