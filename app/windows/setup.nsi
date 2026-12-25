; Setup file for the Windows app. usage: makensis -DAPP=<the built .exe> -DOUT=<setup.exe> -DVERSION=2.15.0 setup.nsi   (full paths)
; Installs for the current user only, so Windows doesn't ask for an administrator.
Unicode true
Target amd64-unicode
SetCompressor /SOLID lzma
!include MUI2.nsh
!include LogicLib.nsh
!include FileFunc.nsh

!define NAME "Desktop95"
!define EXE "Desktop95.exe"
!define REMOVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\Desktop95"
; Up to version 1.6.0 the app had a longer name.
!define OLDNAME "Desktop95 Customizer"
!define OLDREMOVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\Desktop95Customizer"

Name "${NAME}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Desktop95"
InstallDirRegKey HKCU "${REMOVE}" "InstallLocation"
RequestExecutionLevel user
BrandingText "${NAME} ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "CompanyName" "larroldxii"
VIAddVersionKey "FileDescription" "${NAME} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "MIT License"

!define MUI_ICON "app.ico"
!define MUI_UNICON "app.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEFINISHPAGE_BITMAP "setup.bmp"
!define MUI_WELCOMEPAGE_TEXT "Setup will install ${NAME} ${VERSION} for you on this PC.$\r$\n$\r$\nUse it to change the wallpaper, icons, names, colors and styles of the Desktop95 theme, and to save as many versions as you like on your iPod.$\r$\n$\r$\nYour iPod needs Rockbox installed first."
!define MUI_COMPONENTSPAGE_NODESC
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "${NAME}"
  SectionIn RO
  ; Take away an older version under its old name. Its uninstaller leaves presets and backups alone.
  ReadRegStr $3 HKCU "${OLDREMOVE}" "InstallLocation"
  ${If} $3 != ""
  ${AndIf} ${FileExists} "$3\Uninstall.exe"
    old:
    ExecWait '"$3\Uninstall.exe" /S _?=$3'
    ${If} ${FileExists} "$3\${OLDNAME}.exe"
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "${NAME} is open. Close it, then choose Retry." /SD IDCANCEL IDRETRY old
      Abort "Setup was canceled because the app is open."
    ${EndIf}
    Delete "$3\Uninstall.exe"
    RMDir "$3"
  ${EndIf}
  SetOutPath "$INSTDIR"
  ; An app that is still open can't be replaced.
  retry:
  ClearErrors
  SetOverwrite try
  File "/oname=${EXE}" "${APP}"
  ${If} ${Errors}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "${NAME} is open. Close it, then choose Retry." /SD IDCANCEL IDRETRY retry
    Abort "Setup was canceled because the app is open."
  ${EndIf}
  SetOverwrite on
  ; Microsoft's file that shows the app's window. Versions up to 2.15.0 kept it in the app's data folder.
  File "/oname=WebView2Loader.dll" "webview2/WebView2Loader.dll"
  Delete "$LOCALAPPDATA\Desktop95\WebView2Loader.dll"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\${NAME}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${REMOVE}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${REMOVE}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${REMOVE}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${REMOVE}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REMOVE}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${REMOVE}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${REMOVE}" "NoModify" 1
  WriteRegDWORD HKCU "${REMOVE}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${REMOVE}" "EstimatedSize" $0
SectionEnd

Section "Desktop shortcut"
  CreateShortcut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}"
SectionEnd

; Only what setup put there. Theme backups in Documents and the themes on the iPod are the person's own.
Section "Uninstall"
  retry:
  ClearErrors
  Delete "$INSTDIR\${EXE}"
  ${If} ${Errors}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "${NAME} is open. Close it, then choose Retry." /SD IDCANCEL IDRETRY retry
    Abort "Nothing was removed because the app is open."
  ${EndIf}
  Delete "$SMPROGRAMS\${NAME}.lnk"
  Delete "$DESKTOP\${NAME}.lnk"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  ; The app's own browser cache.
  RMDir /r "$LOCALAPPDATA\Desktop95"
  DeleteRegKey HKCU "${REMOVE}"
SectionEnd
