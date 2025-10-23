# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Chrome extension for real-time context window management using LLMs. Built with WXT, React, TypeScript, UnoCSS.

## Commands

```bash
pnpm dev              # Dev with hot reload
pnpm build            # Build → .output/chrome-mv3/
pnpm test             # Vitest unit tests
pnpm e2e              # Playwright E2E (after build)
pnpm ladle            # Component dev server
```

Load extension: `chrome://extensions` → Enable dev mode → Load unpacked → `.output/chrome-mv3/`

## Architecture

**Stack**: WXT (Vite) + React 19 + UnoCSS + Zustand + Headless UI
