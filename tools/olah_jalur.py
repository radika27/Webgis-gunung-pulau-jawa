"""Olah GPX Astacala -> GeoJSON ringkas per gunung, elevasi dari Copernicus DEM GLO-30.

Pakai:  python tools/olah_jalur.py <folder_gpx> [<folder_kml_trackgunung>]
Output: data/jalur/<id>.geojson  dan  data/ringkasan_jalur.json

Langkah:
1. Baca semua <trk> dan <wpt> dari GPX (Astacala, https://astacala.org/bank-data).
2. Buang segmen ganda (koordinat identik) dan segmen < 150 m.
3. Ambil elevasi tiap titik dari Copernicus DEM GLO-30 (dibaca langsung dari AWS, hanya jendela yang perlu).
4. Hitung jarak (haversine), total naik/turun (dengan ambang 5 m agar derau DEM tidak terhitung).
5. Sederhanakan geometri (Douglas-Peucker ~5 m) dan profil elevasi (maks 120 titik).
6. Kelompokkan segmen per via. Bila gunung punya daftar via resmi (VIA_RESMI, dari deskripsi peta
   trackgunung.blogspot.com), segmen dimulai dari waypoint jangkar via tsb; selain itu heuristik basecamp.
7. KML Google My Maps trackgunung (opsional): garis berdeskripsi CLOSE ditandai "ditutup".
"""
import json
import math
import pickle
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
import rasterio
from rasterio.windows import from_bounds
from shapely.geometry import LineString

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "jalur"
OUT.mkdir(parents=True, exist_ok=True)

# dataset Astacala -> id gunung di data/gunung.json
PETA = {
    "andong": "andong", "anjasmoro": "anjasmoro", "argopuro": "argopuro", "arjuno-welirang": "arjuno",
    "bismo": "bisma", "bukit-tunggul": "bukittunggul", "burangrang": "burangrang", "butak": "kawibutak",
    "ceremai": "ciremai", "cikuray": "cikuray", "galunggung": "galunggung", "gede-pangrango": "gede",
    "guntur-masigit": "guntur", "halimun": "halimun", "ijen": "ijen", "kelud": "kelud", "kembang": "kembang",
    "kendeng": "kendang", "lawu": "lawu", "liman": "wilis", "manglayang": "manglayang", "merapi": "merapi",
    "merbabu": "merbabu", "papandayan": "papandayan", "tegal-panjang": "papandayan", "patuha": "patuha",
    "peg-malabar-puncak-besar": "malabar", "peg-malabar-puncak-haruman": "malabar",
    "peg-malabar-puncak-puntang": "malabar", "penanggungan": "penanggungan", "prau": "prau",
    "rakutak": "rakutak", "raung": "raung", "salak": "salak", "semeru": "semeru", "sindoro": "sindoro",
    "slamet": "slamet", "sumbing": "sumbing", "tangkuban-perahu": "tangkuban", "telomoyo": "telomoyo",
    "ungaran": "ungaran", "wayang": "wayang",
}


# koreksi nama via hasil otomatis: None = bukan pintu masuk (segmen jadi "Jalur penghubung")
ALIAS = {
    "anjasmoro": {"Dusun Borah": "Borah", "Desa Ngebrong": None},
    "argopuro": {"Taman Hidup": None, "Air": None, "Pos Baderan": "Baderan"},
    "arjuno": {"Kembar 1": None, "Camp Lembah Lengkean": None, "Via Lawang": "Lawang", "Belerang": None, "Purwosari Tambaksari": "Tambaksari (Purwosari)",
               "Pos 3": None, "Pos 3 Camp Pondokan": None, "Pos Ijin Tretes": "Tretes", "Via Cangar": None},
    "kawibutak": {"Sirah Kencong 1085": "Sirah Kencong", "Pos 1 Latar Ombo": "Latar Ombo", "Desa Mrinci": "Mrinci", "Shelter Air": None},
    "cikuray": {"Pospemancar Cilawu": "Pemancar (Cilawu)"},
    "gede": {"Kandang Badak": None, "Rawa Gayanggong": None, "Mandalawangi": "Cibodas"},
    "halimun": {"Simpang Sinaresmi": "Sinaresmi", "Pintu Masuk Malasari": "Malasari"},
    "ijen": {"Pondok Bunder": None, "Cliff": None, "Blue Fire Viewpoint": None, "Merapi 1": None, "Merapi 2": None, "Camping Ground Paltuding": "Paltuding", "Lesehan Paltuding": "Paltuding",
             "Landmark3": None},
    "kelud": {"Tulung Rejo": "Tulungrejo", "Kawah Kelut": None},
    "wilis": {"Polsek Sawahan": "Sawahan", "P3An Alas": None, "Belok": None, "Kantor Kecamatan Kare": "Kare"},
    "manglayang": {"Baru Beureum": "Barubeureum", "Baru Kuda": "Batu Kuda", "Curuk Cilangkrang": "Curug Cilengkrang"},
    "papandayan": {"Tegal Panjang": None, "Cileuleuy 1740": "Cileuleuy"},
    "malabar": {"Puntang Radio": "Puntang", "Puntang Stream": "Puntang", "Puntang Car Park": "Puntang", "Pgpi": None, "Persimpangan": None, "Pondok": None},
    "penanggungan": {"Candibayi": None, "Candi Tumpak Wolu": None, "Candi Pasetran": None},
    "salak": {"Batas Kab": None, "Salak 2": None, "Salak 1": None, "Kancil Cidahu": None},
    "slamet": {"Banbangan": "Bambangan", "Gupala Guci": "Guci", "Kompak Guci": "Guci"},
    "sumbing": {"Lamuk, Kalijajar": "Lamuk", "Kaliangrik Adipuro": "Kaliangkrik"},
    "tangkuban": {"Lorong Lumut": None, "Kawah Domas": None, "Strat Situ Lembang": "Situ Lembang", "Terminal Jayagiri": "Jayagiri"},
    "ungaran": {"Pintu": None, "Pos Medini": "Medini", "Gedongsongo": "Gedong Songo"},
    "wayang": {"Kawah": None},
    "lawu": {"Bulak Peperangan": None},
    "merbabu": {"Cabang": None},
    "sindoro": {"Ndoroarum Garung": "Ndoro Arum (Garung)"},
    "raung": {"Pondok Motor": "Kalibaru (Pondok Motor)"},
    "semeru": {"Kalimati": None, "Ranupane": "Ranu Pani"},
}


# Daftar via per gunung dari deskripsi peta trackgunung.blogspot.com, plus beberapa
# via yang ada track-nya di data (ditandai #+). Nilai = regex nama waypoint jangkar (titik awal via).
VIA_RESMI = {
    "andong": {"Sawit": r"BASECAMP SAWIT", "Gogik": r"BASECAMP GOGIK", "Pendem": r"BASECAMP PENDEM"},
    "argopuro": {"Baderan": r"POS BADERAN", "Bremi": r"START BREMI"},
    "arjuno": {"Lawang": r"POS IJIN LAWANG|GERBANG VIA LAWANG", "Tretes": r"POS IJIN TRETES",
               "Tambaksari (Purwosari)": r"PURWOSARI TAMBAKSARI", "Cangar": r"PINTU RIMBA VIA CANGAR|POS 1 VIA CANGAR"},
    "bisma": {"Ngandam": r"BASECAMP NGANDAM", "Sikunang": r"START SIKUNANG", "Silandak": r"BASECAMP SILANDAK"},
    "bukittunggul": {"Pasir Angkling (Suntenjaya)": r"START PASIR ANGKLING"},
    "burangrang": {"Legok Haji": r"START LEGOK HAJI"},
    "cikuray": {"Ramalayan": r"START RAMALAYAN", "Pemancar (Cilawu)": r"POSPEMANCAR", "Carik": r"START CARIK"},
    "ciremai": {"Palutungan": r"BASECAMP PALUTUNGAN|GERBANG PALUTUNGAN", "Apuy": r"BASECAMP APUY",
                "Linggarjati": r"START LINGGARJATI|BASECAMP CIBUNAR", "Sadarehe": r"SADAREHE"},
    "galunggung": {"Dindingsari": r"BASECAMP DINDINGSARI", "Sagara": r"START SAGARA|BASECAMP SAGARA",
                   "Telaga Bodas": r"START TELAGABODAS"},
    "gede": {"Gunung Putri": r"START GUNUNG PUTRI", "Selabintana": r"GERBANG SELABINTANA",
             "Cibodas": r"GERBANG MANDALAWANGI"},
    "guntur": {"Cibeureum": r"^CIBEUREUM", "Tanjung Karya": r"TANJUNG KARYA", "Citiis": r"^CITIIS"},
    "kawibutak": {"Kraton Kawi": r"KRATON KAWI", "Wukir (Sirah Kencong)": r"WUKIR NEGORO|SIRAH KENCONG",
                  "Panderman": r"^PANDERMAN", "Mrinci": r"DESA MRINCI"},
    "ijen": {"Paltuding": r"PALTUDING", "Ranti": r"START RANTI", "Merapi Ungup-ungup": r"START MERAPI"},  #+
    "kembang": {"Blembem": r"BASECAMP BLEMBEM", "Lengkong": r"BASECAMP LENGKONG"},
    "kendang": {"Neglawangi": r"DESA NEGLAWANGI"},
    "lawu": {"Cemoro Sewu": r"BASECAMP CEMORO SEWU", "Cemoro Kandang": r"BASECAMP CEMORO KANDANG", "Tahura": r"^TAHURA",
             "Candi Cetho": r"CANDI KETHEK", "Singolangu": r"BASECAMP SINGOLANGU", "Jogorogo": r"BASECAMP JOGOROGO",
             "Babar": r"BASECAMP BABAR"},
    "manglayang": {"Batu Kuda": r"START BARU KUDA", "Barubeureum": r"BARU BEUREUM", "Curug Cilengkrang": r"CURUK CILANGKRANG"},
    "merapi": {"Selo": r"BASECAMP SELO", "Babadan": r"BASECAMP BABADAN"},
    "merbabu": {n.title(): rf"BASECAMP {n}" for n in ("WEKAS", "CUNTEL", "THEKELAN", "SELO", "SWANTING", "GRENDEN")},
    "papandayan": {"Cisurupan": r"^CISURUPAN", "Cileuleuy": r"^CILEULEUY", "Cibatarua": r"CIBATARUA"},  # Cibatarua #+
    "patuha": {"Cipanganten": r"CIPANGANTEN"},
    "penanggungan": {"Jolotundo": r"START JOLOTUNDO", "Genting": r"START GENTING", "Tamiajeng": r"START TAMIAJENG"},
    "prau": {n.title(): rf"BASECAMP {n}" for n in ("PATAKBANTENG", "DWARAWATI", "KALILEMBU", "WATES", "DIENG", "IGIRMRANAK")},
    "rakutak": {"Sukarame": r"BASECAMP SUKARAME"},
    "raung": {"Sumberwringin": r"BASECAMP SUMBERWRINGIN", "Kalibaru": r"BASECAMP KALIBARU|PONDOK MOTOR"},
    "salak": {"Cidahu": r"GERBANG CIDAHU|GERBANG KANCIL", "Cimelati": r"START CIMELATI", "Ciapus": r"START CIHAPUS",
              "Pasir Reungit": r"START PASIR REUNGIT"},
    "semeru": {"Ranu Pani": r"BASECAMP RANUPANE"},
    "sindoro": {"Kledung": r"BASECAMP KLEDUNG", "Alang-alang Sewu": r"BASECAMP ALANG ALANG SEWU", "Bansari": r"BASECAMP BANSARI",
                "Sigedang": r"BASECAMP SIGEDANG", "Ndoro Arum (Garung)": r"BASECAMP NDOROARUM"},
    "slamet": {"Bambangan": r"BASECAMP BANBANGAN", "Baturaden": r"BASECAMP BATURADEN",
               "Guci": r"GUPALA GUCI|KOMPAK GUCI", "Kaliwadas": r"BASECAMP KALIWADAS"},
    "sumbing": {"Garung": r"BASECAMP GARUNG", "Pagergunung": r"BASECAMP PAGERGUNUNG", "Kaliangkrik": r"BASECAMP KALIANGRIK",
                "Lamuk": r"BASECAMP LAMUK", "Banaran": r"BASECAMP BANARAN", "Mangli": r"START MANGLI"},  # 3 terakhir #+
    "tangkuban": {"Situ Lembang": r"STRAT SITU LEMBANG", "Sukawana": r"^SUKAWANA", "Jayagiri": r"START JAYAGIRI"},  # Jayagiri #+
    "telomoyo": {"Arsal": r"BASECAMP ARSAL"},
    "ungaran": {"Gedong Songo": r"BASECAMP GEDONGSONGO", "Mawar": r"BASECAMP MAWAR", "Perantunan": r"BASECAMP PERANTUNAN",
                "Medini": r"POS MEDINI"},
    "wayang": {"Margamukti": r"^PARKIR"},
}

# salah ketik di waypoint sumber
KOREKSI = {r"\bRanau\b": "Ranu", r"^Ouncak": "Puncak", r"^Poandok": "Pondok", r"\bPenaggungan\b": "Penanggungan",
           r"\bSunruse\b": "Sunrise", r"\bLembahn\b": "Lembah", r"\bCurung\b": "Curug", r"^Strat\b": "Start",
           r"Banbangan": "Bambangan", r"Puncak Cikurai": "Puncak Cikuray", r"Kaliangrik": "Kaliangkrik",
           r"Baru Kuda": "Batu Kuda", r"Curuk Cilangkrang": "Curug Cilengkrang", r"Ramayalan": "Ramalayan"}


def baca_kml_tutup(folder):
    """Nama garis yang di peta My Maps trackgunung diberi deskripsi CLOSE -> {gid: {nama_track}}."""
    ns = {"k": "http://www.opengis.net/kml/2.2"}
    peta = {"malabar-besar": "malabar", "malabar-haruman": "malabar", "malabar-puntang": "malabar", "tegalpanjang": "papandayan"}
    hasil = {}
    for f in sorted(Path(folder).glob("*.kml")):
        gid = peta.get(f.stem, f.stem)
        for pm in ET.parse(f).getroot().iter("{http://www.opengis.net/kml/2.2}Placemark"):
            if pm.find(".//k:LineString", ns) is None:
                continue
            if (pm.findtext("k:description", default="", namespaces=ns) or "").strip().upper().startswith("CLOSE"):
                hasil.setdefault(gid, set()).add(re.sub(r"\s+", " ", pm.findtext("k:name", namespaces=ns)).strip())
    return hasil


def haversine(a, b):
    R = 6371008.8
    la1, lo1, la2, lo2 = map(math.radians, (a[1], a[0], b[1], b[0]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def baca_gpx(path):
    root = ET.parse(path).getroot()

    def nama(e):
        n = [c for c in e if c.tag.endswith("}name")]
        return re.sub(r"\s+", " ", n[0].text).strip() if n and n[0].text else ""

    trk = []
    for t in root:
        if not t.tag.endswith("}trk"):
            continue
        for seg in t:
            if not seg.tag.endswith("}trkseg"):
                continue
            pts = [(float(p.get("lon")), float(p.get("lat"))) for p in seg if p.tag.endswith("}trkpt")]
            if len(pts) >= 2:
                trk.append((nama(t), pts))
    wpt = [{"nama": nama(w), "xy": (float(w.get("lon")), float(w.get("lat")))} for w in root if w.tag.endswith("}wpt")]
    return trk, wpt


class DEM:
    """Copernicus GLO-30 COG dari AWS Open Data; tile 1x1 derajat, nama = lintang selatan bawah."""

    def __init__(self):
        self.cache = {}
        self.file = ROOT / "tools" / ".cache_dem.pkl"
        self.titik = pickle.loads(self.file.read_bytes()) if self.file.exists() else {}

    def simpan(self):
        self.file.write_bytes(pickle.dumps(self.titik))

    def _tile(self, lon, lat):
        s, e = math.ceil(-lat), math.floor(lon)
        name = f"Copernicus_DSM_COG_10_S{s:02d}_00_E{e:03d}_00_DEM"
        return name

    def sample(self, xy):
        kunci = hash(tuple(map(tuple, np.round(np.asarray(xy), 6))))
        if kunci in self.titik:
            return self.titik[kunci].copy()
        hasil = self._sample(xy)
        self.titik[kunci] = hasil.copy()
        return hasil

    def _sample(self, xy):
        xy = np.asarray(xy)
        out = np.full(len(xy), np.nan)
        tiles = {}
        for i, (x, y) in enumerate(xy):
            tiles.setdefault(self._tile(x, y), []).append(i)
        for name, idx in tiles.items():
            sub = xy[idx]
            key = (name, *np.round([sub[:, 0].min(), sub[:, 1].min(), sub[:, 0].max(), sub[:, 1].max()], 4))
            if key not in self.cache:
                url = f"/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif"
                with rasterio.open(url) as r:
                    pad = 0.003
                    w = from_bounds(key[1] - pad, key[2] - pad, key[3] + pad, key[4] + pad, r.transform)
                    w = w.round_offsets().round_lengths()
                    self.cache[key] = (r.read(1, window=w, boundless=True, fill_value=np.nan), r.window_transform(w))
            arr, tr = self.cache[key]
            # bilinear
            inv = ~tr
            for j, (x, y) in zip(idx, sub):
                c, r_ = inv * (x, y)
                c -= 0.5
                r_ -= 0.5
                c0, r0 = int(math.floor(c)), int(math.floor(r_))
                fc, fr = c - c0, r_ - r0
                try:
                    v = (arr[r0, c0] * (1 - fc) * (1 - fr) + arr[r0, c0 + 1] * fc * (1 - fr)
                         + arr[r0 + 1, c0] * (1 - fc) * fr + arr[r0 + 1, c0 + 1] * fc * fr)
                except IndexError:
                    v = np.nan
                out[j] = v
        return out


def naik_turun(ele, ambang=5.0):
    naik = turun = 0.0
    ref = ele[0]
    for e in ele[1:]:
        d = e - ref
        if d >= ambang:
            naik += d
            ref = e
        elif d <= -ambang:
            turun += -d
            ref = e
    return naik, turun


def jenis_wpt(n):
    u = n.upper()
    if re.search(r"PUNCAK|SUMMIT|PEAK|TOP\b", u):
        return "puncak"
    if re.search(r"BASECAMP|BASE CAMP|GERBANG|REGISTRASI|PALTUDING|PARKIR|START|PINTU RIMBA|JUNGLE ENTRY", u):
        return "basecamp"
    if re.search(r"\bAIR\b|SUMBER|MATA AIR|SUNGAI|KALI\b|CURUG|WATER|RANU|DANAU|TELAGA", u):
        return "air"
    if re.search(r"CAMP|KEMAH|SHELTER|PLAWANGAN|KANDANG BADAK|ALUN|KALIMATI|ARCOPODO|SABANA|SURYA KENCANA|PONDOK SALADA|TEGAL ALUN|PASAR BUBRAH", u):
        return "camp"
    if re.search(r"\bPOS\b|HM\b|SIMPANG", u):
        return "pos"
    return "lain"


def rapikan_nama(n):
    n = re.sub(r"\s*\(?\d[.\d]{2,4}\s?M(DPL)?\)?\s*$", "", n, flags=re.I).strip()
    n = n.title() if n.isupper() else n
    for a, b in KOREKSI.items():
        n = re.sub(a, b, n)
    return n


def main(folder, folder_kml=None):
    dem = DEM()
    tutup_kml = baca_kml_tutup(folder_kml) if folder_kml else {}
    per_gunung = {}
    for f in sorted(Path(folder).glob("*-gpx.gpx")):
        ds = f.name[:-8]
        if ds not in PETA:
            continue
        trk, wpt = baca_gpx(f)
        g = per_gunung.setdefault(PETA[ds], {"trk": [], "wpt": [], "sumber": []})
        g["trk"] += trk
        g["wpt"] += wpt
        g["sumber"].append(ds)

    ringkas = {}
    for gid, g in per_gunung.items():
        seen, segs = set(), []
        tutup = tutup_kml.get(gid, set())
        for nm, pts in g["trk"]:
            key = (round(pts[0][0], 5), round(pts[0][1], 5), round(pts[-1][0], 5), round(pts[-1][1], 5), len(pts))
            rkey = (key[2], key[3], key[0], key[1], len(pts))
            if key in seen or rkey in seen:
                continue
            seen.add(key)
            d = sum(haversine(a, b) for a, b in zip(pts, pts[1:]))
            if d >= 150:
                segs.append((nm, pts))

        wpt_ele = dem.sample([w["xy"] for w in g["wpt"]]) if g["wpt"] else []
        wpts = []
        uniq = set()
        for w, e in zip(g["wpt"], wpt_ele):
            if not w["nama"] or (w["nama"].upper(), round(w["xy"][0], 4)) in uniq:
                continue
            uniq.add((w["nama"].upper(), round(w["xy"][0], 4)))
            wpts.append({**w, "ele": None if np.isnan(e) else round(float(e)), "jenis": jenis_wpt(w["nama"])})

        # track yang melewati jangkar via resmi (bukan di ujungnya) dipotong di situ,
        # supaya potongan di atas jangkar menjadi awal via tsb.
        resmi = VIA_RESMI.get(gid)
        jangkar, ele_jangkar = [], {}
        if resmi:
            for nama, pola in resmi.items():
                cocok = [w for w in wpts if re.search(pola, w["nama"], re.I)]
                for w in cocok:
                    w["jenis"] = "basecamp"
                    jangkar.append((nama, w["xy"]))
                    ele_jangkar[nama] = max(ele_jangkar.get(nama, -1e9), w["ele"] or -1e9)
                if not cocok:
                    print(f"  ! {gid}: jangkar via {nama} tidak ditemukan")
            potong = []
            for nm, pts in segs:
                kum = np.concatenate([[0], np.cumsum([haversine(a, b) for a, b in zip(pts, pts[1:])])])
                titik = set()
                for _, xy in jangkar:
                    dd = [haversine(xy, q) for q in pts]
                    i = int(np.argmin(dd))
                    if dd[i] <= 60 and 150 < kum[i] < kum[-1] - 150:
                        titik.add(i)
                awal = 0
                for i in sorted(titik):
                    potong.append((nm, pts[awal:i + 1]))
                    awal = i
                potong.append((nm, pts[awal:]))
            segs = [(nm, pts) for nm, pts in potong if len(pts) >= 2]

        def nama_dekat(xy, maks=450, pref=("basecamp", "puncak")):
            best = None
            for w in wpts:
                d = haversine(xy, w["xy"])
                if d <= maks:
                    skor = d - (300 if w["jenis"] in pref else 0)
                    if best is None or skor < best[0]:
                        best = (skor, w["nama"])
            return rapikan_nama(best[1]) if best else None

        # ---- hitung elevasi & orientasi tiap segmen (bawah -> atas)
        data = []
        for nm, pts in segs:
            ele = dem.sample(pts)
            ok = ~np.isnan(ele)
            if ok.sum() < 2:
                continue
            ele = np.interp(np.arange(len(ele)), np.flatnonzero(ok), ele[ok])
            jarak = np.concatenate([[0], np.cumsum([haversine(a, b) for a, b in zip(pts, pts[1:])])])
            if ele[0] > ele[-1]:
                pts, ele = pts[::-1], ele[::-1]
                jarak = jarak[-1] - jarak[::-1]
            data.append({"pts": pts, "ele": ele, "jarak": jarak, "via": [], "nama": nm, "tutup": nm in tutup})
        data.sort(key=lambda d: -d["jarak"][-1])
        for i, d in enumerate(data, 1):
            d["id"] = f"{gid}-{i}"

        # ---- kelompokkan per VIA: mulai dari basecamp, sambung segmen yang ujung bawahnya menempel
        def dekat_seg(xy, d, maks):
            return min(haversine(xy, q) for q in d["pts"][:: max(1, len(d["pts"]) // 400)]) <= maks

        def label_via(n):
            n = rapikan_nama(n)
            n = re.sub(r"(?i)\b(basecamp|base camp|bc|gerbang|pos registrasi|registrasi|pintu rimba|jungle entry point|"
                       r"start|parkir|close|new)\b|\(close\)|\(new\)|\d+\s?m\b", "", n)
            n = re.sub(r"(?i)^(desa|dusun|kebun teh|kampung)\s+", "", re.sub(r"[()]", "", re.sub(r"\s+", " ", n)).strip(" -."))
            return n.title() if n else None

        kandidat = []
        for w in wpts:
            if w["jenis"] == "basecamp" and label_via(w["nama"]):
                kandidat.append((label_via(w["nama"]), w["xy"]))

        alias = ALIAS.get(gid, {})

        def bersih(nama):
            nama = alias.get(nama, nama) if nama in alias else nama
            if nama and re.match(r"(?i)^(pos|camp|kawah|cabang|batas|simpang|shelter|landmark|kembar|bulak|air|patok|antena|kuburan)(\b|\d)", nama):
                return None
            return nama

        # titik awal kandidat: basecamp, lalu waypoint lain sebagai cadangan
        cadangan = [(label_via(w["nama"]), w["xy"]) for w in wpts
                    if w["jenis"] not in ("puncak", "camp", "air") and label_via(w["nama"])]
        vias = {}
        buka = [d for d in data if not d["tutup"]]  # jalur ditutup tidak dipakai untuk via
        if resmi:
            for d in buka:
                urut = sorted((haversine(d["pts"][0], xy), n, xy) for n, xy in jangkar)
                if urut and urut[0][0] <= 800:
                    v = vias.setdefault(urut[0][1], {"xy": urut[0][2], "awal": [], "anggota": []})
                    v["awal"].append(d)
        for d in ([] if resmi else buka):
            lo = d["pts"][0]
            pilih = None
            for daftar, maks in ((kandidat, 600), (cadangan, 500)):
                urut = sorted((haversine(lo, xy), n, xy) for n, xy in daftar)
                for jarak_, n, xy in urut:
                    if jarak_ > maks:
                        break
                    if bersih(n) is not None:
                        pilih = (jarak_, bersih(n), xy)
                        break
                if pilih:
                    break
            if not pilih:
                continue
            nama = pilih[1]
            v = vias.setdefault(nama, {"xy": pilih[2], "awal": [], "anggota": []})
            v["awal"].append(d)
        # segmen yang ujung bawahnya menempel di segmen via lain ikut via itu (bukan pintu masuk sendiri)
        for nama, v in vias.items():
            v["awal"] = [d for d in v["awal"] if not any(
                dekat_seg(d["pts"][0], m, 150) and m["ele"][0] < d["ele"][0] - 40
                for nn, vv in vias.items() if nn != nama for m in vv["awal"])] or v["awal"]
        for nama, v in vias.items():
            anggota = list(v["awal"])
            berubah = True
            while berubah:
                berubah = False
                for d in buka:
                    if any(d is m for m in anggota):
                        continue
                    if any(dekat_seg(d["pts"][0], m, 200) for m in anggota) and d["ele"][0] >= min(m["ele"][0] for m in v["awal"]) - 30:
                        anggota.append(d)
                        berubah = True
            v["anggota"] = anggota
            for d in anggota:
                if nama not in d["via"]:
                    d["via"].append(nama)

        # ---- ringkasan tiap via: rute utama basecamp -> titik tertinggi (rantai serakah)
        via_info = []
        for nama, v in vias.items():
            cur = max(v["awal"], key=lambda d: d["ele"].max())
            rute, dipakai = [cur], {cur["id"]}
            while True:
                lanjut = [d for d in v["anggota"] if d["id"] not in dipakai
                          and haversine(d["pts"][0], rute[-1]["pts"][-1]) <= 200 and d["ele"].max() > rute[-1]["ele"].max() + 20]
                if not lanjut:
                    break
                nx = max(lanjut, key=lambda d: d["ele"].max())
                rute.append(nx)
                dipakai.add(nx["id"])
            pts = [p for d in rute for p in d["pts"]]
            ele = np.concatenate([d["ele"] for d in rute])
            jarak = np.concatenate([[0], np.cumsum([haversine(a, b) for a, b in zip(pts, pts[1:])])])
            naik, turun = naik_turun(list(ele))
            n = min(160, len(pts))
            ix = np.linspace(0, len(pts) - 1, n).round().astype(int)
            via_info.append({
                "nama": nama, "basecamp": [round(v["xy"][0], 5), round(v["xy"][1], 5)],
                "jarak_km": round(jarak[-1] / 1000, 2), "naik_m": round(naik),
                "ele_awal": round(float(ele[0])), "ele_puncak": round(float(ele.max())),
                "segmen": sorted({d["id"] for d in v["anggota"]}), "rute": [d["id"] for d in rute],
                "profil": [[round(float(jarak[k]) / 1000, 3), round(float(ele[k])), round(pts[k][0], 5), round(pts[k][1], 5)] for k in ix],
            })
        tertinggi = max((v["ele_puncak"] for v in via_info), default=0)
        if resmi:  # via resmi hanya dibuang bila track-nya terlalu pendek
            # buang yang terlalu pendek atau tidak naik dari jangkarnya (track jalan desa, bukan pendakian)
            buang = {v["nama"] for v in via_info if v["jarak_km"] < 0.5 or v["ele_puncak"] < ele_jangkar.get(v["nama"], 0) + 150
                     or tertinggi - v["ele_puncak"] > 1000}
            for n in resmi:
                if n not in {v["nama"] for v in via_info} - buang:
                    print(f"  ! {gid}: via {n} tidak punya track yang cocok")
        else:
            buang = {v["nama"] for v in via_info if v["jarak_km"] < 1 or tertinggi - v["ele_awal"] < 400}
        via_info = [v for v in via_info if v["nama"] not in buang]
        for d in data:
            d["via"] = [n for n in d["via"] if n not in buang]
        via_info.sort(key=lambda x: (-x["ele_puncak"], x["jarak_km"]))

        fitur = []
        total_km = 0
        for d in data:
            pts, ele, jarak = d["pts"], d["ele"], d["jarak"]
            naik, turun = naik_turun(list(ele))
            geom = LineString(pts).simplify(0.00004, preserve_topology=False)
            total_km += jarak[-1] / 1000
            fitur.append({
                "type": "Feature",
                "geometry": {"type": "LineString", "coordinates": [[round(x, 5), round(y, 5)] for x, y in geom.coords]},
                "properties": {
                    "id": d["id"], "via": d["via"] or ["Jalur ditutup" if d["tutup"] else "Jalur penghubung"],
                    "status": "ditutup" if d["tutup"] else None, "jarak_km": round(jarak[-1] / 1000, 2),
                    "naik_m": round(naik), "ele_min": round(float(ele.min())), "ele_max": round(float(ele.max())),
                },
            })
        for w in wpts:
            fitur.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [round(w["xy"][0], 5), round(w["xy"][1], 5)]},
                "properties": {"nama": rapikan_nama(w["nama"]), "jenis": w["jenis"], "ele": w["ele"]},
            })
        fc = {"type": "FeatureCollection",
              "properties": {"gunung": gid, "sumber": "Astacala — Bank Data Jalur Pendakian Gunung; trackgunung.blogspot.com",
                             "dataset": g["sumber"], "elevasi": "Copernicus DEM GLO-30", "via": via_info},
              "features": fitur}
        (OUT / f"{gid}.geojson").write_text(json.dumps(fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        puncak = sorted([w for w in wpts if w["jenis"] == "puncak" and w["ele"]], key=lambda w: -w["ele"])
        ringkas[gid] = {
            "segmen": sum(1 for f in fitur if f["geometry"]["type"] == "LineString"),
            "via": [[v["nama"], v["jarak_km"], v["naik_m"], v["ele_awal"], v["ele_puncak"], len(v["segmen"])] for v in via_info],
            "tanpa_via": sum(1 for d in data if not d["via"]),
            "waypoint": len(wpts), "total_km": round(total_km, 1),
            "basecamp": sorted({rapikan_nama(w["nama"]) for w in wpts if w["jenis"] == "basecamp"}),
            "puncak_wpt": [[rapikan_nama(w["nama"]), w["xy"][1], w["xy"][0], w["ele"]] for w in puncak[:4]],
            "kb": round((OUT / f"{gid}.geojson").stat().st_size / 1024),
        }
        print(f"{gid:13s} via={len(via_info):2d} lepas={ringkas[gid]['tanpa_via']:2d} seg={ringkas[gid]['segmen']:3d} wpt={len(wpts):3d} km={total_km:6.1f} {ringkas[gid]['kb']} KB", flush=True)
    dem.simpan()
    (ROOT / "data" / "ringkasan_jalur.json").write_text(json.dumps(ringkas, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
