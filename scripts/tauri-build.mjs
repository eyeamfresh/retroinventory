#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PROJECT_ROOT = resolve(process.cwd());
const TAURI_DIR = join(PROJECT_ROOT, 'src-tauri');
const NEXT_STANDALONE = join(PROJECT_ROOT, '.next', 'standalone');
const TAURI_RESOURCES = join(TAURI_DIR, 'resources');
const TAURI_APP_RESOURCES = join(TAURI_RESOURCES, 'app');

console.log('🔨 Building RetroVault for Tauri...');

try {
    console.log('📦 Building Next.js standalone...');
    process.env.TAURI = 'true';
    execSync('npm run build', { cwd: PROJECT_ROOT, stdio: 'inherit', env: { ...process.env, TAURI: 'true' } });

    console.log('📁 Preparing Tauri resources...');
    if (existsSync(TAURI_APP_RESOURCES)) {
        rmSync(TAURI_APP_RESOURCES, { recursive: true, force: true });
    }
    mkdirSync(TAURI_APP_RESOURCES, { recursive: true });

    if (!existsSync(NEXT_STANDALONE)) {
        throw new Error('Next.js standalone build not found at .next/standalone');
    }

    cpSync(NEXT_STANDALONE, TAURI_APP_RESOURCES, { recursive: true });

    const publicDir = join(PROJECT_ROOT, 'public');
    const targetPublic = join(TAURI_APP_RESOURCES, 'public');
    if (existsSync(publicDir)) {
        cpSync(publicDir, targetPublic, { recursive: true });
    }

    const nodeModulesStandalone = join(NEXT_STANDALONE, 'node_modules');
    const targetNodeModules = join(TAURI_APP_RESOURCES, 'node_modules');
    if (existsSync(nodeModulesStandalone)) {
        cpSync(nodeModulesStandalone, targetNodeModules, { recursive: true });
    }

    console.log('🦀 Building Tauri app...');
    execSync('cargo build --release', { cwd: TAURI_DIR, stdio: 'inherit' });

    console.log('✅ Build complete!');
    console.log(`📦 Executable: ${join(TAURI_DIR, 'target', 'release', 'retrovault.exe')}`);
} catch (error) {
    console.error('❌ Build failed:', error.message);
    process.exit(1);
}