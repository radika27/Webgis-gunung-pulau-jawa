// Alat studio (hanya dimuat saat 3D dibuka di tab sendiri): jalur sendiri, atur tampilan, ekspor.
(function () {
const A = window.ATLAS, { T, R, scene, cam, ctl, G, GAYA, VIA, rute, jalur, titik, W, H, K, VE, BASE, MX, MY, lon0, lat0 } = A;
const $ = (id) => document.getElementById(id);
const el = (tag, atribut = {}, ...anak) => { const e = Object.assign(document.createElement(tag), atribut); e.append(...anak); return e; };
const angka = (n, d = 0) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const baca = (k, kosong) => { try { return JSON.parse(localStorage.getItem(k)) ?? kosong; } catch { return kosong; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* penyimpanan penuh atau diblokir */ } };

document.head.appendChild(el('style', { textContent: `
#rekam .kepala{flex-wrap:wrap}#rekam .kepala button{flex:1 1 30%}
#rekam:not(.tutup){width:264px}#rekam.tutup{width:264px}
#rekam input[type=text],#rekam input[type=number]{width:100%;box-sizing:border-box;margin-top:3px;background:#24405f;color:#fff;border:0;border-radius:7px;padding:5px;font:inherit}
#rekam [data-isi] label{display:block;margin-top:6px}#rekam .ket{font-size:11px;color:#aabfd7;margin-top:6px}
#rekam .hasil a{display:block;text-align:center;background:#1e8449;color:#fff;border-radius:7px;padding:7px;margin-top:5px;text-decoration:none}
.jalurKu{display:flex;align-items:center;gap:6px;margin-top:2px}.jalurKu b{flex:1;cursor:pointer;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jalurKu i{width:14px;height:4px;border-radius:2px}.jalurKu button{padding:0 6px}
#skala{position:fixed;z-index:3;font-size:11px;color:#fff;text-align:center;background:rgba(12,22,38,.82);border-radius:6px;padding:3px 8px;pointer-events:none}
#skala i{display:block;height:5px;border:2px solid #fff;border-top:0;margin:2px auto 0}
body.menggambar canvas{cursor:crosshair}
@media(max-width:700px){#rekam.tutup,#rekam:not(.tutup){width:min(264px,calc(100vw - 16px))}}` }));

const kartu = $('rekam'), kepala = kartu.querySelector('.kepala');
function tab(nama, judul, ...isi) {
  kepala.appendChild(el('button', { textContent: judul, onclick: () => A.bukaCard(nama) }));
  const d = el('div', {}, ...isi); d.dataset.isi = nama; kartu.appendChild(d); return d;
}
const baris = (...anak) => el('div', { className: 'row' }, ...anak);
const tombol = (teks, aksi) => el('button', { textContent: teks, onclick: aksi });
const ket = (teks) => el('div', { className: 'ket', textContent: teks });
const centang = (teks, nyala, aksi) => { const i = el('input', { type: 'checkbox', checked: nyala }); if (aksi) i.onchange = aksi; return [el('label', {}, i, ' ' + teks), i]; };
const geser = (teks, min, maks, langkah, nilai, aksi) => { const i = el('input', { type: 'range', min, max: maks, step: langkah, value: nilai }); i.oninput = aksi; return [el('label', {}, teks, i), i]; };

/* ------------------------------------------------------------------ jalur sendiri */
const kunciJalur = `jalur3d:${G.id}`, WARNA = ['#ff4dd2', '#39ff88', '#ffe14d', '#4df0ff', '#ff9d4d', '#c59bff'];
let milik = [];                                            // {nama, warna, ll:[[lon,lat]]}
const lokalKeLL = (x, y) => [x / MX + lon0, y / MY + lat0];
const didalam = (u) => Math.abs(u[0]) <= W * 500 && Math.abs(u[1]) <= H * 500;
const jarak = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const meter = (u) => A.tinggi(u[0] / 1000, -u[1] / 1000) * 1000 / VE + BASE;

function profilDari(utm) {
  const titikRapat = [utm[0]];
  for (let i = 1; i < utm.length; i++) {
    const a = utm[i - 1], b = utm[i], m = Math.max(1, Math.ceil(jarak(a, b) / 40));
    for (let n = 1; n <= m; n++) titikRapat.push([a[0] + (b[0] - a[0]) * n / m, a[1] + (b[1] - a[1]) * n / m]);
  }
  let km = 0, naik = 0, acuan = meter(titikRapat[0]);
  return {
    profil: titikRapat.map((u, i) => {
      if (i) km += jarak(titikRapat[i - 1], u) / 1000;
      const h = meter(u);
      if (Math.abs(h - acuan) > 5) { if (h > acuan) naik += h - acuan; acuan = h; } // abaikan riak DEM
      return [km, h, ...lokalKeLL(...u)];
    }), naik,
  };
}

const daftarKu = el('div'), pesanJalur = ket('');
function pasang(data) {
  const utm = data.ll.map((c) => A.lokal(c[0], c[1]));
  const { profil, naik } = profilDari(utm), km = profil[profil.length - 1][0];
  const via = { nama: data.nama, profil, jarak_km: km, naik_m: naik, ele_awal: profil[0][1], ele_puncak: Math.max(...profil.map((p) => p[1])) };
  const r = { nama: data.nama, warna: data.warna, km, utm };
  const j = { r, tube: A.tabung(utm, data.warna, .032), on: true, isi: [], semua: {}, sendiri: true };
  VIA.push(via); rute.push(r); jalur.push(j);
  j.kotak = el('input', { type: 'checkbox', checked: true, onchange: () => { j.on = j.kotak.checked; A.segarkan(); } });
  j.baris = el('div', { className: 'jalurKu' }, j.kotak, el('i', { style: `background:${data.warna}` }),
    el('b', { textContent: data.nama, title: 'Lihat profil elevasi', onclick: () => A.bukaProfil(jalur.indexOf(j)) }),
    el('small', { textContent: angka(km, 1) + ' km' }), tombol('✕', () => hapus(j)));
  j.data = data; daftarKu.appendChild(j.baris);
  A.pilihanProfil(); A.segarkan();
  $('semua').parentNode.style.display = '';
}
function hapus(j) {
  if (!confirm(`Hapus jalur "${j.r.nama}"?`)) return;
  const n = jalur.indexOf(j);
  scene.remove(j.tube); j.tube.geometry.dispose(); j.baris.remove();
  VIA.splice(n, 1); rute.splice(n, 1); jalur.splice(n, 1);
  milik = milik.filter((d) => d !== j.data); simpan(kunciJalur, milik);
  A.pilihanProfil(); A.tutupProfil(); A.segarkan();
}
function tambah(nama, ll) {
  const diBlok = ll.filter((c) => didalam(A.lokal(c[0], c[1])));
  if (diBlok.length < 2) return false;
  const data = { nama: nama.slice(0, 60) || `Jalur ${milik.length + 1}`, warna: WARNA[milik.length % WARNA.length], ll: diBlok };
  milik.push(data); simpan(kunciJalur, milik); pasang(data);
  pesanJalur.textContent = diBlok.length < ll.length ? `${ll.length - diBlok.length} titik di luar medan tidak dipakai.` : 'Tersimpan di browser ini.';
  return true;
}

// gambar langsung di medan
let draf = null;
const bolaDraf = new T.SphereGeometry(.05 * K, 10, 8), matDraf = new T.MeshBasicMaterial({ color: 0xffffff });
const namaBaru = el('input', { type: 'text', placeholder: 'Nama jalur', maxLength: 60 });
const tMulai = tombol('✏️ Gambar di medan', () => mulaiGambar()), tSelesai = tombol('✔ Selesai', () => selesai()),
  tUrung = tombol('↶ Hapus titik', () => { draf.ll.pop(); segarDraf(); }), tBatal = tombol('Batal', () => akhiriGambar());
const alatGambar = baris(tSelesai, tUrung, tBatal); alatGambar.style.display = 'none';
function segarDraf() {
  draf.grup.clear();
  const utm = draf.ll.map((c) => A.lokal(c[0], c[1]));
  for (const u of utm) { const m = new T.Mesh(bolaDraf, matDraf); m.position.copy(A.dunia(u, .05 * K)); draf.grup.add(m); }
  if (utm.length > 1) { const t = A.tabung(utm, '#ffffff', .016); scene.remove(t); draf.grup.add(t); }
  pesanJalur.textContent = `${utm.length} titik. Klik medan untuk menambah; seret tetap memutar.`;
}
function mulaiGambar() {
  draf = { ll: [], grup: new T.Group() }; scene.add(draf.grup);
  GAYA.menggambar = true; document.body.classList.add('menggambar');
  alatGambar.style.display = ''; tMulai.style.display = 'none'; segarDraf();
}
function akhiriGambar() {
  scene.remove(draf.grup); draf = null; GAYA.menggambar = false; document.body.classList.remove('menggambar');
  alatGambar.style.display = 'none'; tMulai.style.display = ''; pesanJalur.textContent = '';
}
function selesai() {
  if (draf.ll.length < 2) { pesanJalur.textContent = 'Butuh minimal 2 titik.'; return; }
  const ll = draf.ll; akhiriGambar(); tambah(namaBaru.value.trim(), ll); namaBaru.value = '';
}
let turun = null;
const sinar = new T.Raycaster();
R.domElement.addEventListener('pointerdown', (e) => { turun = [e.clientX, e.clientY]; });
R.domElement.addEventListener('pointerup', (e) => {
  if (!draf || e.button !== 0 || !turun || Math.hypot(e.clientX - turun[0], e.clientY - turun[1]) > 5) return;
  sinar.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
  const kena = sinar.intersectObject(A.medan)[0];
  if (kena) { draf.ll.push(lokalKeLL(kena.point.x * 1000, -kena.point.z * 1000)); segarDraf(); }
});

// impor GPX / KML / GeoJSON
function uraikan(teks, namaFile) {
  const dasar = namaFile.replace(/\.[^.]+$/, ''), hasil = [];
  if (/^\s*[{[]/.test(teks)) {
    const lihat = (o, nama) => {
      if (!o) return;
      if (o.type === 'FeatureCollection') o.features.forEach((f) => lihat(f, nama));
      else if (o.type === 'Feature') lihat(o.geometry, o.properties?.name || o.properties?.nama || nama);
      else if (o.type === 'LineString') hasil.push({ nama, ll: o.coordinates });
      else if (o.type === 'MultiLineString') o.coordinates.forEach((c) => hasil.push({ nama, ll: c }));
    };
    lihat(JSON.parse(teks), dasar);
  } else {
    const x = new DOMParser().parseFromString(teks, 'application/xml');
    if (x.querySelector('parsererror')) throw new Error('isi file tidak bisa dibaca');
    for (const s of x.querySelectorAll('trkseg, rte'))
      hasil.push({ nama: s.closest('trk, rte')?.querySelector('name')?.textContent || dasar, ll: [...s.querySelectorAll('trkpt, rtept')].map((p) => [+p.getAttribute('lon'), +p.getAttribute('lat')]) });
    for (const s of x.querySelectorAll('LineString'))
      hasil.push({ nama: s.closest('Placemark')?.querySelector('name')?.textContent || dasar, ll: s.querySelector('coordinates').textContent.trim().split(/\s+/).map((c) => c.split(',').slice(0, 2).map(Number)) });
  }
  return hasil.map((h) => ({ nama: h.nama.trim(), ll: h.ll.map((c) => [c[0], c[1]]).filter((c) => c.every(Number.isFinite)) })).filter((h) => h.ll.length > 1);
}
const berkas = el('input', { type: 'file', accept: '.gpx,.kml,.geojson,.json', hidden: true });
berkas.onchange = async () => {
  const f = berkas.files[0]; berkas.value = '';
  if (!f) return;
  try {
    if (f.size > 5e6) throw new Error('file lebih dari 5 MB');
    const garis = uraikan(await f.text(), f.name), masuk = garis.filter((g) => tambah(g.nama, g.ll)).length;
    if (!garis.length) throw new Error('tidak ada garis jalur di dalamnya');
    if (!masuk) throw new Error('semua jalur berada di luar medan gunung ini');
    pesanJalur.textContent = `${masuk} jalur ditambahkan dari ${f.name}.`;
  } catch (e) { pesanJalur.textContent = 'Gagal impor: ' + e.message; }
};
tab('jalur', '➕ Jalur', el('label', {}, 'Nama jalur', namaBaru), baris(tMulai, tombol('📂 Impor file', () => berkas.click())), alatGambar, berkas, daftarKu, pesanJalur,
  ket('Impor GPX, KML, atau GeoJSON. Elevasi dan profil dihitung dari medan 3D. Jalur hanya tersimpan di browser ini.'));

/* ------------------------------------------------------------------ tampilan */
const kunciGaya = `tampilan3d:${G.id}`, asal = { judul: A.nama(), sub: '', skalaJudul: 1, label: 1, batang: false, kompas: true, permukaan: 'citra', kontur: false, minor: 50, major: 250 };
const gaya = { ...asal, ...baca(kunciGaya, {}) };
const judulH1 = document.querySelector('#judul h1'), subJudul = el('div', { id: 'subJudul' }); judulH1.after(subJudul);
const skalaLayar = el('div', { id: 'skala' }); document.body.appendChild(skalaLayar);
function panjangSkala(pxMaks) {                             // jarak bulat terpanjang yang muat, di pusat tampilan
  const mPerPx = 2 * cam.position.distanceTo(ctl.target) * Math.tan(cam.fov * Math.PI / 360) / innerHeight * 1000;
  const maks = mPerPx * pxMaks, p = 10 ** Math.floor(Math.log10(maks));
  const m = [5, 2, 1].map((n) => n * p).find((n) => n <= maks);
  return { px: m / mPerPx, teks: m >= 1000 ? `${angka(m / 1000)} km` : `${angka(m)} m` };
}
function gambarSkala() {
  skalaLayar.style.display = gaya.batang ? '' : 'none';
  if (!gaya.batang) return;
  const s = panjangSkala(130);
  skalaLayar.innerHTML = `${s.teks} <small>di pusat tampilan</small><i style="width:${s.px.toFixed(0)}px"></i>`;
  const w = skalaLayar.offsetWidth, h = skalaLayar.offsetHeight, x = (innerWidth - w) / 2;
  const card = ['judul', 'menu', 'profil', 'rekam', 'buka', 'kredit'].map((i) => $(i).getBoundingClientRect()).filter((r) => r.width && r.height);
  let y = innerHeight - h - 6;
  for (let lagi = true; lagi;) { lagi = false; for (const r of card) if (x < r.right && x + w > r.left && y < r.bottom && y + h > r.top) { y = r.top - h - 6; lagi = true; } }
  Object.assign(skalaLayar.style, { left: x + 'px', top: y + 'px', visibility: y < 60 ? 'hidden' : 'visible' });
}
GAYA.tambahan = (c, w, h, k, u) => {                       // ikut tergambar di PNG dan video
  if (!gaya.batang) return;
  const s = panjangSkala(130), px = s.px * k, x = w / 2 - px / 2, y = h - 30 * u, teks = `${s.teks} (di pusat tampilan)`;
  c.save(); c.textAlign = 'center'; c.font = `${12 * u}px "Segoe UI",sans-serif`;
  const lebar = Math.max(px, c.measureText(teks).width) + 20 * u;
  c.fillStyle = 'rgba(12,22,38,.82)'; c.fillRect(w / 2 - lebar / 2, y - 24 * u, lebar, 36 * u);
  c.fillStyle = '#fff'; c.fillText(teks, w / 2, y - 11 * u);
  c.strokeStyle = '#fff'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x, y - 2 * u); c.lineTo(x, y + 5 * u); c.lineTo(x + px, y + 5 * u); c.lineTo(x + px, y - 2 * u); c.stroke();
  c.restore();
};
function terapkan() {
  A.setNama(gaya.judul || asal.judul); judulH1.textContent = gaya.judul || asal.judul; judulH1.style.fontSize = 19 * gaya.skalaJudul + 'px';
  subJudul.textContent = gaya.sub; GAYA.sub = gaya.sub; GAYA.judul = gaya.skalaJudul; GAYA.label = gaya.label;
  for (const o of titik) { o.d.style.zoom = gaya.label; o.w = o.h = 0; }
  $('kompas').style.display = gaya.kompas ? '' : 'none';
  terapkanPermukaan(); simpan(kunciGaya, gaya); gambarSkala();
}
const iJudul = el('input', { type: 'text', maxLength: 80, value: gaya.judul }), iSub = el('input', { type: 'text', maxLength: 100, value: gaya.sub, placeholder: 'Contoh: pendakian 3 Mei' });
iJudul.oninput = () => { gaya.judul = iJudul.value; terapkan(); }; iSub.oninput = () => { gaya.sub = iSub.value; terapkan(); };
const [lJudul, sJudul] = geser('Ukuran judul', .7, 2, .1, gaya.skalaJudul, () => { gaya.skalaJudul = +sJudul.value; terapkan(); });
const [lLabel, sLabel] = geser('Ukuran label', .7, 1.8, .1, gaya.label, () => { gaya.label = +sLabel.value; terapkan(); });
const [lBatang, cBatang] = centang('Batang skala', gaya.batang, () => { gaya.batang = cBatang.checked; terapkan(); });
const [lKompas, cKompas] = centang('Kompas di layar', gaya.kompas, () => { gaya.kompas = cKompas.checked; terapkan(); });
const iLebih = el('select', {}, ...[1, 1.7, 2.5, 3.5].map((n) => new Option(n === 1 ? '1× (bentuk asli)' : `${angka(n, 1)}×`, n, false, n === VE)));
iLebih.onchange = () => { try { localStorage.setItem('lebih3d', iLebih.value); } catch { /* diblokir */ } location.reload(); };
const tampilan = tab('tampilan', '🎨 Tampilan', el('label', {}, 'Judul', iJudul), el('label', {}, 'Keterangan di bawah judul', iSub), lJudul, lLabel, lBatang, lKompas,
  el('label', {}, 'Tinggi dilebihkan (memuat ulang)', iLebih),
  baris(tombol('Kembalikan awal', () => {
    Object.assign(gaya, asal); iJudul.value = gaya.judul; iSub.value = ''; sJudul.value = sLabel.value = 1; cBatang.checked = false; cKompas.checked = true; isiPermukaan(); terapkan();
  })));
$('kredit').textContent = $('kredit').textContent.replace('1,7×', angka(VE, 1) + '×');

/* ------------------------------------------------------------------ permukaan medan */
const kredit = $('kredit'), kreditAsal = kredit.textContent, matMedan = A.medan.material, texCitra = matMedan.map;
const lebarP = Math.min(2048, A.cvCitra.width), tinggiP = Math.round(lebarP * H / W);
let grid = null;
function elevasiGrid() {                                    // elevasi (m) tiap piksel tekstur, dihitung sekali
  if (grid) return grid;
  grid = new Float32Array(lebarP * tinggiP);
  const { hDem, cvDem } = A, sx = (cvDem.width - 1.001) / (lebarP - 1), sy = (cvDem.height - 1.001) / (tinggiP - 1);
  for (let y = 0; y < tinggiP; y++) for (let x = 0; x < lebarP; x++) {
    const u = x * sx, v = y * sy, i = u | 0, j = v | 0, a = u - i, b = v - j;
    grid[y * lebarP + x] = Math.max(0, (hDem(i, j) * (1 - a) + hDem(i + 1, j) * a) * (1 - b) + (hDem(i, j + 1) * (1 - a) + hDem(i + 1, j + 1) * a) * b);
  }
  return grid;
}
let puncakM = -Infinity; for (const h of A.dem) puncakM = Math.max(puncakM, h);
const TANGGA = [[0, [46, 110, 70]], [.22, [116, 160, 80]], [.42, [214, 201, 112]], [.62, [178, 124, 72]], [.82, [126, 92, 82]], [1, [245, 243, 240]]];
function warnaTinggi(t) {
  let i = 1; while (i < TANGGA.length - 1 && t > TANGGA[i][0]) i++;
  const [a, ca] = TANGGA[i - 1], [b, cb] = TANGGA[i], f = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return ca.map((c, n) => c + (cb[n] - c) * f);
}
function lukisPermukaan() {
  const cv = el('canvas', { width: lebarP, height: tinggiP }), c = cv.getContext('2d');
  if (gaya.permukaan === 'citra') c.drawImage(A.cvCitra, 0, 0, lebarP, tinggiP);
  const dasarCitra = gaya.permukaan === 'citra', g = elevasiGrid();
  const img = c.getImageData(0, 0, lebarP, tinggiP), d = img.data;
  const az = +$('az').value * Math.PI / 180, alt = +$('el').value * Math.PI / 180;
  const Lx = Math.sin(az) * Math.cos(alt), Ly = Math.cos(az) * Math.cos(alt), Lz = Math.sin(alt);
  const dx = W * 1000 / lebarP, dy = H * 1000 / tinggiP, { minor, major } = gaya;
  const garis = gaya.kontur || gaya.permukaan === 'kontur';
  const indeks = [];                                            // piksel garis major, digambar paling akhir
  // apakah garis kontur berselang s melewati piksel ini (0 = dimatikan)
  const lintas = (s, h, kanan, bawah) => s > 0 && (Math.floor(h / s) !== Math.floor(kanan / s) || Math.floor(h / s) !== Math.floor(bawah / s));
  const campur = (q, warna, a) => { for (let m = 0; m < 3; m++) d[q + m] = d[q + m] * (1 - a) + warna[m] * a; };
  for (let y = 0; y < tinggiP; y++) for (let x = 0; x < lebarP; x++) {
    const k = y * lebarP + x, p = k * 4, h = g[k];
    const kanan = g[x < lebarP - 1 ? k + 1 : k], bawah = g[y < tinggiP - 1 ? k + lebarP : k];
    if (!dasarCitra) {
      const gx = (kanan - g[x > 0 ? k - 1 : k]) / (2 * dx), gy = (g[y > 0 ? k - lebarP : k] - bawah) / (2 * dy);
      const terang = Math.max(0, (-gx * Lx - gy * Ly + Lz) / Math.hypot(gx, gy, 1));
      let rgb;
      if (gaya.permukaan === 'hitamputih') { const n = 50 + 200 * terang; rgb = [n, n, n]; }
      else if (gaya.permukaan === 'gradien') rgb = warnaTinggi((h - BASE) / (puncakM - BASE)).map((n) => n * (.55 + .6 * terang));
      else rgb = [238, 232, 214].map((n) => n * (.82 + .2 * terang));
      d[p] = rgb[0]; d[p + 1] = rgb[1]; d[p + 2] = rgb[2]; d[p + 3] = 255;
    }
    if (!garis) continue;
    if (lintas(major, h, kanan, bawah)) indeks.push(x, y);
    else if (lintas(minor, h, kanan, bawah)) campur(p, dasarCitra ? [255, 255, 255] : [150, 100, 55], dasarCitra ? .45 : .75);
  }
  const tua = dasarCitra ? [255, 226, 120] : [74, 36, 10];
  const tanda = new Uint8Array(lebarP * tinggiP);              // supaya piksel major tidak dicampur dua kali
  for (let n = 0; n < indeks.length; n += 2)
    for (let y = indeks[n + 1] - 1; y <= indeks[n + 1] + 1; y++) for (let x = indeks[n] - 1; x <= indeks[n] + 1; x++) {
      const k = y * lebarP + x;
      if (x >= 0 && y >= 0 && x < lebarP && y < tinggiP && !tanda[k]) { tanda[k] = 1; campur(k * 4, tua, .95); }
    }
  c.putImageData(img, 0, 0);
  dasarTeks = null;
  if (garis && major > 0) { kumpulkanTeks(indeks, major); dasarTeks = cv; }
  return cv;
}

// keterangan ketinggian kontur major: dilukis pada permukaan medan, searah garisnya, sekali per ketinggian
const tinggiPx = (x, y) => grid[Math.max(0, Math.min(tinggiP - 1, Math.round(y))) * lebarP + Math.max(0, Math.min(lebarP - 1, Math.round(x)))];
const lereng = (x, y) => [(tinggiPx(x + 3, y) - tinggiPx(x - 3, y)) / 6, (tinggiPx(x, y + 3) - tinggiPx(x, y - 3)) / 6];
function telusuri(x, y, level, arah) {                      // berjalan menyusuri garis kontur dari (x, y)
  const jejak = [];
  let lx = 0, ly = 0;
  for (let i = 0; i < 8; i++) {
    const [gx, gy] = lereng(x, y), g = Math.hypot(gx, gy);
    if (g < .05) break;
    let tx = -gy / g * arah, ty = gx / g * arah;
    if (i && tx * lx + ty * ly < 0) break;                  // garis berbalik tajam
    x += tx * 8; y += ty * 8; lx = tx; ly = ty;
    for (let n = 0; n < 2; n++) {                           // kembalikan titik ke garisnya
      const [ax, ay] = lereng(x, y), g2 = ax * ax + ay * ay || 1, beda = tinggiPx(x, y) - level;
      x -= Math.max(-4, Math.min(4, beda * ax / g2)); y -= Math.max(-4, Math.min(4, beda * ay / g2));
    }
    jejak.push([x, y]);
  }
  return jejak;
}
function kumpulkanTeks(piksel, s) {
  const sisi = Math.round(lebarP / 24), petak = new Set();
  calonTeks = new Map();
  for (let n = 0; n < piksel.length; n += 2) {              // cari ruas garis yang cukup lurus untuk ditulisi
    const x = piksel[n], y = piksel[n + 1];
    if (x < 90 || y < 90 || x > lebarP - 90 || y > tinggiP - 90) continue;
    const level = Math.round(tinggiPx(x, y) / s) * s;
    if (level <= 0 || Math.abs(tinggiPx(x, y) - level) > s * .2) continue;
    const id = `${level}/${x / sisi | 0}/${y / sisi | 0}`;
    if (petak.has(id)) continue;
    const kiri = telusuri(x, y, level, -1), kanan = telusuri(x, y, level, 1);
    if (kiri.length < 6 || kanan.length < 6) continue;
    const a = kiri[kiri.length - 1], b = kanan[kanan.length - 1], panjang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let bengkok = 0;
    for (const q of [...kiri, [x, y], ...kanan]) bengkok = Math.max(bengkok, Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / (panjang || 1));
    if (panjang < 90 || bengkok > 18) continue;
    petak.add(id);
    if (!calonTeks.has(level)) calonTeks.set(level, []);
    calonTeks.get(level).push({ x, y, sudut: Math.atan2(b[1] - a[1], b[0] - a[0]), bengkok });
  }
}
// teks digambar ulang tiap arah pandang berganti (per 45 derajat): dipilih di sisi yang menghadap kamera dan tidak terbalik
let calonTeks = new Map(), dasarTeks = null, sektor = 0;
const arahPandang = () => Math.round(ctl.getAzimuthalAngle() / (Math.PI / 4));
function tulisTeks(cv) {
  const c = cv.getContext('2d'), skala = cv.width / lebarP, az = sektor * Math.PI / 4, sn = Math.sin(az), cs = Math.cos(az);
  c.drawImage(dasarTeks, 0, 0, cv.width, cv.height);
  const jalurPx = rute.flatMap((r) => r.utm.map((u) => [(u[0] / 1000 / W + .5) * lebarP, (.5 - u[1] / 1000 / H) * tinggiP]));
  const [halo, huruf] = warnaLabel(), dipakai = [];
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = `600 ${7 * skala}px "Segoe UI",sans-serif`; c.lineWidth = 1.7 * skala; c.strokeStyle = halo; c.fillStyle = huruf;
  for (const level of [...calonTeks.keys()].sort((a, b) => b - a)) {                         // satu teks per ketinggian
    const urut = calonTeks.get(level).map((d) => {
      let miring = Math.atan2(Math.sin(d.sudut + az), Math.cos(d.sudut + az));                // kemiringan seperti terlihat di layar
      if (miring > Math.PI / 2) miring -= Math.PI; else if (miring < -Math.PI / 2) miring += Math.PI;
      const dx = d.x - lebarP / 2, dy = d.y - tinggiP / 2, depan = dx * sn + dy * cs, samping = dx * cs - dy * sn;
      return { ...d, putar: miring - az, nilai: d.bengkok * 8 + Math.abs(miring) * 180 + Math.abs(samping) * .3 + Math.abs(depan - tinggiP * .18) * .3 };
    }).filter((d) => !dipakai.some((q) => Math.hypot(q.x - d.x, q.y - d.y) < 80)).sort((a, b) => a.nilai - b.nilai);
    const d = urut.find((d) => !jalurPx.some(([x, y]) => Math.abs(x - d.x) < 30 && Math.abs(y - d.y) < 18)) || urut[0];
    if (!d) continue;
    dipakai.push(d);
    c.save(); c.translate(d.x * skala, d.y * skala); c.rotate(d.putar); c.strokeText(`${angka(level)} m`, 0, 0); c.fillText(`${angka(level)} m`, 0, 0); c.restore();
  }
  c.restore();
  return cv;
}
function permukaanBerteks() {                              // kanvas 2x supaya teks kecil tetap tajam
  const skala = Math.min(2, R.capabilities.maxTextureSize / Math.max(lebarP, tinggiP));
  sektor = arahPandang();
  return tulisTeks(el('canvas', { width: Math.round(lebarP * skala), height: Math.round(tinggiP * skala) }));
}
function ikutiArah() {
  if (!dasarTeks || arahPandang() === sektor) return;
  sektor = arahPandang(); tulisTeks(matMedan.map.image); matMedan.map.needsUpdate = true;
}
const warnaLabel = () => gaya.permukaan === 'citra' ? ['#241a02', '#ffe278'] : ['#fbf6e8', '#3a1a04'];   // [halo, huruf]
let kunciLukis = '';
function terapkanPermukaan() {
  const polos = gaya.permukaan === 'citra' && !gaya.kontur;
  const kunci = polos ? 'citra' : [gaya.permukaan, gaya.kontur, gaya.minor, gaya.major, $('az').value, $('el').value].join();
  if (kunci === kunciLukis) return;
  kunciLukis = kunci;
  let tex = texCitra;
  if (polos) dasarTeks = null;
  if (!polos) { const lukisan = lukisPermukaan(); tex = new T.CanvasTexture(dasarTeks ? permukaanBerteks() : lukisan); tex.encoding = T.sRGBEncoding; tex.anisotropy = texCitra.anisotropy; }
  if (matMedan.map !== texCitra) matMedan.map.dispose();
  matMedan.map = tex; matMedan.needsUpdate = true;
  kredit.textContent = (gaya.permukaan === 'citra' ? kreditAsal : kreditAsal.replace(/Citra:[^•]*•\s*/, '')).replace('1,7×', angka(VE, 1) + '×');
  GAYA.kredit = gaya.permukaan === 'citra' ? '' : 'Terrain Tiles (AWS) • Jalur: Astacala';
  legenda.style.display = gaya.permukaan === 'gradien' ? '' : 'none';
}
const iPermukaan = el('select', {}, ...[['citra', 'Citra satelit'], ['hitamputih', 'Hillshade hitam-putih'], ['gradien', 'Gradien ketinggian'], ['kontur', 'Peta kontur']].map(([v, t]) => new Option(t, v)));
const pilihan = (daftar) => el('select', {}, ...daftar.map((n) => new Option(n ? `${angka(n, n % 1 ? 1 : 0)} m` : 'Tidak ada', n)));
const iMinor = pilihan([0, 12.5, 25, 50, 100]), iMajor = pilihan([0, 100, 250, 500, 1000]);
const [lKontur, cKontur] = centang('Tambahkan garis kontur', false);
const legenda = el('div', {}, el('div', { style: `height:10px;border-radius:3px;margin-top:6px;background:linear-gradient(90deg,${TANGGA.map(([t, c]) => `rgb(${c}) ${t * 100}%`)})` }),
  el('div', { className: 'ket', style: 'display:flex;justify-content:space-between;margin:2px 0 0' }, el('span', { textContent: angka(BASE) + ' m' }), el('span', { textContent: angka(puncakM) + ' m' })));
function isiPermukaan() { iPermukaan.value = gaya.permukaan; iMinor.value = gaya.minor; iMajor.value = gaya.major; cKontur.checked = gaya.kontur; }
iPermukaan.onchange = () => { gaya.permukaan = iPermukaan.value; terapkan(); };
iMinor.onchange = () => { gaya.minor = +iMinor.value; terapkan(); };
iMajor.onchange = () => { gaya.major = +iMajor.value; terapkan(); };
cKontur.onchange = () => { gaya.kontur = cKontur.checked; terapkan(); };

/* ------------------------------------------------------------------ pisahkan card: jalur di kiri, pengaturan di kanan */
const menu = $('menu'), pandang = $('pandang'), nyala = $('bPos').parentNode, geserAsli = menu.querySelector('.studio');
menu.querySelector('#jalur').after(daftarKu);
tampilan.prepend(el('label', {}, 'Permukaan medan', iPermukaan), legenda, lKontur, el('label', {}, 'Kontur minor (garis tipis)', iMinor), el('label', {}, 'Kontur major (garis tebal)', iMajor),
  el('label', {}, 'Sudut pandang'), pandang, nyala, geserAsli);
$('buka').textContent = '☰ Jalur';
for (const i of ['az', 'el']) $(i).addEventListener('change', terapkanPermukaan);

/* ------------------------------------------------------------------ ekspor */
const hasil = el('div', { className: 'hasil' });
const cap = () => new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
let urlLama = null;
function tawarkan(blob, akhiran) {
  if (urlLama) URL.revokeObjectURL(urlLama);
  urlLama = URL.createObjectURL(blob);
  const nama = `${G.id}3D_${cap()}.${akhiran}`, mb = blob.size / 1e6;
  hasil.replaceChildren(el('a', { href: urlLama, download: nama, textContent: `⬇ Simpan ${akhiran.toUpperCase()} (${mb < .1 ? angka(blob.size / 1e3) + ' KB' : angka(mb, 1) + ' MB'})` }));
  return nama;
}
const dipilih = () => jalur.map((j, n) => ({ j, via: VIA[n] })).filter((x) => x.j.on);
const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const adaJalur = (d) => { if (!d.length) hasil.replaceChildren(ket('Nyalakan minimal satu jalur di daftar dulu.')); return d.length; };
function eksporGPX() {
  const d = dipilih(); if (!adaJalur(d)) return;
  tawarkan(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Atlas Gunung Jawa" xmlns="http://www.topografix.com/GPX/1/1">\n`,
    ...d.map(({ via }) => `<trk><name>${xml(via.nama)}</name><trkseg>\n${via.profil.map((p) => `<trkpt lat="${p[3].toFixed(6)}" lon="${p[2].toFixed(6)}"><ele>${p[1].toFixed(1)}</ele></trkpt>`).join('\n')}\n</trkseg></trk>\n`), '</gpx>\n'],
  { type: 'application/gpx+xml' }), 'gpx');
}
function eksporGeoJSON() {
  const d = dipilih(); if (!adaJalur(d)) return;
  tawarkan(new Blob([JSON.stringify({ type: 'FeatureCollection', features: d.map(({ j, via }) => ({ type: 'Feature',
    properties: { nama: via.nama, jarak_km: +via.jarak_km.toFixed(2), sumber: j.sendiri ? 'buatan sendiri' : 'Bank Data Astacala' },
    geometry: { type: 'LineString', coordinates: via.profil.map((p) => [+p[2].toFixed(6), +p[3].toFixed(6), +p[1].toFixed(1)]) } })) })], { type: 'application/geo+json' }), 'geojson');
}
function eksporCSV() {
  const d = dipilih(); if (!adaJalur(d)) return;
  tawarkan(new Blob(['﻿jalur,km,elevasi_m,lintang,bujur\n', ...d.flatMap(({ via }) => via.profil.map((p) => `"${via.nama.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}",${p[0].toFixed(3)},${p[1].toFixed(1)},${p[3].toFixed(6)},${p[2].toFixed(6)}\n`))], { type: 'text/csv' }), 'csv');
}

// GLB (glTF 2.0 biner): dibaca langsung oleh Blender.
// benda: [{obj, nama, warna, kanvas, png}], kamera: [{nama, obj, fov, aspek, dekat, jauh}], lampu: [{nama, obj, warna, kuat}]
async function tulisGLB(benda, { nama, hak, sy = 1, kamera = [], lampu = [] }) {
  const bagian = [], tampilan = [], akses = [], mesh = [], node = [], bahan = [], gambar = [], petaGambar = new Map(), petaBahan = new Map();
  let panjang = 0;
  const tambahData = (data, target) => {
    const byte = new Uint8Array(data.buffer, data.byteOffset, data.byteLength), isi = Math.ceil(byte.length / 4) * 4;
    tampilan.push({ buffer: 0, byteOffset: panjang, byteLength: byte.length, ...(target && { target }) });
    bagian.push(byte, new Uint8Array(isi - byte.length)); panjang += isi; return tampilan.length - 1;
  };
  const tambahAkses = (data, tipe, n, target, batas) => {
    akses.push({ bufferView: tambahData(data, target), componentType: data instanceof Float32Array ? 5126 : 5125, count: data.length / n, type: tipe, ...batas }); return akses.length - 1;
  };
  for (const { obj, nama: namaBenda, warna, kanvas = null, png = false } of benda) {
    if (kanvas && !petaGambar.has(kanvas)) {
      const mimeType = png ? 'image/png' : 'image/jpeg', b = await new Promise((r) => kanvas.toBlob(r, mimeType, .92));
      if (!b) throw new Error('tekstur terlalu besar untuk perangkat ini');
      gambar.push({ bufferView: tambahData(new Uint8Array(await b.arrayBuffer())), mimeType }); petaGambar.set(kanvas, gambar.length - 1);
    }
    obj.updateWorldMatrix(true, false);
    const g = obj.geometry.clone().applyMatrix4(obj.matrixWorld); g.scale(1, sy, 1); g.computeVertexNormals();
    const pos = new Float32Array(g.attributes.position.array), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    pos.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
    const atribut = { POSITION: tambahAkses(pos, 'VEC3', 3, 34962, { min, max }), NORMAL: tambahAkses(new Float32Array(g.attributes.normal.array), 'VEC3', 3, 34962) };
    if (kanvas) {
      const uv = new Float32Array(g.attributes.uv.array); for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i];
      atribut.TEXCOORD_0 = tambahAkses(uv, 'VEC2', 2, 34962);
    }
    const idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
    if (!petaBahan.has(obj.material)) {                      // benda dengan bahan sama berbagi satu material di Blender
      const m = obj.material, e = m.isMeshStandardMaterial ? m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray() : [0, 0, 0];
      bahan.push({ name: m.name || namaBenda, doubleSided: true, ...(e.some((n) => n > 0) && { emissiveFactor: e.map((n) => Math.min(1, n)) }),
        pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: m.roughness ?? 1, baseColorFactor: [...(warna || m.color.toArray()), 1], ...(kanvas && { baseColorTexture: { index: petaGambar.get(kanvas) } }) } });
      petaBahan.set(m, bahan.length - 1);
    }
    mesh.push({ name: namaBenda, primitives: [{ attributes: atribut, indices: tambahAkses(idx, 'SCALAR', 1, 34963), material: petaBahan.get(obj.material) }] });
    node.push({ name: namaBenda, mesh: mesh.length - 1 }); g.dispose();
  }
  const letak = (obj) => { obj.updateWorldMatrix(true, false); return obj.matrixWorld.toArray(); };
  kamera.forEach((k, i) => node.push({ name: k.nama, camera: i, matrix: letak(k.obj) }));
  lampu.forEach((l, i) => node.push({ name: l.nama, matrix: letak(l.obj), extensions: { KHR_lights_punctual: { light: i } } }));
  const json = { asset: { version: '2.0', generator: 'Atlas Gunung Jawa', copyright: hak },
    scene: 0, scenes: [{ name: nama, nodes: node.map((_, i) => i) }], nodes: node, meshes: mesh, materials: bahan, accessors: akses, bufferViews: tampilan, buffers: [{ byteLength: panjang }],
    ...(gambar.length && { images: gambar, textures: gambar.map((_, source) => ({ source })) }),
    ...(kamera.length && { cameras: kamera.map((k) => ({ name: k.nama, type: 'perspective', perspective: { yfov: k.fov * Math.PI / 180, aspectRatio: k.aspek, znear: k.dekat, zfar: k.jauh } })) }),
    ...(lampu.length && { extensionsUsed: ['KHR_lights_punctual'], extensions: { KHR_lights_punctual: { lights: lampu.map((l) => ({ name: l.nama, type: 'directional', color: l.warna, intensity: l.kuat * 683 })) } } }) };   // 683 lux = 1 W/m2 di Blender
  let teks = new TextEncoder().encode(JSON.stringify(json));
  if (teks.length % 4) { const t = new Uint8Array(Math.ceil(teks.length / 4) * 4).fill(32); t.set(teks); teks = t; }
  const u32 = (...n) => new Uint8Array(Uint32Array.from(n).buffer);
  return new Blob([u32(0x46546c67, 2, 28 + teks.length + panjang), u32(teks.length, 0x4e4f534a), teks, u32(panjang, 0x004e4942), ...bagian], { type: 'model/gltf-binary' });
}

// seluruh medan seperti di layar; 1 satuan = 1 km
function eksporGLB(opsi) {
  const benda = [{ obj: A.medan, nama: 'Medan', warna: opsi.citra ? [1, 1, 1] : [.18, .25, .12], kanvas: opsi.citra ? matMedan.map.image : null }];
  scene.children.filter((o) => o.name === 'dinding').forEach((obj, i) => benda.push({ obj, nama: `Dinding ${i + 1}` }));
  if (opsi.jalur) for (const { j } of dipilih()) benda.push({ obj: j.tube, nama: `Jalur ${j.r.nama}` });
  if (opsi.penanda) for (const o of titik) if ((o.q.jenis === 'puncak' || o.q.jenis === 'basecamp') && o.aktif) benda.push({ obj: o.bola, nama: o.d.textContent });
  return tulisGLB(benda, { nama: A.nama(), sy: opsi.asli ? 1 / VE : 1,
    hak: opsi.citra && gaya.permukaan === 'citra' ? 'Citra (c) Esri, Maxar, Earthstar Geographics; elevasi Terrain Tiles (AWS)' : 'Elevasi Terrain Tiles (AWS)' });
}

function tulisSTL(segi) {                                   // segi: [[titik, titik, titik]] dalam mm
  const buf = new DataView(new ArrayBuffer(84 + segi.length * 50));
  buf.setUint32(80, segi.length, true);
  segi.forEach(([a, b, c], n) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nl = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...nl) || 1;
    [...nl.map((x) => x / l), ...a, ...b, ...c].forEach((x, i) => buf.setFloat32(84 + n * 50 + i * 4, x, true));
  });
  return new Blob([buf.buffer], { type: 'model/stl' });
}

// STL untuk cetak 3D: balok tertutup (permukaan, dinding, alas), sisi terpanjang 150 mm, Z ke atas.
function eksporSTL() {
  const p = A.medan.geometry.attributes.position, NC = A.NC, NR = A.NR, s = 150 / Math.max(W, H), alas = -.55 * K;
  const atas = (k) => [p.getX(k) * s, -p.getZ(k) * s, (p.getY(k) - alas) * s], bawah = (k) => [p.getX(k) * s, -p.getZ(k) * s, 0];
  const segi = [];
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NC - 1; j++) {
    const a = i * NC + j, b = a + 1, c = a + NC, d = c + 1;
    segi.push([atas(a), atas(c), atas(b)], [atas(c), atas(d), atas(b)]);
  }
  const tepi = [];                                          // keliling, berlawanan arah jarum jam dilihat dari atas
  for (let i = 0; i < NR - 1; i++) tepi.push(i * NC);
  for (let j = 0; j < NC - 1; j++) tepi.push((NR - 1) * NC + j);
  for (let i = NR - 1; i > 0; i--) tepi.push(i * NC + NC - 1);
  for (let j = NC - 1; j > 0; j--) tepi.push(j);
  tepi.forEach((a, n) => {
    const b = tepi[(n + 1) % tepi.length];
    segi.push([atas(a), bawah(a), bawah(b)], [atas(a), bawah(b), atas(b)], [[0, 0, 0], bawah(b), bawah(a)]);
  });
  return tulisSTL(segi);
}

const [lCitra, cCitra] = centang('Tekstur permukaan yang tampil', true), [lJalur, cJalur] = centang('Jalur yang menyala', true),
  [lPenanda, cPenanda] = centang('Titik puncak & basecamp', true), [lAsli, cAsli] = centang('Tinggi asli (tidak dilebihkan)', false);
const sibuk = async (fn) => { hasil.replaceChildren(ket('Menyiapkan file…')); try { await new Promise((r) => setTimeout(r, 50)); await fn(); } catch (e) { hasil.replaceChildren(ket('Gagal: ' + e.message)); console.error(e); } };
const iIsi = el('select', {}, new Option('Seluruh medan, seperti di layar', 'penuh'), new Option('Blender: gunung & jalur saja', 'potongan'), new Option('Printer 3D: potongan siap cetak', 'cetak'));
const [lAdegan, cAdegan] = centang('Sertakan kamera & lampu', true);
const opsiPenuh = el('div', {}, lCitra, lJalur, lPenanda, lAsli), slotPoster = el('div'), opsiPoster = el('div', { hidden: true }, slotPoster, lAdegan);
const iLebar = el('input', { type: 'number', min: 40, max: 1000, step: 10, value: 150 }), iAlas = el('input', { type: 'number', min: 1, max: 30, step: 1, value: 4 });
const opsiCetak = el('div', { hidden: true, className: 'dua' }, el('label', {}, 'Lebar model (mm)', iLebar), el('label', {}, 'Tebal alas (mm)', iAlas));
opsiPoster.append(opsiCetak);
const cetak = (jenis) => sibuk(async () => {
  window.POSTER.atur({ lebarMm: +iLebar.value, alasMm: +iAlas.value });
  const { blob, dimensi } = await window.CETAK[jenis === '3mf' ? 'tigaMF' : 'stl'](); tawarkan(blob, jenis);
  hasil.append(ket(`Ukuran jadi ${dimensi.map((n) => angka(n)).join(' × ')} mm (lebar × panjang × tinggi).${Math.max(dimensi[0], dimensi[1]) > 220 ? ' Lebih besar dari meja printer umum (220 mm), pastikan muat.' : ''}`),
    ket(jenis === '3mf' ? 'Buka di Bambu Studio, OrcaSlicer, PrusaSlicer, atau Cura, pilih printer dan filamen, lalu Slice dan Print. Medan dan jalur adalah bagian terpisah, jadi bisa diberi warna filamen berbeda.' : 'STL tidak menyimpan satuan dan warna: pilih milimeter bila ditanya. Untuk jalur beda warna, pakai 3MF.'));
});
const t3MF = tombol('🖨 Printer 3D (.3mf)', () => cetak('3mf')), tSTL = tombol('🖨 Cetak 3D (.stl)', () => (iIsi.value === 'cetak' ? cetak('stl') : sibuk(() => tawarkan(eksporSTL(), 'stl'))));
t3MF.hidden = true;
iIsi.onchange = () => {
  const m = iIsi.value;
  opsiPenuh.hidden = m !== 'penuh'; opsiPoster.hidden = m === 'penuh'; lAdegan.hidden = m === 'cetak'; opsiCetak.hidden = t3MF.hidden = m !== 'cetak';
  tGLB.hidden = m === 'cetak'; tSTL.hidden = m === 'potongan'; hasil.replaceChildren(); window.POSTER?.tempatkan();
};
const tGLB = tombol('🧊 Blender (.glb)', () => sibuk(async () => {
  if (iIsi.value === 'penuh') { tawarkan(await eksporGLB({ citra: cCitra.checked, jalur: cJalur.checked, penanda: cPenanda.checked, asli: cAsli.checked }), 'glb'); return; }
  const nama = tawarkan(await window.POSTER.glb(cAdegan.checked), 'glb');
  hasil.append(el('a', { href: 'data:text/x-python;charset=utf-8,' + encodeURIComponent(window.POSTER.skrip(nama)), download: nama.replace('.glb', '.py'), textContent: '⬇ Simpan skrip penata Blender (.py)' }),
    ket('Simpan keduanya di folder yang sama. Di Blender: tab Scripting > Open > pilih file .py > Run (▶). Model, kamera, lampu, ukuran render, dan warna langsung tertata di scene baru. Tanpa skrip pun .glb bisa diimpor biasa.'));
}));
tab('ekspor', '📦 Ekspor', el('label', {}, 'Isi model 3D', iIsi), opsiPenuh, opsiPoster, baris(tGLB, t3MF, tSTL),
  ket('Data jalur yang menyala'), baris(tombol('GPX', eksporGPX), tombol('GeoJSON', eksporGeoJSON), tombol('CSV', eksporCSV)), hasil,
  ket('Gambar dan video ada di tab Gambar dan Rekam. Di Blender: File > Import > glTF 2.0. Citra Esri tunduk pada ketentuan Esri: cantumkan kreditnya dan jangan diperjualbelikan.'));

// jalankan
for (const d of baca(kunciJalur, [])) { milik.push(d); pasang(d); }
isiPermukaan(); terapkan();
let kini = 0;
A.tiapFrame = (t) => { if (t - kini > 150) { kini = t; gambarSkala(); ikutiArah(); } };
window.STUDIO = { eksporGLB, eksporSTL, tambah, uraikan, el, tab, tulisGLB, tulisSTL, slotPoster, isiEkspor: () => iIsi.value };
document.body.appendChild(el('script', { src: 'poster.js?v=8' }));
})();
