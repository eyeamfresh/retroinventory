#!/usr/bin/env node
/**
 * Build the RadStash Android APK without losing web-only source directories.
 *
 * Server-only routes are copied to a temporary backup, removed for the static
 * export, and restored in a `finally` block whether the build passes or fails.
 * `next.config.ts` is restored the same way.
 */

import { execSync } from "child_process"
import { existsSync, mkdirSync, cpSync } from "fs"
import { join } from "path"
import { rm } from "fs/promises"

const ROOT = process.cwd()
const APP_DIR = join(ROOT, "src", "app")
const BACKUP_DIR = join(ROOT, "backups", "android-build")
const CONFIG_BACKUP = join(ROOT, "next.config.ts.bak")
const OUT_DIR = join(ROOT, "out")
const ANDROID_ASSETS = join(ROOT, "android", "app", "src", "main", "assets")

// Account is client-rendered and belongs in the APK. Only server-only routes
// are excluded from the static export.
const MOVED = [
  [join(APP_DIR, "api"), join(BACKUP_DIR, "api")],
  [join(APP_DIR, "(auth)"), join(BACKUP_DIR, "auth")],
  [join(APP_DIR, "(app)", "users"), join(BACKUP_DIR, "users")],
  [join(APP_DIR, "contact"), join(BACKUP_DIR, "contact")],
]

const backedUp = new Set()

function run(cmd, opts = {}) {
  console.log(`$ ${cmd}`)
  execSync(cmd, {
    stdio: "inherit",
    cwd: opts.cwd || ROOT,
    env: {
      ...process.env,
      ANDROID_HOME: "C:\\Users\\eyeamfresh\\AppData\\Local\\Android\\Sdk",
      JAVA_HOME: "C:\\Program Files\\Eclipse Adoptium\\jdk-21.0.13.9-hotspot",
    },
  })
}

function restoreConfig() {
  if (!existsSync(CONFIG_BACKUP)) return
  execSync(`copy next.config.ts.bak next.config.ts && del next.config.ts.bak`, {
    stdio: "inherit",
    cwd: ROOT,
    shell: true,
  })
}

async function restoreSources() {
  for (const [src, dst] of MOVED) {
    if (!backedUp.has(src) || !existsSync(dst)) continue
    console.log(`Restoring ${src}...`)
    cpSync(dst, src, { recursive: true })
    await rm(dst, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
    backedUp.delete(src)
  }
}

async function main() {
  let failed = false

  try {
    mkdirSync(BACKUP_DIR, { recursive: true })

    // Copy before deleting. A route is only removed after its backup exists.
    for (const [src, dst] of MOVED) {
      if (!existsSync(src)) continue
      if (existsSync(dst)) {
        await rm(dst, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
      }
      console.log(`Backing up ${src}...`)
      cpSync(src, dst, { recursive: true })
      if (!existsSync(dst)) throw new Error(`Backup failed for ${src}`)
      backedUp.add(src)
    }

    for (const [src] of MOVED) {
      if (backedUp.has(src)) {
        await rm(src, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
      }
    }

    console.log("Swapping to static Next.js config...")
    execSync(
      `copy next.config.ts next.config.ts.bak && copy next-static.config.ts next.config.ts`,
      { stdio: "inherit", cwd: ROOT, shell: true },
    )

    console.log("Building static export...")
    run("npx next build")

    console.log("Copying static output to Android assets...")
    if (existsSync(ANDROID_ASSETS)) {
      await rm(ANDROID_ASSETS, { recursive: true, force: true })
    }
    mkdirSync(ANDROID_ASSETS, { recursive: true })
    try {
      run(`robocopy "${OUT_DIR}" "${ANDROID_ASSETS}" /E /NJH /NJS /NDL /NC`)
    } catch (error) {
      // Robocopy returns 1-7 for successful copies.
      if ((error?.status ?? 0) > 7) throw error
    }

    console.log("Syncing Capacitor...")
    run("npx cap sync android")

    console.log("Building Android APK...")
    const gradlew = join(ROOT, "android", "gradlew.bat")
    run(`"${gradlew}" assembleDebug`, { cwd: join(ROOT, "android") })

    console.log("\nBuild complete!")
    console.log("APK: android/app/build/outputs/apk/debug/app-debug.apk")
  } catch (error) {
    failed = true
    console.error("Build failed:", error instanceof Error ? error.message : error)
  } finally {
    try {
      restoreConfig()
    } catch (error) {
      failed = true
      console.error("Could not restore next.config.ts:", error)
    }

    try {
      await restoreSources()
    } catch (error) {
      failed = true
      console.error("Could not restore source directories:", error)
    }
  }

  if (failed || backedUp.size > 0) {
    if (backedUp.size > 0) {
      console.error(`Unrestored backups remain in ${BACKUP_DIR}`)
    }
    process.exitCode = 1
  }
}

main()
