from PIL import Image, ImageDraw, ImageFont
import os

FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts-tmp")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")

INK = "#08080A"
BONE = "#EDEDE7"
COPPER = "#D26A42"
FOG = "#9B9B9B"
MIST = "#C9C9C4"
LINE = "#26262C"


def bricolage(size, weight=600, wdth=100, opsz=48):
    f = ImageFont.truetype(os.path.join(FONTS, "Bricolage.ttf"), size)
    try:
        axes = f.get_variation_axes()
        values = []
        for a in axes:
            tag = a.get("name", b"")
            tag = tag.decode() if isinstance(tag, bytes) else str(tag)
            if "ptical" in tag or tag == "Optical Size":
                values.append(opsz)
            elif "idth" in tag or tag == "Width":
                values.append(wdth)
            elif "eight" in tag or tag == "Weight":
                values.append(weight)
            else:
                values.append(a.get("default", 400))
        f.set_variation_by_axes(values)
    except Exception as e:
        print("bricolage axes failed", e)
    return f


def manrope(size, weight=500):
    f = ImageFont.truetype(os.path.join(FONTS, "Manrope.ttf"), size)
    try:
        f.set_variation_by_axes([weight])
    except Exception as e:
        print("manrope axes failed", e)
    return f


def instrument(size):
    return ImageFont.truetype(os.path.join(FONTS, "InstrumentItalic.ttf"), size)


MARK_LEFT = [(4.5, 6.5), (15.5, 12.8), (15.5, 15.6), (9.6, 19), (15.5, 22.3), (15.5, 25.5), (4.5, 19.4)]
MARK_RIGHT = [(17, 10.4), (27.5, 4.5), (27.5, 22), (21.8, 25.4), (21.8, 15.2), (17, 17.9)]


def draw_mark(draw, x, y, scale, fill):
    for poly in (MARK_LEFT, MARK_RIGHT):
        pts = [(x + px * scale, y + py * scale) for px, py in poly]
        draw.polygon(pts, fill=fill)


def draw_tracked(draw, x, y, text, fnt, fill, tracking=0):
    cx = x
    for ch in text:
        draw.text((cx, y), ch, font=fnt, fill=fill)
        cx += draw.textlength(ch, font=fnt) + tracking
    return cx


def radial_bg(w, h, base=(8, 8, 10), glow=(210, 106, 66), strength=34, cx=0.86, cy=0.02):
    img = Image.new("RGB", (w, h), base)
    px = img.load()
    gx, gy = w * cx, h * cy
    maxd = (w * 0.95) ** 2
    for y in range(h):
        for x in range(w):
            d = ((x - gx) ** 2 + (y - gy) ** 2) / maxd
            k = max(0.0, 1.0 - d * 3.2)
            px[x, y] = (
                int(base[0] + glow[0] / 255 * strength * k),
                int(base[1] + glow[1] / 255 * strength * k),
                int(base[2] + glow[2] / 255 * strength * k),
            )
    return img


# OG image 1200x630
og = radial_bg(1200, 630).convert("RGBA")
d = ImageDraw.Draw(og)
draw_mark(d, 72, 56, 2.35, BONE)
draw_tracked(d, 176, 66, "FUBRIO", manrope(36, 800), BONE, 13)
d.text((1128, 78), "SOFTWARE STUDIO IN INDIA", font=manrope(15, 700), fill=FOG, anchor="ra")

h1 = bricolage(86, 600)
h2 = instrument(102)
d.text((72, 196), "We build software", font=h1, fill=BONE)
d.text((70, 290), "people", font=h1, fill=BONE)
people_w = d.textlength("people", font=h1)
d.text((72 + people_w + 22, 276), "keep using.", font=h2, fill=COPPER)

body = manrope(25, 500)
d.text((72, 418), "Websites, apps, AI tools, games and Discord bots.", font=body, fill=MIST)
d.text((72, 454), "We also build and run FubriOne, Deoid and Bloom.", font=body, fill=MIST)

d.line([(72, 520), (1128, 520)], fill=LINE, width=2)
d.text((72, 548), "fubrio.in", font=manrope(23, 800), fill=COPPER)
d.text((1128, 552), "FubriOne  /  Deoid  /  Bloom", font=manrope(19, 600), fill=FOG, anchor="ra")
og.convert("RGB").quantize(colors=4, method=2, dither=Image.Dither.NONE).save(os.path.join(OUT, "og-image.png"), optimize=True)

# Square logo 512x512
sq = Image.new("RGB", (512, 512), (8, 8, 10))
sd = ImageDraw.Draw(sq)
scale = 10.6
mw = (27.5 - 4.5) * scale
x0 = (512 - mw) / 2 - 4.5 * scale
draw_mark(sd, x0, 86, scale, BONE)
wf = manrope(46, 800)
tracking = 10
total = sum(sd.textlength(ch, font=wf) for ch in "FUBRIO") + tracking * 5
draw_tracked(sd, (512 - total) / 2, 392, "FUBRIO", wf, BONE, tracking)
sq.save(os.path.join(OUT, "logo.png"), optimize=True)

for name in ("og-image.png", "logo.png"):
    p = os.path.join(OUT, name)
    print(name, os.path.getsize(p), Image.open(p).size)
