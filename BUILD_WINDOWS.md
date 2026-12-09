# Building RetroVault for Windows

## Prerequisites

1. **Rust** (via rustup)
2. **Node.js** 20+ 
3. **Visual Studio Build Tools 2022** with "Desktop development with C++" workload

## Quick Build

```bash
# 1. Install dependencies
npm install

# 2. Generate icons
npm run tauri:icon

# 3. Build Next.js standalone + Tauri app (creates NSIS installer)
npm run tauri:build:nsis

# The installer will be at:
# src-tauri/target/release/bundle/nsis/RetroVault_Setup.exe
```

## Build Commands

| Command | Description |
|---------|-------------|
| `npm run tauri:dev` | Run in development mode |
| `npm run tauri:build` | Build Next.js + copy to Tauri resources |
| `npm run tauri:build:nsis` | Full build + NSIS installer |
| `npm run tauri:build:msi` | Full build + MSI installer (requires WiX) |
| `npm run tauri:icon` | Generate all icon sizes from SVG |
| `npm run tauri:setup` | One-time setup (icons + cargo fetch) |

## Output

- **NSIS Installer**: `src-tauri/target/release/bundle/nsis/RetroVault_Setup.exe`
- **Portable Executable**: `src-tauri/target/release/retrovault.exe`

## Distribution

The NSIS installer:
- Installs to `%LOCALAPPDATA%\RetroVault` (no admin required)
- Creates Start Menu & Desktop shortcuts
- Registers in Windows "Add/Remove Programs"
- Includes WebView2 bootstrapper (downloads on first run if needed)
- **Fully offline** - no internet required after install

## Database

The SQLite database is stored at:
- `%APPDATA%\retrovault\collectibles.db` (main database)
- `%APPDATA%\retrovault\collectibles\{userId}.db` (per-user collectibles)

## Architecture

```
RetroVault.exe (Tauri/Rust)
├── Embedded WebView2 (system)
├── Next.js Standalone Server (Node.js embedded)
│   ├── API Routes
│   ├── React Frontend
│   └── SQLite (node:sqlite sync)
└── Data Directory (%APPDATA%\retrovault\)
    ├── collectibles.db
    └── collectibles\{userId}.db
```

## Future Sync Feature

The app is designed for offline-first. When you add sync:
1. Add a "Sync" button in Settings
2. Call `/api/collectibles/sync` endpoint
3. Push/pull to your cloud backend
4. Conflict resolution via timestamps

No code changes needed in the installer - just add the sync API route.