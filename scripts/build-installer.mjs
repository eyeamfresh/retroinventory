#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, cpSync, rmSync, writeFileSync, readdirSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';

const PROJECT_ROOT = resolve(process.cwd());
const DIST_DIR = join(PROJECT_ROOT, 'dist');
const STANDALONE_DIR = join(PROJECT_ROOT, '.next', 'standalone');
const PUBLIC_DIR = join(PROJECT_ROOT, 'public');
const NODE_DIR = join(PROJECT_ROOT, 'node_modules');

console.log('🔨 Building RetroVault Windows Installer...');

try {
    // 1. Build Next.js standalone
    console.log('📦 Building Next.js standalone...');
    process.env.TAURI = 'true';
    execSync('npm run build', { cwd: PROJECT_ROOT, stdio: 'inherit', env: { ...process.env, TAURI: 'true' } });

    // 2. Prepare distribution folder
    console.log('📁 Preparing distribution...');
    if (existsSync(DIST_DIR)) {
        rmSync(DIST_DIR, { recursive: true, force: true });
    }
    mkdirSync(DIST_DIR, { recursive: true });

    const appDir = join(DIST_DIR, 'RetroVault');
    mkdirSync(appDir, { recursive: true });

    // 3. Copy standalone Next.js build
    console.log('📋 Copying Next.js standalone...');
    if (!existsSync(STANDALONE_DIR)) {
        throw new Error('Next.js standalone build not found');
    }
    cpSync(STANDALONE_DIR, appDir, { recursive: true });

    // 4. Copy public assets
    console.log('📋 Copying public assets...');
    if (existsSync(PUBLIC_DIR)) {
        cpSync(PUBLIC_DIR, join(appDir, 'public'), { recursive: true });
    }

    // 5. Copy node_modules (only production deps)
    console.log('📋 Copying production node_modules...');
    const prodNodeModules = join(appDir, 'node_modules');
    mkdirSync(prodNodeModules, { recursive: true });
    
    const requiredModules = [
        'next', 'react', 'react-dom', 'react-server-dom-webpack',
        'next-themes', 'zustand', '@tanstack/react-query', '@tanstack/react-table',
        'lucide-react', 'date-fns', 'zod', 'sonner', 'cmdk', 'class-variance-authority',
        'clsx', 'tailwind-merge', 'motion', 'recharts', 'read-excel-file', 'write-excel-file',
        'pdfjs-dist', '@zxing/browser', '@zxing/library', '@hookform/resolvers',
        'react-hook-form', 'react-day-picker', '@base-ui/react', 'tw-animate-css',
        'cn', 'nodemailer'
    ];
    
    for (const mod of requiredModules) {
        const src = join(NODE_DIR, mod);
        if (existsSync(src)) {
            cpSync(src, join(prodNodeModules, mod), { recursive: true });
        }
    }
    
    // Copy @base-ui/react scoped packages
    const baseUiSrc = join(NODE_DIR, '@base-ui');
    const baseUiDest = join(prodNodeModules, '@base-ui');
    if (existsSync(baseUiSrc)) {
        mkdirSync(baseUiDest, { recursive: true });
        const entries = readdirSync(baseUiSrc, { withFileTypes: true });
        for (const entry of entries) {
            if (entry.isDirectory()) {
                cpSync(join(baseUiSrc, entry.name), join(baseUiDest, entry.name), { recursive: true });
            }
        }
    }
    
    // Copy @zxing scoped packages
    const zxingSrc = join(NODE_DIR, '@zxing');
    const zxingDest = join(prodNodeModules, '@zxing');
    if (existsSync(zxingSrc)) {
        mkdirSync(zxingDest, { recursive: true });
        const entries = readdirSync(zxingSrc, { withFileTypes: true });
        for (const entry of entries) {
            if (entry.isDirectory()) {
                cpSync(join(zxingSrc, entry.name), join(zxingDest, entry.name), { recursive: true });
            }
        }
    }
    
    // Copy @tanstack scoped packages
    const tanstackSrc = join(NODE_DIR, '@tanstack');
    const tanstackDest = join(prodNodeModules, '@tanstack');
    if (existsSync(tanstackSrc)) {
        mkdirSync(tanstackDest, { recursive: true });
        const entries = readdirSync(tanstackSrc, { withFileTypes: true });
        for (const entry of entries) {
            if (entry.isDirectory()) {
                cpSync(join(tanstackSrc, entry.name), join(tanstackDest, entry.name), { recursive: true });
            }
        }
    }
    
    // Copy @capacitor/core only (not android/cli)
    const capacitorSrc = join(NODE_DIR, '@capacitor', 'core');
    const capacitorDest = join(prodNodeModules, '@capacitor', 'core');
    if (existsSync(capacitorSrc)) {
        mkdirSync(dirname(capacitorDest), { recursive: true });
        cpSync(capacitorSrc, capacitorDest, { recursive: true });
    }

    // 6. Create launcher batch file
    console.log('📝 Creating launcher...');
    const launcherContent = `@echo off
title RetroVault
cd /d "%~dp0"
set PORT=3000
set HOSTNAME=127.0.0.1
set NODE_ENV=production
set DATABASE_PATH=%APPDATA%\\retrovault\\collectibles.db

REM Create data directory
if not exist "%APPDATA%\\retrovault" mkdir "%APPDATA%\\retrovault"
if not exist "%APPDATA%\\retrovault\\collectibles" mkdir "%APPDATA%\\retrovault\\collectibles"

REM Start Next.js server
start "RetroVault Server" /min node server.js

REM Wait for server to start
timeout /t 2 /nobreak >nul

REM Open in default browser
start http://127.0.0.1:3000

echo.
echo RetroVault is starting...
echo Server running at http://127.0.0.1:3000
echo Data stored in %APPDATA%\\retrovault\\
echo.
echo Press any key to exit (will stop the server)...
pause >nul

REM Stop server on exit
taskkill /f /fi "WINDOWTITLE eq RetroVault Server" >nul 2>&1
`;
    writeFileSync(join(appDir, 'RetroVault.bat'), launcherContent);

    // 7. Create PowerShell launcher (better UX) - write directly to avoid template literal issues
    const psLines = [
        '# RetroVault Launcher',
        '$ErrorActionPreference = "Stop"',
        '',
        '$appDir = Split-Path $MyInvocation.MyCommand.Definition -Parent',
        '$port = 3000',
        '$hostname = "127.0.0.1"',
        '$dataDir = "$env:APPDATA\\retrovault"',
        '$dbPath = "$dataDir\\collectibles.db"',
        '$collectiblesDir = "$dataDir\\collectibles"',
        '',
        '# Create data directories',
        'if (-not (Test-Path $dataDir)) { New-Item -ItemType Directory -Path $dataDir | Out-Null }',
        'if (-not (Test-Path $collectiblesDir)) { New-Item -ItemType Directory -Path $collectiblesDir | Out-Null }',
        '',
        '# Set environment variables',
        '$env:PORT = $port',
        '$env:HOSTNAME = $hostname',
        '$env:NODE_ENV = "production"',
        '$env:DATABASE_PATH = $dbPath',
        '',
        '# Start server in background',
        '$serverProcess = Start-Process node -ArgumentList "server.js" -WorkingDirectory $appDir -PassThru -WindowStyle Hidden',
        '',
        '# Wait for server to start',
        'Start-Sleep -Seconds 2',
        '',
        '# Open in default browser',
        'Start-Process "http://$hostname:$port"',
        '',
        '# Show notification',
        '$wshell = New-Object -ComObject WScript.Shell',
        '$wshell.Popup("RetroVault is running at http://$hostname:$port`nData stored in $dataDir", 5, "RetroVault", 0x40)',
        '',
        '# Wait for user to close (or server to exit)',
        'try {',
        '    $serverProcess.WaitForExit()',
        '} catch {',
        '    # Server crashed',
        '}',
        '',
        '# Cleanup',
        'Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue'
    ];
    writeFileSync(join(appDir, 'RetroVault.ps1'), psLines.join('\n'));

    // 8. Create shortcut VBS (for Start Menu)
    const shortcutContent = `Set oWS = WScript.CreateObject("WScript.Shell")
sLinkFile = oWS.SpecialFolders("Programs") & "\\RetroVault\\RetroVault.lnk"
Set oLink = oWS.CreateShortcut(sLinkFile)
oLink.TargetPath = "%APPDATA%\\RetroVault\\RetroVault.ps1"
oLink.Arguments = "-ExecutionPolicy Bypass"
oLink.WorkingDirectory = "%APPDATA%\\RetroVault"
oLink.IconLocation = "%APPDATA%\\RetroVault\\icons\\icon.ico"
oLink.Description = "RetroVault - Collectibles Management"
oLink.Save

Set oLink2 = oWS.CreateShortcut(oWS.SpecialFolders("Desktop") & "\\RetroVault.lnk")
oLink2.TargetPath = "%APPDATA%\\RetroVault\\RetroVault.ps1"
oLink2.Arguments = "-ExecutionPolicy Bypass"
oLink2.WorkingDirectory = "%APPDATA%\\RetroVault"
oLink2.IconLocation = "%APPDATA%\\RetroVault\\icons\\icon.ico"
oLink2.Description = "RetroVault - Collectibles Management"
oLink2.Save
`;
    writeFileSync(join(appDir, 'create-shortcuts.vbs'), shortcutContent);

    // 9. Copy icons
    console.log('📋 Copying icons...');
    const iconsDir = join(appDir, 'icons');
    mkdirSync(iconsDir, { recursive: true });
    const srcIcons = join(PROJECT_ROOT, 'src-tauri', 'icons');
    if (existsSync(srcIcons)) {
        cpSync(srcIcons, iconsDir, { recursive: true });
    }

    // 10. Create NSIS installer script
    console.log('📝 Creating NSIS installer...');
    const nsisDir = join(DIST_DIR, 'nsis');
    mkdirSync(nsisDir, { recursive: true });
    
    const nsisScript = `; RetroVault NSIS Installer
!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"

Name "RetroVault"
OutFile "RetroVault_Setup.exe"
InstallDir "$LOCALAPPDATA\\RetroVault"
InstallDirRegKey HKCU "Software\\RetroVault" "InstallDir"
RequestExecutionLevel user
ShowInstDetails show

!define MUI_ABORTWARNING
;!define MUI_ICON "icon.ico"
;!define MUI_UNICON "icon.ico"

!define MUI_FINISHPAGE_RUN "$INSTDIR\\RetroVault.ps1"
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!define MUI_FINISHPAGE_RUN_PARAMETERS "-ExecutionPolicy Bypass"
!define MUI_FINISHPAGE_LINK "https://github.com/retrovault/retrovault"
!define MUI_FINISHPAGE_LINK_TEXT "Visit RetroVault on GitHub"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

Function .onInit
    ReadRegStr $0 HKCU "Software\\RetroVault" "InstallDir"
    StrCmp $0 "" not_installed
    MessageBox MB_YESNO "RetroVault is already installed. Reinstall?" IDYES not_installed
    Abort
not_installed:
FunctionEnd

Function .onInstSuccess
    WriteRegStr HKCU "Software\\RetroVault" "InstallDir" "$INSTDIR"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RetroVault" "DisplayName" "RetroVault"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RetroVault" "UninstallString" "$INSTDIR\\uninstall.exe"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RetroVault" "DisplayVersion" "0.1.0"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RetroVault" "Publisher" "RetroVault Team"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RetroVault" "URLInfoAbout" "https://github.com/retrovault/retrovault"
    WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RetroVault" "NoModify" 1
    WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RetroVault" "NoRepair" 1
FunctionEnd

Section "RetroVault" SecRetroVault
    SetOutPath "$INSTDIR"
    File /r "RetroVault\\*"
    
    CreateDirectory "$SMPROGRAMS\\RetroVault"
    CreateShortcut "$SMPROGRAMS\\RetroVault\\RetroVault.lnk" "$INSTDIR\\RetroVault.ps1" "-ExecutionPolicy Bypass" "$INSTDIR\\icons\\icon.ico" 0
    CreateShortcut "$DESKTOP\\RetroVault.lnk" "$INSTDIR\\RetroVault.ps1" "-ExecutionPolicy Bypass" "$INSTDIR\\icons\\icon.ico" 0
    
    WriteUninstaller "$INSTDIR\\uninstall.exe"
SectionEnd

Section "Uninstall"
    Delete "$INSTDIR\\uninstall.exe"
    Delete "$SMPROGRAMS\\RetroVault\\RetroVault.lnk"
    Delete "$DESKTOP\\RetroVault.lnk"
    RMDir /r "$SMPROGRAMS\\RetroVault"
    RMDir /r "$INSTDIR"
    DeleteRegKey HKCU "Software\\RetroVault"
    DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\RetroVault"
SectionEnd

Function un.onUninstSuccess
    HideWindow
    MessageBox MB_OK "RetroVault has been uninstalled."
FunctionEnd
`;
    writeFileSync(join(nsisDir, 'installer.nsi'), nsisScript);

    // Copy NSIS images and icons to nsis directory for installer build
    cpSync(join(PROJECT_ROOT, 'src-tauri', 'nsis', 'nsis-header.bmp'), join(nsisDir, 'nsis-header.bmp'));
    cpSync(join(PROJECT_ROOT, 'src-tauri', 'nsis', 'nsis-welcome.bmp'), join(nsisDir, 'nsis-welcome.bmp'));
    // Copy icon for installer
    const iconSrc = join(PROJECT_ROOT, 'src-tauri', 'icons', 'icon.ico');
    if (existsSync(iconSrc)) {
        cpSync(iconSrc, join(nsisDir, 'icon.ico'));
    }
    // Copy the entire RetroVault app to nsis directory for installer (exclude dist folder to avoid recursion)
    const nsisAppDir = join(nsisDir, 'RetroVault');
    if (existsSync(nsisAppDir)) {
        rmSync(nsisAppDir, { recursive: true, force: true });
    }
    
    // Custom copy function to exclude dist folder
    function copyDirExcludingDist(src, dest) {
        mkdirSync(dest, { recursive: true });
        const entries = readdirSync(src, { withFileTypes: true });
        for (const entry of entries) {
            if (entry.name === 'dist') continue; // Skip dist folder to avoid recursion
            const srcPath = join(src, entry.name);
            const destPath = join(dest, entry.name);
            if (entry.isDirectory()) {
                copyDirExcludingDist(srcPath, destPath);
            } else {
                copyFileSync(srcPath, destPath);
            }
        }
    }
    
    copyDirExcludingDist(appDir, nsisAppDir);

    // 11. Build NSIS installer (if makensis is available)
    console.log('🔨 Building NSIS installer...');
    try {
        execSync('makensis /V4 installer.nsi', { cwd: nsisDir, stdio: 'inherit' });
        console.log('✅ NSIS installer built!');
    } catch (e) {
        console.log('⚠️  NSIS not installed. Install from https://nsis.sourceforge.io/ to build the .exe installer');
        console.log('   The portable app is ready at:', appDir);
    }

    console.log('✅ Build complete!');
    console.log(`📦 Portable app: ${appDir}`);
    console.log(`📦 NSIS script: ${join(nsisDir, 'installer.nsi')}`);
    console.log(`📦 Run installer: makensis ${join(nsisDir, 'installer.nsi')}`);
    
} catch (error) {
    console.error('❌ Build failed:', error.message);
    process.exit(1);
}