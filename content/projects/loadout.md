---
title: "Loadout"
description: "A local manager for agent skills on macOS."
tags: ["macOS", "Agent skills", "Local-first"]
github: "https://github.com/lewismessthecode/loadout"
order: 3
featuredOrder: 3
image: "/projects/loadout.webp"
year: 2026
status: "Shipped"
role: "Creator"
highlights:
  - "One deduplicated list of skills from ~/.agents, Claude Code, Codex, Cursor, Gemini, and OpenCode."
  - "In-app install, update, and delete, with backups before updates and deletes sent to the Trash."
  - "Usage heatmap from agent session logs that stores only skill, agent, and day."
  - "Universal v0.2.1 build for Apple silicon and Intel Macs."
media:
  - src: "/projects/loadout.webp"
    alt: "Loadout skill list with agents, sources, install dates, and a usage heatmap"
    kind: image
---

## Problem

Agent skills pile up in separate folders. Claude Code, Codex, Cursor, OpenCode, Gemini, and the shared `~/.agents` directory each keep their own copy, plugins add more, and after a few months it is hard to see which skills are actually used.

## Decisions

- Scan those folders, follow symlinks, and show a linked skill once with every install location. Broken links are skipped.
- Keep the skill list, tags, and usage history on the Mac. Network requests start only when installing skills, checking for updates, or applying an update.
- Count usage from session logs the agents already write. Store only the skill name, the agent, and the day. Never copy prompts or replies.
- Limit file access to the user's home folder. Loadout does not ask for Full Disk Access, Automation, Accessibility, or Screen Recording.
- Ship a universal macOS build. The current public release is signed ad hoc and is not notarized.

## Architecture

Tauri 2 and Rust handle the scanner, the skill-folder watch, the log parsers, and the SQLite index. React, Vite, Tailwind, and TanStack Query handle the UI.

Usage parsing currently covers Claude Code, Codex, and Cursor. One skill counts at most once per session file per day. Counts are a lower bound: an agent that never reads a skill file, or logs in a format Loadout does not know, shows zero. No recent record means Loadout has not observed a use in the available logs; it does not prove the skill is unused.

Install runs `npx skills add`. Updates apply only to an unambiguous shared installation under `~/.agents/skills`, after a backup of the previous directory.

## Results

- Released v0.2.1 as `Loadout_0.2.1_universal.dmg` for Apple silicon and Intel, requiring macOS 12 or later.
- Delivered English and Chinese UI with light, dark, and system themes.
- Source is MIT licensed at [github.com/lewismessthecode/loadout](https://github.com/lewismessthecode/loadout).

## Next

Notarization still needs a paid Apple Developer account. Until then, a browser download may need the quarantine flag cleared before first launch.
