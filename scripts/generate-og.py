#!/usr/bin/env python3
"""Build 1200x630 Open Graph images for the homepage and each project."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "og"
OUT.mkdir(parents=True, exist_ok=True)

WIDTH, HEIGHT = 1200, 630
FONT_BOLD = "/usr/share/fonts/truetype/macos/Inter-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/macos/Inter-Regular.ttf"


def cover(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    target_w, target_h = size
    scale = max(target_w / image.width, target_h / image.height)
    resized = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.LANCZOS)
    left = (resized.width - target_w) // 2
    top = (resized.height - target_h) // 2
    return resized.crop((left, top, left + target_w, top + target_h))


def save(image: Image.Image, name: str) -> None:
    image.convert("RGB").save(OUT / name, "WEBP", quality=86, method=6)


def home_card() -> None:
    room = Image.open(ROOT / "public" / "entry" / "retro-pc.webp").convert("RGB")
    canvas = cover(room, (WIDTH, HEIGHT))
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (12, 16, 22, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rectangle((0, HEIGHT - 168, WIDTH, HEIGHT), fill=(12, 16, 22, 188))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay)
    draw = ImageDraw.Draw(canvas)
    draw.text((48, HEIGHT - 132), "Lewis Liu", font=ImageFont.truetype(FONT_BOLD, 54), fill="#f4efe4")
    draw.text((48, HEIGHT - 68), "Software & AI Product Engineer  ·  Lewis 2000", font=ImageFont.truetype(FONT_REG, 26), fill="#d5cbb8")
    save(canvas, "home.webp")


def project_card(slug: str, title: str, blurb: str, shot: Path | None) -> None:
    canvas = Image.new("RGB", (WIDTH, HEIGHT), "#1b2430")
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, 18, HEIGHT), fill="#3a6ea5")
    if shot and shot.exists():
        photo = cover(Image.open(shot).convert("RGB"), (560, 470))
        canvas.paste(photo, (600, 80))
        draw.rectangle((598, 78, 1162, 552), outline="#d7c7a4", width=3)
    draw.text((56, 88), "Lewis Liu", font=ImageFont.truetype(FONT_REG, 24), fill="#9eb6d4")
    draw.text((56, 150), title, font=ImageFont.truetype(FONT_BOLD, 52), fill="#f7f1e6")
    # Wrap the short description so it stays inside the left column.
    words = blurb.split()
    lines: list[str] = []
    current = ""
    font = ImageFont.truetype(FONT_REG, 26)
    for word in words:
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=font) <= 500:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    y = 250
    for line in lines[:5]:
        draw.text((56, y), line, font=font, fill="#d5cbb8")
        y += 38
    draw.text((56, 540), "lewisliu.space", font=ImageFont.truetype(FONT_REG, 22), fill="#8aa0b8")
    save(canvas, f"{slug}.webp")


PROJECTS = [
    ("bioinfoflow", "BioinfoFlow", "A local agent workspace for bioinformatics workflows.", "bioinfoflow.webp"),
    ("binna", "Binna", "An open-source native landscape iPhone dashboard for Tesla owners.", "binna.webp"),
    ("loadout", "Loadout", "A local manager for agent skills on macOS.", "loadout.webp"),
    ("folio", "Folio", "A local reading library for saved X Articles.", "folio.webp"),
    ("claude-code-bible", "Claude Code Bible", "An architectural analysis of Claude Code's agent system.", None),
    ("deepseek-thinking-ui", "DeepSeek Thinking UI", "A Streamlit chat interface for DeepSeek through Ollama.", None),
    ("a-share-sector-alpha-hunter", "A-Share Sector Alpha Hunter", "A-share market hotspots and potential catch-up stocks in real-time.", None),
    ("jotion", "Jotion", "A Notion clone with real-time editing and collaboration.", None),
    ("unicode-variation-selector-tool", "Unicode Variation Selector Tool", "Hide messages in plain sight using Unicode variation selectors.", None),
]


if __name__ == "__main__":
    home_card()
    for slug, title, blurb, image in PROJECTS:
        shot = ROOT / "public" / "projects" / image if image else None
        project_card(slug, title, blurb, shot)
    print(f"wrote {len(list(OUT.glob('*.webp')))} images to {OUT}")
