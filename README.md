# Lewis Liu · Lewis98

My portfolio, presented as a pixel-accurate Windows 98–style desktop. Built with Astro 6 and React 19.

The portfolio itself is a circa-2000 personal home page served inside Internet Explorer. It is rendered on the server, so it stays crawlable.

## What's on the machine

| Program | Notes |
| :-- | :-- |
| **Internet Explorer** | Opens on the portfolio home page (`lewis://home`). Also shows per-project pages, Lewis Search, and a GitHub repo/profile viewer (via the GitHub API, since github.com can't be framed). |
| **QQ2008** | Login → buddy panel → one chat window per buddy. Emoticons, font styles, 窗口抖动 (nudge), unread tray flashing, QQ Show. Scripted friends live in `src/lib/qq-bot.ts`. |
| **TTPlayer 千千静听** | YouTube-backed classics plus local files. Keeps playing with the window closed. |
| **Ship It! Pinball** | An original table: F-I-X rollover lanes, project stand-up targets, a DEPLOY saucer, multiball, ball save, tilt, and promotions from Intern to Staff Engineer. Physics by planck.js. |
| **Minesweeper / Snake / Blocks** | Win98-style rules and chrome. Best scores are saved locally. |
| **MS-DOS Prompt** | `DIR`, `CD`, `TYPE`, `MD`, `DEL`, `START`, plus `ABOUT`, `PROJECTS`, `SKILLS`, `CONTACT`. `/terminal?cmd=…` opens it and runs the command. |
| **Notepad, WordPad, Explorer, Control Panel** | Notepad is multi-instance. WordPad shows the bilingual résumé. Display Properties covers wallpaper, patterns, colour schemes, screen savers and effects. |

The shell also includes:

- **Boot and shutdown:** a BIOS POST screen and an original splash, and on shutdown the "It's now safe to turn off your computer" screen.
- **Window behaviour:** Win98-style outline dragging and minimize/restore zoom animations.
- **Desktop:** desktop icons with marquee select, rename and drag-to-arrange.
- **Start menu:** cascading submenus.
- **Extras:** a QQ desktop pet and screen savers.

## Layout

```
src/
  os/                 the operating system
    theme/            Win98 design tokens, controls, chrome (win98.css, shell.css)
    icons/            procedural pixel-art icons (painter → crisp SVG data URIs)
    wm/               window manager store (zustand) + Window / WindowLayer
    fs/               virtual file system (static tree from content + user overlay in localStorage)
    shell/            desktop icons, taskbar, Start menu, boot/power, screen savers, pet
    ui/               Menu/MenuBar, Tabs, Markdown
    kernel.ts         OS services exposed to apps (launch, openPath, msgBox, sound)
    Lewis98.tsx       root island
    Site.astro        page shell
  apps/<app>/         one folder per program; registry.ts lists them all
  lib/                content, QQ dialogue, TTPlayer engine, GitHub viewer
content/              projects, posts, notes (Astro content collections)
```

Adding a program means adding a folder under `src/apps/` and an entry in `src/apps/registry.ts`. Every app receives `{ win, active }` and uses `useOs()` for system services.

## Commands

| Command | Action |
| :-- | :-- |
| `npm run dev` | Start the dev server (`localhost:4321`) |
| `npm test` | Unit tests: window manager, file system, DOS, pinball physics, icons, QQ bot |
| `npm run build` | Build the static site into `./dist/` |
| `npx tsc --noEmit` | Type-check |

## Assets and licences

- **UI font:** Fusion Pixel 12px (SIL OFL 1.1).
- **Icons, sounds, splash, pinball table:** all original. Drawn or synthesized in code.
- **QQ2008 skin bitmaps:** see `public/qq/NOTICE.txt`. These are the original client's skin images (© Tencent), used here for a non-commercial nostalgic portfolio.
