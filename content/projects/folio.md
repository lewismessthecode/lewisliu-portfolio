---
title: "Folio"
description: "A local reading library for saved X Articles."
tags: ["macOS", "Reading", "Local-first"]
github: "https://github.com/lewismessthecode/folio-reader"
order: 4
featuredOrder: 4
image: "/projects/folio.webp"
year: 2026
status: "Preview"
role: "Creator"
highlights:
  - "Chrome extension imports confirmed X Articles from bookmarks without opening or refreshing X tabs."
  - "Articles and images are stored as local Markdown that also opens in Obsidian or Cursor."
  - "Browse by topic and reading status, with ratings and annotations."
  - "Optional bring-your-own-key AI drafts topic notes and cards for review before saving."
media:
  - src: "/projects/folio.webp"
    alt: "Folio library listing articles, topics, ratings, and reading status"
    kind: image
---

## Problem

Saved X Articles are easy to collect and hard to read later. They live in a bookmark list, not in a library that can be annotated, searched, or opened with local tools.

## Decisions

- Import confirmed X Articles from bookmarks in the background through a Chrome extension. Short posts, videos, and unconfirmed items are skipped.
- Store articles and images as ordinary Markdown on the computer, so the same folder opens in Obsidian or Cursor.
- Keep import and reading usable without an AI API key. Optional organization uses the user's own model key, encrypted in the system's secure storage, and shows drafts for review before saving.
- Treat X's web interface as an unstable source. Conversion may not preserve every format, link, or embedded item.

## Architecture

Folio is a macOS Apple Silicon preview built with TypeScript, Electron, and React. The library is a folder of Markdown files and local image assets. Settings live in `~/Library/Application Support/Folio`.

The extension uses the X session in a chosen Chrome profile, keeps cookies and CSRF values inside Chrome, and pairs with Folio on a random local port. Bookmark removal happens only after the user chooses it and the connected X account matches the library.

## Results

- Shipped a local reading library with topic and status browsing, ratings, annotations, and English and Chinese UI with light, dark, and system themes.
- Source is Apache-2.0 licensed at [github.com/lewismessthecode/folio-reader](https://github.com/lewismessthecode/folio-reader).
- The current build is an unsigned, unnotarized Apple Silicon preview that runs from source or a packaged zip.

## Next

Image recovery and bookmark removal have been tested with simulated X responses, not yet against a real account. Broader packaging and signing are still open.
