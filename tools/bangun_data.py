"""Susun data/gunung.json + foto WebP dari katalog, Wikidata, ringkasan jalur, dan metadata foto Commons.

Pakai:  python tools/bangun_data.py <folder_wiki>
  <folder_wiki> berisi wiki.json, foto_meta.json, foto/<id>.jpg  (hasil skrip pengambilan Wikidata/Commons)
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

sys.path.insert(0, str(Path(__file__).parent))
from katalog import KATALOG, TANGGAL_MAGMA  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
WIKI = Path(sys.argv[1])
IMG = ROOT / "img" / "gunung"
IMG.mkdir(parents=True, exist_ok=True)

wiki = json.loads((WIKI / "wiki.json").read_text(encoding="utf-8"))
foto = json.loads((WIKI / "foto_meta.json").read_text(encoding="utf-8"))
jalur = json.loads((ROOT / "data" / "ringkasan_jalur.json").read_text(encoding="utf-8"))

# koordinat penanda: waypoint puncak Astacala bila Wikidata hilang/meleset (nama waypoint, sesuai data lapangan)
PUNCAK_WPT = {
    "andong": "Puncak Alap Alap", "argopuro": "Puncak Rengganis", "burangrang": "Puncak Barat",
    "kawibutak": "Puncak Butak", "cikuray": "Puncak Cikuray", "kembang": "Puncak Gunung Kembang",
    "kendang": "Puncak", "malabar": "Puncak Besar", "prau": "Puncak", "ungaran": "Puncak Botak",
    "wayang": "Puncak Wayang", "telomoyo": "Puncak Telomoyo", "anjasmoro": "Puncak Anjasmoro 2",
}

out = []
for g in KATALOG:
    gid = g["id"]
    w = wiki.get(gid, {})
    lat, lon = g.get("lat"), g.get("lon")
    sumber_koord = "katalog"
    if lat is None and gid in PUNCAK_WPT:
        for nama, la, lo, _ in jalur.get(gid, {}).get("puncak_wpt", []):
            if nama == PUNCAK_WPT[gid]:
                lat, lon, sumber_koord = la, lo, "waypoint Astacala"
                break
    if lat is None and w.get("wd_coord"):
        lat, lon = w["wd_coord"]
        sumber_koord = "Wikidata"
    assert lat is not None, gid

    # foto -> WebP 960 px
    f = foto.get(gid)
    img = None
    if f and (WIKI / "foto" / f"{gid}.jpg").exists() and (WIKI / "foto" / f"{gid}.jpg").stat().st_size:
        im = ImageOps.exif_transpose(Image.open(WIKI / "foto" / f"{gid}.jpg")).convert("RGB")
        im.thumbnail((960, 960))
        im.save(IMG / f"{gid}.webp", "WEBP", quality=78, method=6)
        th = ImageOps.fit(im, (128, 128))
        th.save(IMG / f"{gid}-t.webp", "WEBP", quality=72, method=6)
        img = {"src": f"img/gunung/{gid}.webp", "thumb": f"img/gunung/{gid}-t.webp",
               "kredit": f["artist"] or "Tidak diketahui", "lisensi": f["license"], "url": f["page"]}

    j = jalur.get(gid)
    out.append({
        "id": gid, "nama": g["nama"], "prov": g["prov"], "lat": round(lat, 5), "lon": round(lon, 5),
        "tinggi": g.get("tinggi"), "tinggi_ket": g.get("tinggi_ket"),
        "tinggi_sumber": g.get("tinggi_sumber") or ("Wikidata" if g.get("tinggi") else None),
        "koord_sumber": sumber_koord,
        "magma": g.get("magma"), "magma_nama": g.get("magma_nama"),
        "jenis": g["jenis"], "kawasan": g["kawasan"], "desk": g["desk"], "peringatan": g.get("peringatan"),
        "wiki": f"https://{w['wiki']}.wikipedia.org/wiki/{w['title'].replace(' ', '_')}" if w.get("title") else None,
        "foto": img,
        "jalur": {"via": len(j["via"]), "via_nama": [v[0] for v in j["via"]], "km": j["total_km"], "kb": j["kb"]} if j else None,
    })

meta = {"tanggal_magma": TANGGAL_MAGMA, "jumlah": len(out)}
(ROOT / "data" / "gunung.json").write_text(json.dumps({"meta": meta, "gunung": out}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out), "gunung;", sum(1 for g in out if g["foto"]), "foto;", sum(1 for g in out if g["jalur"]), "punya jalur")

# gambar Open Graph 1200x630
src = Image.open(IMG / "semeru.webp").convert("RGB")
og = ImageOps.fit(src, (1200, 630), centering=(0.5, 0.45))
ov = Image.new("RGBA", og.size, (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
for y in range(630):
    d.line([(0, y), (1200, y)], fill=(0, 65, 106, int(40 + 175 * (y / 630) ** 1.4)))
og = Image.alpha_composite(og.convert("RGBA"), ov)
d = ImageDraw.Draw(og)
try:
    f1 = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 76)
    f2 = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 32)
except OSError:
    f1 = f2 = ImageFont.load_default()
d.text((60, 430), "Atlas Gunung Jawa", font=f1, fill=(233, 230, 223))
d.text((62, 530), f"Status gunung api · {sum(1 for g in out if g['jalur'])} gunung dengan jalur per via · profil elevasi",
       font=f2, fill=(0, 168, 255))
og.convert("RGB").save(ROOT / "img" / "og.jpg", quality=84)
