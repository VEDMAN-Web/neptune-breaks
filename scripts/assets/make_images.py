"""
Builds the demo pictures for the site: card fronts, backs and graded slabs for every catalog
listing, sealed boxes, show covers and a few page backdrops.

The cards are original designs made here: made-up players and set names, laid over free
Unsplash sports photos (Unsplash licence, no attribution needed). No real players, teams'
logos or card brands appear.

Usage: python3 scripts/assets/make_images.py <folder with the downloaded photos>
Needs: pip install playwright pillow, and Google Chrome.
"""
import asyncio, base64, json, re, sys
from pathlib import Path
from playwright.async_api import async_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PHOTOS = Path(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/nb-assets/raw')
OUT = ROOT / 'public' / 'img'
FONT = (ROOT / 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').as_uri()
CAT = json.loads((Path(__file__).parent / 'catalog.json').read_text())

def slug(l):
    return re.sub(r'[^a-z0-9]+', '-', f"{l['year']} {l['set']} {l['player']} {l['grade']}".lower()).strip('-')

def photo(name):
    return 'data:image/jpeg;base64,' + base64.b64encode((PHOTOS / f'{name}.jpg').read_bytes()).decode()

FOILS = {
    'base': 'linear-gradient(135deg,#ffffff 0%,#e9ecf5 100%)',
    'silver': 'conic-gradient(from 210deg,#f4f6fb,#c9d2e3,#ffffff,#b9c4d9,#f4f6fb,#d8e0ee,#f4f6fb)',
    'gold': 'conic-gradient(from 210deg,#fff3c4,#f0b23e,#fff8dc,#d9961f,#ffe29a,#c98a12,#fff3c4)',
    'green': 'conic-gradient(from 210deg,#d8ffe9,#18a999,#e9fff4,#0b8a6f,#c8f1e6,#0a6458,#d8ffe9)',
}
HEAD = f"""<meta charset="utf-8"><style>
@font-face {{ font-family: Inter; src: url('{FONT}') format('woff2'); font-weight: 100 900; }}
* {{ box-sizing: border-box; margin: 0; }} body {{ font-family: Inter, sans-serif; background: transparent; }}
</style>"""

def front_html(l, w=600, h=840):
    foil = FOILS[l['parallel']]
    serial = f'<div style="position:absolute;right:28px;top:96px;background:rgba(0,0,0,.55);color:#fff;font-weight:800;font-size:22px;padding:4px 12px;border-radius:8px;letter-spacing:.04em">{l["serial"]}</div>' if l['serial'] else ''
    rc = '<div style="position:absolute;left:28px;top:96px;width:64px;height:64px;border-radius:50%;background:#fff;color:#111;display:grid;place-items:center;font-weight:900;font-size:24px;box-shadow:0 4px 14px rgba(0,0,0,.35)">RC</div>' if l['rookie'] else ''
    return f"""{HEAD}<div style="width:{w}px;height:{h}px;border-radius:28px;padding:18px;background:{foil};position:relative;overflow:hidden">
<div style="position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.55) 45%,transparent 60%);mix-blend-mode:overlay"></div>
<div style="position:relative;width:100%;height:100%;border-radius:16px;overflow:hidden;background:#222">
  <img src="{photo(l['photo'])}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%">
  <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,transparent 22%,transparent 58%,rgba(0,0,0,.55) 100%)"></div>
  <div style="position:absolute;left:24px;top:22px;color:#fff;font-weight:900;font-size:30px;letter-spacing:.12em;text-shadow:0 2px 8px rgba(0,0,0,.4)">{l['set'].upper()}</div>
  <div style="position:absolute;right:24px;top:26px;color:#fff;font-weight:700;font-size:22px;opacity:.9">'{str(l['year'])[2:]}</div>
  {rc}{serial}
  <div style="position:absolute;left:0;right:0;bottom:0;height:170px;background:linear-gradient(100deg,{l['color']} 0%,{l['color']} 62%,rgba(255,255,255,.0) 62.2%)"></div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:170px;clip-path:polygon(62% 0,100% 0,100% 100%,52% 100%);background:{foil};opacity:.92"></div>
  <div style="position:absolute;left:28px;bottom:66px;color:#fff;font-weight:900;font-size:36px;line-height:1;letter-spacing:-.01em;text-transform:uppercase;max-width:56%">{l['player']}</div>
  <div style="position:absolute;left:28px;bottom:30px;color:rgba(255,255,255,.88);font-weight:700;font-size:20px;letter-spacing:.14em;text-transform:uppercase">{l['team']} · {l['sport']}</div>
</div></div>"""

def back_html(l, w=600, h=840):
    rows = ''.join(f'<tr><td style="padding:6px 8px">{l["year"] - i}</td><td>{12 + (l["no"] * (i + 3)) % 17}</td><td>{(l["no"] * (i + 7)) % 41 + 8}</td><td>{((l["no"] * (i + 2)) % 9) + 1}</td><td>.{(l["no"] * 37 + i * 91) % 400 + 200}</td></tr>' for i in range(4))
    return f"""{HEAD}<div style="width:{w}px;height:{h}px;border-radius:28px;padding:18px;background:{l['color']};position:relative;overflow:hidden">
<div style="width:100%;height:100%;border-radius:16px;background:#f7f5ef;padding:30px;display:flex;flex-direction:column;gap:18px;color:#1d1d1d">
  <div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="font-weight:900;font-size:34px;text-transform:uppercase;line-height:1.05">{l['player']}</div><div style="width:84px;height:84px;border-radius:50%;background:{l['color']};color:#fff;display:grid;place-items:center;font-weight:900;font-size:28px">#{l['no']}</div></div>
  <div style="font-weight:700;color:#555;font-size:18px;letter-spacing:.12em;text-transform:uppercase">{l['team']} · {l['sport']}</div>
  <img src="{photo(l['photo'])}" style="width:100%;height:250px;object-fit:cover;border-radius:12px;filter:grayscale(1) contrast(1.05)">
  <table style="width:100%;border-collapse:collapse;font-size:20px;text-align:center;font-variant-numeric:tabular-nums"><tr style="background:{l['color']};color:#fff;font-weight:800"><td style="padding:6px 8px">YR</td><td>G</td><td>PTS</td><td>AST</td><td>AVG</td></tr>{rows}</table>
  <div style="margin-top:auto;display:flex;justify-content:space-between;font-size:14px;color:#777;font-weight:600"><span>{l['year']} {l['set'].upper()} · CARD {l['no']}</span><span>NEPTUNE DEMO CARD</span></div>
</div></div>"""

def slab_html(l):
    grade = l['grade']
    num = grade.split()[-1]
    words = {'10': 'GEM MT', '9.5': 'GEM MT', '9': 'MINT', '8': 'NM-MT'}.get(num, 'GRADED')
    return f"""{HEAD}<div style="width:640px;height:1060px;border-radius:30px;padding:22px;background:linear-gradient(160deg,rgba(255,255,255,.95),rgba(225,232,245,.9));box-shadow:inset 0 0 0 3px rgba(255,255,255,.9),inset 0 0 0 7px rgba(150,165,190,.35);position:relative">
  <div style="height:150px;border-radius:14px;background:#fff;border:3px solid #c5162e;display:flex;align-items:center;justify-content:space-between;padding:16px 22px">
    <div style="font-size:19px;font-weight:800;line-height:1.35;text-transform:uppercase;color:#111">{l['year']} {l['set']} #{l['no']}<br>{l['player']}<br><span style="font-weight:600;color:#555">{l['parallel'] if l['parallel'] != 'base' else 'base'}{' ' + l['serial'] if l['serial'] else ''}</span></div>
    <div style="text-align:right;color:#111"><div style="font-size:20px;font-weight:800">{words}</div><div style="font-size:64px;font-weight:900;line-height:1">{num}</div><div style="font-size:13px;color:#666;font-weight:600">CERT {(l['no'] * 7919) % 90000000 + 10000000}</div></div>
  </div>
  <div style="margin-top:22px;display:flex;justify-content:center">{front_html(l, 560, 784).replace(HEAD, '')}</div>
  <div style="position:absolute;inset:0;border-radius:30px;background:linear-gradient(120deg,transparent 35%,rgba(255,255,255,.45) 48%,transparent 60%);pointer-events:none"></div>
</div>"""

def box_html(title, color, photo_name):
    return f"""{HEAD}<div style="width:900px;height:900px;display:grid;place-items:center;background:transparent">
<div style="width:620px;height:700px;border-radius:26px;background:linear-gradient(160deg,{color},#16173a);box-shadow:0 60px 90px -40px rgba(20,10,60,.7), inset 0 2px 0 rgba(255,255,255,.3);position:relative;overflow:hidden;transform:perspective(1400px) rotateY(-14deg)">
  <img src="{photo(photo_name)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.35;mix-blend-mode:luminosity">
  <div style="position:absolute;inset:0;background:conic-gradient(from 200deg,rgba(255,214,232,.25),rgba(217,204,255,.25),rgba(200,241,255,.25),rgba(216,255,233,.25),rgba(255,243,196,.25),rgba(255,214,232,.25))"></div>
  <div style="position:absolute;left:44px;top:46px;color:#fff;font-weight:900;font-size:74px;letter-spacing:.1em">{title.upper()}</div>
  <div style="position:absolute;left:46px;top:136px;color:rgba(255,255,255,.85);font-weight:700;font-size:26px;letter-spacing:.2em">HOBBY BOX · 12 PACKS</div>
  <div style="position:absolute;left:44px;bottom:48px;right:44px;display:flex;justify-content:space-between;align-items:flex-end;color:#fff"><span style="font-weight:800;font-size:34px">1 AUTO PER BOX</span><span style="background:#fff;color:#16173a;font-weight:900;font-size:22px;padding:8px 14px;border-radius:10px">SEALED</span></div>
</div></div>"""

def cover_html(cards, color_a, color_b, bg_photo, label):
    fan = ''
    for i, (l, rot, x, y) in enumerate(zip(cards, (-13, 0, 13), (-330, -165, 10), (110, 70, 110))):
        fan += f'<div style="position:absolute;left:calc(50% + {x}px);top:{y}px;transform:rotate({rot}deg) scale(.56);transform-origin:top left;filter:drop-shadow(0 40px 50px rgba(20,10,60,.55))">{front_html(l).replace(HEAD, "")}</div>'
    return f"""{HEAD}<div style="width:1200px;height:675px;position:relative;overflow:hidden;background:linear-gradient(130deg,{color_a},{color_b})">
<img src="{photo(bg_photo)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.28;filter:blur(3px) saturate(1.2)">
<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,rgba(255,255,255,.55),transparent 60%)"></div>
{fan}
<div style="position:absolute;left:36px;bottom:30px;background:rgba(255,255,255,.88);border-radius:18px;padding:10px 18px;font-weight:800;font-size:26px;color:#16173a">{label}</div>
</div>"""

async def shoot(page, html, path, w, h, quality=82):
    await page.set_viewport_size({'width': w, 'height': h})
    await page.set_content(html, wait_until='load')
    await page.wait_for_timeout(60)
    png = path.with_suffix('.png')
    await page.screenshot(path=str(png), omit_background=True, clip={'x': 0, 'y': 0, 'width': w, 'height': h})
    Image.open(png).save(path, 'WEBP', quality=quality, method=5)
    png.unlink()

async def main():
    for d in ('cards', 'shows', 'site'):
        (OUT / d).mkdir(parents=True, exist_ok=True)
    listings = CAT['listings']
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        page = await b.new_page()
        for l in listings:
            s = slug(l)
            await shoot(page, front_html(l), OUT / 'cards' / f'{s}-front.webp', 600, 840)
            await shoot(page, back_html(l), OUT / 'cards' / f'{s}-back.webp', 600, 840)
            if l['grade'] != 'Raw':
                await shoot(page, slab_html(l), OUT / 'cards' / f'{s}-slab.webp', 640, 1060)
        by = {sp: [l for l in listings if l['sport'] == sp] for sp in ('Football', 'Basketball', 'Baseball', 'Soccer')}
        boxes = [('Aurora', '#3C8DF0', 'bb3'), ('Nova', '#18A999', 'fb1'), ('Halo', '#C04BD8', 'ba2'), ('Summit', '#E8B33A', 'sc1')]
        for name, color, ph in boxes:
            await shoot(page, box_html(name, color, ph), OUT / 'site' / f'box-{name.lower()}.webp', 900, 900)
        covers = [
            ('prizm-hobby-break-3', by['Football'][:3], '#DCD3FF', '#9FB8FF', 'fb1', 'Team break · 32 spots'),
            ('select-football-6-boxes', by['Football'][3:6], '#FFE0CF', '#FFB38A', 'cr2', '6 boxes · pick your team'),
            ('chrome-basketball-case', by['Basketball'][:3], '#E9FBF5', '#8FD9C7', 'bb3', 'Case break · 12 boxes'),
            ('sunday-giveaway-stream', [by['Baseball'][0], by['Soccer'][0], by['Basketball'][3]], '#FFEFF6', '#FFB3D1', 'ba2', 'Free giveaways all show'),
        ]
        for slug_, cards, a, c, ph, label in covers:
            await shoot(page, cover_html(cards, a, c, ph, label), OUT / 'shows' / f'{slug_}.webp', 1200, 675)
        # Page backdrops: studio for the live stage until video is connected, crowd for banners.
        for name, ph in (('studio', 'st3'), ('studio-2', 'st1'), ('crowd', 'cr2'), ('court', 'bb3'), ('field', 'sc1')):
            await shoot(page, f'{HEAD}<img src="{photo(ph)}" style="width:1600px;height:900px;object-fit:cover;display:block">', OUT / 'site' / f'{name}.webp', 1600, 900, 74)
        await b.close()
    manifest = {slug(l): {**l, 'slug': slug(l)} for l in listings}
    (Path(__file__).parent / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    print(f'{len(listings)} cards, {len(boxes)} boxes, {len(covers)} show covers')

asyncio.run(main())
