# Lewis Liu · Lewis 2000

My portfolio, presented as a Windows 2000 Classic–style desktop: **Lewis 2000 Professional, Built on 1997 Technology**. Built with Astro 6 and React 19.

The portfolio itself is a circa-2000 personal home page served inside Internet Explorer. It is rendered on the server, so it stays crawlable.

## What's on the machine

| Program | Notes |
| :-- | :-- |
| **Internet Explorer** | Opens on the portfolio home page (`lewis://home`). Also shows per-project pages, Lewis Search, and a GitHub repo/profile viewer (via the GitHub API, since github.com can't be framed). |
| **QQ2008** | Login → buddy panel → one chat window per buddy. The real 105 classic emoticons, font styles, 窗口抖动 (nudge), unread tray flashing, QQ Show, sun/moon/star levels, an editable 个性签名, and a 资料卡 when you hover an avatar. Drag the panel to a screen edge to dock it. Scripted friends live in `src/lib/qq-bot.ts`. |
| **QQ空间 / QQ农场 / 抢车位** | A 2008-style Qzone (feed, guestbook, visitors) with an original farm (plant, water, harvest, steal) and parking game sharing a coin balance. |
| **TTPlayer 千千静听** | YouTube-backed classics plus local files. Keeps playing with the window closed. |
| **Solitaire** | Klondike with original card art: draw one/three, standard or Vegas scoring, undo, drag-and-drop, double-click (or tap) to send cards home. |
| **Minesweeper / Snake / Blocks** | Classic rules in Win2000 chrome. Best scores are saved locally. |
| **Command Prompt** | `DIR`, `CD`, `TYPE`, `MD`, `DEL`, `START`, plus `ABOUT`, `PROJECTS`, `SKILLS`, `CONTACT`. `/terminal?cmd=…` opens it and runs the command. |
| **Notepad, WordPad, Explorer, Control Panel** | Notepad is multi-instance, with Find/Replace/Go To, a font dialog, a status bar and an unsaved-changes prompt. WordPad shows the bilingual résumé. Explorer has copy/cut/paste, F2 rename, Create Shortcut, a Folders pane, and an About Lewis 2000 dialog. |
| **Calculator, Paint** | Win2000-style calculator; MS Paint-style editor that saves PNGs into the virtual file system. |

The shell also includes:

- **Boot and shutdown:** a power button (first visit per session) → BIOS POST dated 1997 → loader → the Lewis 2000 Professional splash → an original synthesized startup theme. Shutdown runs through the Win2000-style dialog, "Saving your settings…", and "It is now safe to turn off your computer".
- **Recycle Bin:** deleted files go to the bin; they can be restored or emptied, and Shift+Delete skips the bin.
- **Files:** Ctrl+C/X/V everywhere (desktop and Explorer), F2 rename, Create Shortcut, and “副本” naming on copy.
- **Prank:** every fifth visit a 2000s virus storm of popup dialogs appears. Two OK clicks dismiss boxes, the third turns into the way out; a tray icon and Display Properties ▸ Effects can switch it off.
- **Window behaviour:** classic outline dragging and minimize/restore zoom animations.
- **Desktop:** desktop icons with marquee select, rename and drag-to-arrange.
- **Start menu:** cascading submenus.
- **Extras:** a QQ desktop pet and screen savers.

## Layout

```
src/
  os/                 the operating system
    theme/            Win2000 design tokens, controls, chrome (classic.css, shell.css)
    icons/            procedural pixel-art icons (painter → crisp SVG data URIs)
    wm/               window manager store (zustand) + Window / WindowLayer
    fs/               virtual file system (static tree from content + user overlay in localStorage)
    shell/            desktop icons, taskbar, Start menu, boot/power, screen savers, pet
    ui/               Menu/MenuBar, Tabs, Markdown
    kernel.ts         OS services exposed to apps (launch, openPath, msgBox, sound)
    LewisOS.tsx       root island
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
| `npm test` | Unit tests: window manager (incl. docking), file system (incl. Recycle Bin), Command Prompt, Solitaire rules, icons, QQ bot |
| `npm run build` | Build the static site into `./dist/` |
| `npx tsc --noEmit` | Type-check |

## Assets and licences

- **Fonts:** UI uses the system Tahoma (Verdana / 微软雅黑 / 苹方 fallbacks). Fusion Pixel 12px (SIL OFL 1.1) is kept for text-mode screens.
- **Icons, sounds and startup theme, splash, playing cards:** all original. Drawn or synthesized in code.
- **QQ2008 skin bitmaps:** see `public/qq/NOTICE.txt`. These are the original client's skin images (© Tencent), used here for a non-commercial nostalgic portfolio.
