; RetroVault NSIS Installer Script
; This creates a professional Windows installer

!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!include "nsDialogs.nsh"

Name "RetroVault"
OutFile "RetroVault_Setup.exe"
InstallDir "$LOCALAPPDATA\RetroVault"
InstallDirRegKey HKCU "Software\RetroVault" "InstallDir"
RequestExecutionLevel user
ShowInstDetails show

!define MUI_ABORTWARNING
!define MUI_ICON "icons/icon.ico"
!define MUI_UNICON "icons/icon.ico"

!define MUI_WELCOMEFINISHPAGE_BITMAP "nsis/nsis-welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_BITMAP "nsis/nsis-header.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "nsis/nsis-header.bmp"

!define MUI_FINISHPAGE_RUN "RetroVault.exe"
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!define MUI_FINISHPAGE_LINK "https://github.com/retrovault/retrovault"
!define MUI_FINISHPAGE_LINK_TEXT "Visit RetroVault on GitHub"

Page welcome
Page directory
Page instfiles
Page finish

Unpage uninstConfirm
Unpage instfiles

Function .onInit
    ; Check if already installed
    ReadRegStr $0 HKCU "Software\RetroVault" "InstallDir"
    StrCmp $0 "" not_installed
    MessageBox MB_YESNO "RetroVault is already installed. Do you want to reinstall?" IDYES not_installed
    Abort
not_installed:
FunctionEnd

Function .onInstSuccess
    WriteRegStr HKCU "Software\RetroVault" "InstallDir" "$INSTDIR"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RetroVault" "DisplayName" "RetroVault"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RetroVault" "UninstallString" "$INSTDIR\uninstall.exe"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RetroVault" "DisplayVersion" "${PRODUCT_VERSION}"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RetroVault" "Publisher" "RetroVault Team"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RetroVault" "URLInfoAbout" "https://github.com/retrovault/retrovault"
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RetroVault" "NoModify" 1
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RetroVault" "NoRepair" 1
FunctionEnd

Section "RetroVault" SecRetroVault
    SetOutPath "$INSTDIR"
    File /r "resources\*"
    File "retrovault.exe"
    
    CreateDirectory "$SMPROGRAMS\RetroVault"
    CreateShortcut "$SMPROGRAMS\RetroVault\RetroVault.lnk" "$INSTDIR\retrovault.exe" "" "$INSTDIR\icons/icon.ico" 0
    CreateShortcut "$DESKTOP\RetroVault.lnk" "$INSTDIR\retrovault.exe" "" "$INSTDIR\icons/icon.ico" 0
    
    WriteUninstaller "$INSTDIR\uninstall.exe"
SectionEnd

Section "Uninstall"
    Delete "$INSTDIR\uninstall.exe"
    Delete "$SMPROGRAMS\RetroVault\RetroVault.lnk"
    Delete "$DESKTOP\RetroVault.lnk"
    RMDir /r "$SMPROGRAMS\RetroVault"
    RMDir /r "$INSTDIR"
    DeleteRegKey HKCU "Software\RetroVault"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\RetroVault"
SectionEnd

Function un.onUninstSuccess
    HideWindow
    MessageBox MB_OK "RetroVault has been uninstalled."
FunctionEnd