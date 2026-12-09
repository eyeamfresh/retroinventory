# Skill: Windows Next.js Standalone Installer

Build a **fully offline-capable Windows installer (NSIS)** for a Next.js app that bundles the standalone server, SQLite database, and all dependencies. No Tauri/Rust required.

---

## When to Use

✅ **Use this skill when:**
- You have a Next.js app (App Router) with `output: 'standalone'` that needs to run on Windows without Node.js pre-installed
- The app uses a local SQLite database (`node:sqlite` or similar)
- You need a professional NSIS installer with Start Menu/Desktop shortcuts, Add/Remove Programs entry, and clean uninstall
- The app must work **completely offline** after install (no internet dependency for core features)

❌ **Do NOT use this skill when:**
- The app requires a native Rust/Tauri layer (use Tauri directly instead)
- You need macOS/Linux installers (this is Windows-only NSIS)
- The app has no server component (pure static export — just zip the `out/` folder)

---

## Prerequisites

- **Node.js 20+** (already in project)
- **NSIS 3.x** — install via `winget install NSIS.NSIS`
- **Next.js configured for standalone output** (see Step 1)

---

## Step-by-Step Instructions

### 1. Configure Next.js for Standalone Output

Add to `next.config.ts`:

```ts
const isStandalone = process.env.STANDALONE === 'true';

const nextConfig: NextConfig = {
  output: isStandalone ? 'standalone' : undefined,
  // ...rest of config
};
```

Build with: `STANDALONE=true npm run build`

### 2. Create the Build Script

Save as `scripts/build-windows-installer.mjs` (see template below).

Key responsibilities:
- Build Next.js standalone (`STANDALONE=true npm run build`)
- Copy `.next/standalone` + `public/` + **only production `node_modules`**
- Generate launcher scripts (`.bat` + `.ps1`) that:
  - Set `PORT=3000`, `HOSTNAME=127.0.0.1`, `NODE_ENV=production`
  - Set `DATABASE_PATH=%APPDATA%\your-app\database.db`
  - Start `node server.js` hidden
  - Wait 2s, open `http://127.0.0.1:3000` in default browser
  - Show toast notification (PowerShell)
- Generate NSIS installer script (`.nsi`) with:
  - Install to `$LOCALAPPDATA\YourApp` (no admin)
  - Start Menu + Desktop shortcuts
  - Add/Remove Programs registration
  - Clean uninstall

### 3. Run the Build

```bash
node scripts/build-windows-installer.mjs
```

Outputs:
- Portable app: `dist/YourApp/`
- NSIS installer: `dist/nsis/YourApp_Setup.exe`

### 4. Test the Installer

```bash
# Silent test install
dist\nsis\YourApp_Setup.exe /S

# Verify
%LOCALAPPDATA%\YourApp\YourApp.ps1
```

---

## Template: `scripts/build-windows-installer.mjs`

```javascript
#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, cpSync, rmSync, writeFileSync, readdirSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';

const PROJECT_ROOT = resolve(process.cwd());
const DIST_DIR = join(PROJECT_ROOT, 'dist');
const STANDALONE_DIR = join(PROJECT_ROOT, '.next', 'standalone');
const PUBLIC_DIR = join(PROJECT_ROOT, 'public');
const NODE_DIR = join(PROJECT_ROOT, 'node_modules');
const APP_NAME = 'YourApp';  // ← CHANGE THIS
const APP_ID = 'com.yourcompany.yourapp';  // ← CHANGE THIS

async function main() {
  try {
    // 1. Build Next.js standalone
    process.env.STANDALONE = 'true';
    execSync('npm run build', { cwd: PROJECT_ROOT, stdio: 'inherit', env: { ...process.env, STANDALONE: 'true' } });

    // 2. Prepare dist folder
    if (existsSync(DIST_DIR)) rmSync(DIST_DIR, { recursive: true, force: true });
    mkdirSync(DIST_DIR, { recursive: true });
    const appDir = join(DIST_DIR, APP_NAME);
    mkdirSync(appDir, { recursive: true });

    // 3. Copy standalone + public
    cpSync(STANDALONE_DIR, appDir, { recursive: true });
    if (existsSync(PUBLIC_DIR)) cpSync(PUBLIC_DIR, join(appDir, 'public'), { recursive: true });

    // 4. Copy ONLY production node_modules (edit list as needed)
    const prodModules = [
      'next', 'react', 'react-dom', 'next-themes', 'zustand',
      '@tanstack/react-query', '@tanstack/react-table', 'lucide-react',
      'date-fns', 'zod', 'sonner', 'cmdk', 'class-variance-authority',
      'clsx', 'tailwind-merge', 'motion', 'recharts',
      // Add your deps here
    ];
    const prodNodeModules = join(appDir, 'node_modules');
    mkdirSync(prodNodeModules, { recursive: true });
    for (const mod of prodModules) {
      const src = join(NODE_DIR, mod);
      if (existsSync(src)) cpSync(src, join(prodNodeModules, mod), { recursive: true });
    }
    // Scoped packages (copy entire scope)
    for (const scope of ['@your-scopes']) {  // ← EDIT
      const src = join(NODE_DIR, scope);
      if (existsSync(src)) {
        const dest = join(prodNodeModules, scope);
        mkdirSync(dest, { recursive: true });
        for (const entry of readdirSync(src, { withFileTypes: true })) {
          if (entry.isDirectory()) cpSync(join(src, entry.name), join(dest, entry.name), { recursive: true });
        }
      }
    }

    // 5. Create launcher scripts (.bat + .ps1) — see full script for templates
    // ... write RetroVault.bat and RetroVault.ps1 to appDir

    // 6. Generate NSIS script
    const nsisDir = join(DIST_DIR, 'nsis');
    mkdirSync(nsisDir, { recursive: true });
    const nsisScript = generateNsisScript();  // ← See full script
    writeFileSync(join(nsisDir, 'installer.nsi'), nsisScript);

    // Copy NSIS assets (icon, header, welcome bitmaps)
    // cpSync(...)

    // 7. Build installer
    execSync('makensis /V4 installer.nsi', { cwd: nsisDir, stdio: 'inherit' });
    console.log('✅ Installer built:', join(nsisDir, `${APP_NAME}_Setup.exe`));
  } catch (e) {
    console.error('❌ Build failed:', e.message);
    process.exit(1);
  }
}

function generateNsisScript() {
  return `; ${APP_NAME} NSIS Installer
!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"

Name "${APP_NAME}"
OutFile "${APP_NAME}_Setup.exe"
InstallDir "\$LOCALAPPDATA\\${APP_NAME}"
InstallDirRegKey HKCU "Software\\${APP_NAME}" "InstallDir"
RequestExecutionLevel user
ShowInstDetails show

!define MUI_ABORTWARNING
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"

!define MUI_WELCOMEFINISHPAGE_BITMAP "nsis-welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_BITMAP "nsis-header.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "nsis-header.bmp"

!define MUI_FINISHPAGE_RUN "\$INSTDIR\\${APP_NAME}.ps1"
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!define MUI_FINISHPAGE_RUN_PARAMETERS "-ExecutionPolicy Bypass"
!define MUI_FINISHPAGE_LINK "https://github.com/your/repo"
!define MUI_FINISHPAGE_LINK_TEXT "Visit on GitHub"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

Function .onInit
    ReadRegStr \$0 HKCU "Software\\${APP_NAME}" "InstallDir"
    StrCmp \$0 "" not_installed
    MessageBox MB_YESNO "${APP_NAME} is already installed. Reinstall?" IDYES not_installed
    Abort
not_installed:
FunctionEnd

Function .onInstSuccess
    WriteRegStr HKCU "Software\\${APP_NAME}" "InstallDir" "\$INSTDIR"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}" "DisplayName" "${APP_NAME}"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}" "UninstallString" "\$INSTDIR\\uninstall.exe"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}" "DisplayVersion" "1.0.0"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}" "Publisher" "Your Company"
    WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}" "URLInfoAbout" "https://github.com/your/repo"
    WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}" "NoModify" 1
    WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}" "NoRepair" 1
FunctionEnd

Section "${APP_NAME}" Sec${APP_NAME}
    SetOutPath "\$INSTDIR"
    File /r "${APP_NAME}\\*"

    CreateDirectory "\$SMPROGRAMS\\${APP_NAME}"
    CreateShortcut "\$SMPROGRAMS\\${APP_NAME}\\${APP_NAME}.lnk" "\$INSTDIR\\${APP_NAME}.ps1" "-ExecutionPolicy Bypass" "\$INSTDIR\\icons\\icon.ico" 0
    CreateShortcut "\$DESKTOP\\${APP_NAME}.lnk" "\$INSTDIR\\${APP_NAME}.ps1" "-ExecutionPolicy Bypass" "\$INSTDIR\\icons\\icon.ico" 0

    WriteUninstaller "\$INSTDIR\\uninstall.exe"
SectionEnd

Section "Uninstall"
    Delete "\$INSTDIR\\uninstall.exe"
    Delete "\$SMPROGRAMS\\${APP_NAME}\\${APP_NAME}.lnk"
    Delete "\$DESKTOP\\${APP_NAME}.lnk"
    RMDir /r "\$SMPROGRAMS\\${APP_NAME}"
    RMDir /r "\$INSTDIR"
    DeleteRegKey HKCU "Software\\${APP_NAME}"
    DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}"
SectionEnd

Function un.onUninstSuccess
    HideWindow
    MessageBox MB_OK "${APP_NAME} has been uninstalled."
FunctionEnd
`;
}

main();
```

---

## Pitfalls & Fixes

| Problem | Root Cause | Fix |
|---------|------------|-----|
| `makensis` not found | NSIS not in PATH | `winget install NSIS.NSIS`; restart shell |
| Recursive `dist/` copy blows up | Script copies `dist/` into itself | Exclude `dist/` folder when copying to NSIS staging area |
| Installer huge (>100 MB) | All `node_modules` copied (incl. dev deps) | Copy **only production deps** — maintain explicit allowlist |
| PowerShell script won't run | ExecutionPolicy blocks it | Shortcut args: `-ExecutionPolicy Bypass` |
| Database not found | `DATABASE_PATH` not set in launcher | Launcher must set `DATABASE_PATH=%APPDATA%\YourApp\db.sqlite` before starting server |
| NSIS icon error | `.ico` file invalid or missing | Generate proper `.ico` (multi-res: 16/32/48/256) via `sharp` or ImageMagick |
| "File not found" on install | NSIS runs from `nsis/` dir, paths are relative | Copy app folder to `nsis/YourApp/` before `makensis` |

---

## Lessons Learned

1. **Tauri is overkill for this** — spent 6+ hours fighting MSVC linker / Rust toolchain. Pure Node.js + NSIS took 30 min once the script was right.
2. **Explicit allowlist > exclusion** — maintaining a list of 20-30 production deps is faster than trying to exclude dev deps from 800+ packages.
3. **NSIS macros save pain** — `MUI2.nsh` handles welcome/dir/install/finish pages, uninstall, and registry automatically.
4. **`$LOCALAPPDATA` installs need no admin** — users can install without UAC prompt; perfect for personal apps.
5. **PowerShell launcher > batch** — supports toast notifications, better error handling, hidden window style.
6. **Test on clean VM** — installer works on dev machine but may miss dependencies (Visual C++ redist, WebView2). NSIS `webviewInstallMode: downloadBootstrapper` handles WebView2.

---

## Related Files in This Project

- `scripts/build-installer.mjs` — Full working implementation
- `scripts/generate-icons.mjs` — Generates all icon sizes + NSIS bitmaps from SVG
- `src-tauri/nsis/` — NSIS header/welcome bitmaps (150x57, 164x314)
- `dist/nsis/RetroVault_Setup.exe` — Example output (33 MB)

---

## Customization Checklist

When adapting to a new project, change:
- [ ] `APP_NAME` / `APP_ID` in build script
- [ ] Production `node_modules` allowlist
- [ ] Scoped package copying (`@your-scopes`)
- [ ] Launcher `DATABASE_PATH` and any other env vars
- [ ] NSIS script: display name, publisher, GitHub URL
- [ ] Icons: `src-tauri/icons/icon.ico` (multi-res), NSIS header/welcome BMPs
- [ ] Package.json: add `build:win` script pointing to the build script