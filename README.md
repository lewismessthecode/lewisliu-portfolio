# Lewis Liu · Lewis 2000

Open the homepage to see a Blender-modeled PC. Drag to orbit the desk, then press Enter, click the curved CRT, or press either power button to open the original desktop. The keycaps and mouse buttons travel separately and make distinct switch sounds. The startup chime is synthesized; add a recording you have permission to use as `public/boot/startup.mp3` to override it.

The homepage holds on a plain background until the first live frame is ready. Enter still works while the scene loads; reduced-motion settings or a model-load failure use the static controls instead. The keyboard sound picker saves a local preference. The seven switch profiles use [credited Mechvibes samples](public/entry/switches/README.md); mouse clicks are synthesized. To rebuild the assets:

```sh
PC_RES_MULTIPLIER=2 PC_SAVE_SCENE=1 blender -b -t 8 -P scripts/render-retro-pc.py
PC_GLB=1 PC_SKIP_BEAUTY=1 blender -b -t 8 -P scripts/render-retro-pc.py
```

The script writes to `/tmp/lewis-pc` by default. Convert `retro-pc.png` to `public/entry/retro-pc.webp`, copy `retro-room.glb` into `public/entry/`, and copy `hotspots.json` into `src/os/entry/`. The coordinates are for the static preview only; the live scene raycasts against the mesh.

Interaction references: [Henry Heffernan’s CRT portfolio](https://github.com/henryjeff/portfolio-website) for entering a portfolio through a physical computer, and [Bruno Simon’s camera code](https://github.com/brunosimon/folio-2019/blob/master/src/javascript/Camera.js) for the distinction between direct control and an eased camera. The scene and controls here are original to Lewis 2000.

My portfolio is presented as a Windows 2000 Classic–style desktop: **Lewis 2000 Professional, Built on 1997 Technology**. Built with Astro 6 and React 19.

The portfolio itself is a circa-2000 personal home page served inside Internet Explorer. It is rendered on the server, so it stays crawlable.

The live room adds a coffee mug, spinning globe, red-and-white collectible ball, and cash bundles. Drag to look past the tower at the framed pixel-art Anthony jersey. The pixel-sampled *Recovery* jewel case rests on the desk. See the [desk prop credits](public/entry/props/README.md).

## Period references

- [QQ空间 5.0, 2008 screenshot walkthrough](https://www.qudong.com/article/20928.html): wide skin, framed tab strip, and bordered translucent modules.
- [Wen, Kow & Chen, *Online Games and Family Ties*, 2011, Fig. 1–2](https://dl.ifip.org/db/conf/interact/interact2011-3/WenKC11.pdf#page=4): original QQ Farm in use, with its right-side friends panel, circular tool dock, and message board. Figure 1 is from the 2011 study, not a verified day-one screenshot.

These are visual references, not source assets. The re-creations use original art and local simulation. The Mole Manor listing is a closed-gate preview, not a playable re-creation.

## What's on the machine

| Program | Notes |
| :-- | :-- |
| **Internet Explorer** | Opens on the portfolio home page (`lewis://home`). Also shows per-project pages, Lewis Search, and a GitHub repo/profile viewer (via the GitHub API, since github.com can't be framed). |
| **QQ2008** | Login → buddy panel → one chat window per buddy. The real 105 classic emoticons, font styles, 窗口抖动 (nudge), unread tray flashing, QQ Show, sun/moon/star levels, an editable 个性签名, and a 资料卡 when you hover an avatar. On desktop, the buddy list starts docked at the top. Hover the edge to open it, or drag its title bar to undock. On phones it stays visible. Scripted friends live in `src/lib/qq-bot.ts`. |
| **QQ空间 / QQ农场 / 抢车位** | A 2008-style Qzone (feed, guestbook, visitors) with an original farm (plant, water, harvest, steal) and parking game sharing a coin balance. |
| **TTPlayer 千千静听** | YouTube-backed classics plus local files. Keeps playing with the window closed. |
| **Solitaire** | Klondike with original card art: draw one/three, standard or Vegas scoring, undo, drag-and-drop, double-click (or tap) to send cards home. |
| **Minesweeper / Snake / Blocks** | Classic rules in Win2000 chrome. Best scores are saved locally. |
| **Command Prompt** | `DIR`, `CD`, `TYPE`, `MD`, `DEL`, `START`, plus `ABOUT`, `PROJECTS`, `SKILLS`, `CONTACT`. `/terminal?cmd=…` opens it and runs the command. |
| **Notepad, WordPad, Explorer, Control Panel** | Notepad is multi-instance, with Find/Replace/Go To, a font dialog, a status bar and an unsaved-changes prompt. WordPad shows the bilingual résumé. Explorer has copy/cut/paste, F2 rename, Create Shortcut, a Folders pane, and an About Lewis 2000 dialog. |
| **Calculator, Paint** | Win2000-style calculator; MS Paint-style editor that saves PNGs into the virtual file system. |

The shell also includes:

- **Boot and shutdown:** the 3D PC opens the desktop on the homepage; restarting from Start shows the Lewis 2000 Professional splash and original synthesized startup theme. Shutdown runs through the Win2000-style dialog, "Saving your settings…", and "It is now safe to turn off your computer".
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
