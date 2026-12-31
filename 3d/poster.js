// Poster kenang-kenangan: potongan medan 3D + jalur + data pendakian, diekspor sebagai gambar siap cetak.
(function () {
const A = window.ATLAS, { T, G, VIA, jalur, rute, titik, W, H, BASE, VE, hDem, cvDem } = A;
const { el, tab, tulisGLB, slotPoster, isiEkspor } = window.STUDIO;
const angka = (n, d = 0) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const kunci = `poster3d:${G.id}`;
const GAYA = {
  gelap:  { nama: 'Gelap',   latar: '#1c1d21', tinta: '#f5f3ef', redup: '#9b9ca3', aksen: '#eab3a4', medan: 'hitam', jalur: '#f4b6a2' },
  terang: { nama: 'Minimal', latar: '#f5f3ee', tinta: '#1b1b1c', redup: '#77746d', aksen: '#d9541b', medan: 'hijau', jalur: '#ff6a1f' },
  tebal:  { nama: 'Tebal',   latar: '#ffffff', tinta: '#142f6e', redup: '#62708f', aksen: '#c92a2a', medan: 'biru',  jalur: '#ff9a2e' },
  klasik: { nama: 'Klasik',  latar: '#ede5d2', tinta: '#20392a', redup: '#6f7265', aksen: '#a8422c', medan: 'putih', jalur: '#b23a24' },
};
const WARNA_MEDAN = { hitam: '#34353b', putih: '#e9e6df', biru: '#2a5ca8' };
const BINGKAI = { tanpa: null, hitam: '#17140f', kayu: '#b08254', putih: '#f4f3f0' };
const awal = { gaya: 'gelap', bentuk: 'lingkaran', medan: 'hitam', warna: '#f4b6a2', tebal: 1, relief: 1.2, putar: 0, rute: 'menyala', bingkai: 'tanpa', ukuran: 'A4',
  lokasi: '', judul: '', sub: '', nomor: '', nama: '', tanggal: '', waktu: '', jarak: '', naik: '' };
let s = { ...awal };
try { s = { ...awal, ...JSON.parse(localStorage.getItem(kunci)) }; } catch { /* pengaturan lama rusak atau penyimpanan diblokir */ }
const simpan = () => { try { localStorage.setItem(kunci, JSON.stringify(s)); } catch { /* diblokir */ } };

/* ------------------------------------------------------------------ data */
const namaGunung = () => (/^(gunung|g\.)/i.test(G.nama) ? '' : 'Gunung ') + G.nama;
function dipilih() {
  if (s.rute === 'tanpa') return [];
  if (s.rute !== 'menyala') { const n = VIA.findIndex((v) => v.nama === s.rute); if (n >= 0) return [n]; }
  return jalur.map((j, n) => (j.on ? n : -1)).filter((n) => n >= 0);
}
function ketinggian(x, z) {                                 // satuan dunia, diambil dari DEM resolusi penuh
  const u = Math.max(0, Math.min(cvDem.width - 1.001, (x / W + .5) * (cvDem.width - 1))), v = Math.max(0, Math.min(cvDem.height - 1.001, (z / H + .5) * (cvDem.height - 1)));
  const i = u | 0, j = v | 0, a = u - i, b = v - j;
  return (Math.max(0, (hDem(i, j) * (1 - a) + hDem(i + 1, j) * a) * (1 - b) + (hDem(i, j + 1) * (1 - a) + hDem(i + 1, j + 1) * a) * b) - BASE) * VE / 1000;
}

/* ------------------------------------------------------------------ potongan medan */
function petak(pilihan) {                                   // daftar {cx, cz, r, sisi, sudut}: sisi 0 = lingkaran
  const pts = pilihan.flatMap((n) => rute[n].utm.map((u) => [u[0] / 1000, -u[1] / 1000]));
  if (!pts.length) { const p = titik.find((o) => o.q.jenis === 'puncak'); pts.push(p ? [p.bola.position.x, p.bola.position.z] : [0, 0]); }
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  let cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const jauh = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cz))), kotak = Math.max(...pts.map((p) => Math.max(Math.abs(p[0] - cx), Math.abs(p[1] - cz))));
  const jepit = (r) => { cx = Math.max(-W / 2 + r, Math.min(W / 2 - r, cx)); cz = Math.max(-H / 2 + r, Math.min(H / 2 - r, cz)); };
  if (s.bentuk === 'ubin') {
    const r = Math.max(.55, jauh / 3.4), hasil = [], n = Math.ceil((jauh + 2 * r) / r);
    for (let q = -n; q <= n; q++) for (let t = -2 * n; t <= 2 * n; t++) {
      const x = cx + 1.5 * r * q, z = cz + Math.sqrt(3) * r * (t + q / 2);
      if (Math.abs(x) < W / 2 && Math.abs(z) < H / 2 && pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < r * 1.3)) hasil.push({ cx: x, cz: z, r: r * .975, sisi: 6, sudut: 0, halus: 36 });
    }
    return { daftar: hasil, skala: jauh + r };
  }
  const batas = Math.min(W, H) / 2;
  const [r, sisi, sudut] = s.bentuk === 'persegi' ? [Math.min(batas, Math.max(1.6, kotak * 1.22)) * Math.SQRT2, 4, Math.PI / 4]
    : s.bentuk === 'heksagon' ? [Math.min(batas, Math.max(1.8, jauh * 1.3)), 6, 0] : [Math.min(batas, Math.max(1.6, jauh * 1.18)), 0, 0];
  jepit(s.bentuk === 'persegi' ? r / Math.SQRT2 : r);
  return { daftar: [{ cx, cz, r, sisi, sudut, halus: 190 }], skala: s.bentuk === 'persegi' ? r / Math.SQRT2 : r };
}
const jariJari = (p, a) => {
  if (!p.sisi) return p.r;
  const bagian = 2 * Math.PI / p.sisi, sisa = ((a - p.sudut) % bagian + bagian) % bagian;
  return p.r * Math.cos(Math.PI / p.sisi) / Math.cos(sisa - Math.PI / p.sisi);
};
const didalam = (daftar, x, z) => daftar.some((p) => Math.hypot(x - p.cx, z - p.cz) <= jariJari(p, Math.atan2(z - p.cz, x - p.cx)) + .03);
const linear = (hex) => new T.Color(hex).convertSRGBToLinear();

let gradasi = null;
function kanvasMedan() {                                    // gambar yang ditempel di permukaan, null bila warna polos
  if (s.medan === 'citra') return A.cvCitra;
  if (s.medan === 'permukaan') return A.medan.material.map.image;
  if (s.medan !== 'hijau') return null;
  if (!gradasi) {
    gradasi = el('canvas', { width: 512, height: 4 }); const c = gradasi.getContext('2d'), g = c.createLinearGradient(0, 0, 512, 0);
    for (const [t, w] of [[0, '#2f5d38'], [.35, '#6f8f45'], [.6, '#a89a5c'], [.8, '#8c6f55'], [1, '#e9e4dc']]) g.addColorStop(t, w);
    c.fillStyle = g; c.fillRect(0, 0, 512, 4);
  }
  return gradasi;
}

function bangunMedan(daftar, skala, buang) {
  const grup = new T.Group();
  let min = Infinity, maks = -Infinity;
  const data = daftar.map((p) => {
    const cincin = p.halus, ruas = p.sisi ? p.sisi * Math.ceil(p.halus * 2 / p.sisi) : p.halus * 2, pos = [], uv = [];
    for (let i = 0; i <= cincin; i++) for (let j = 0; j < ruas; j++) {
      const a = p.sudut + j / ruas * 2 * Math.PI, r = jariJari(p, a) * i / cincin, x = p.cx + r * Math.cos(a), z = p.cz + r * Math.sin(a), y = ketinggian(x, z);
      min = Math.min(min, y); maks = Math.max(maks, y);
      pos.push(x, y, z); uv.push(x / W + .5, .5 - z / H);
    }
    return { cincin, ruas, pos, uv };
  });
  const kanvas = kanvasMedan(); let peta = null;
  if (kanvas) { peta = new T.CanvasTexture(kanvas); peta.encoding = T.sRGBEncoding; peta.anisotropy = 8; buang.push(peta); }
  if (s.medan === 'hijau') for (const d of data) for (let k = 0; k < d.uv.length; k += 2) { d.uv[k] = .002 + .996 * (d.pos[k / 2 * 3 + 1] - min) / (maks - min || 1); d.uv[k + 1] = .5; }
  const bahan = new T.MeshStandardMaterial({ name: 'Medan', roughness: .92, metalness: 0, side: T.DoubleSide, map: peta, color: kanvas ? 0xffffff : linear(WARNA_MEDAN[s.medan]) });
  const sisiWarna = s.medan === 'citra' || s.medan === 'permukaan' ? '#4a3a2b' : s.medan === 'hijau' ? '#3f3a2c' : WARNA_MEDAN[s.medan];
  const bahanSisi = new T.MeshStandardMaterial({ name: 'Sisi medan', roughness: .95, side: T.DoubleSide, color: linear(sisiWarna) });
  buang.push(bahan, bahanSisi);
  const alasY = min - skala * .085;
  for (const d of data) {
    const { cincin, ruas, pos, uv } = d, idx = [];
    for (let i = 0; i < cincin; i++) for (let j = 0; j < ruas; j++) {
      const a = i * ruas + j, b = i * ruas + (j + 1) % ruas, c = a + ruas, e = b + ruas;
      idx.push(a, b, c, b, e, c);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); buang.push(g);
    const m = new T.Mesh(g, bahan); m.name = 'Medan'; m.castShadow = m.receiveShadow = true; grup.add(m);
    const v = [], f = [], tepi = cincin * ruas;              // dinding sekeliling
    for (let j = 0; j <= ruas; j++) {
      const k = (tepi + j % ruas) * 3;
      v.push(pos[k], pos[k + 1], pos[k + 2], pos[k], alasY, pos[k + 2]);
      if (j) { const a = 2 * j - 2; f.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const pusat = v.length / 3; v.push(pos[0], alasY, pos[2]);  // alas penutup
    for (let j = 1; j <= ruas; j++) f.push(pusat, 2 * j - 1, 2 * j + 1);
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.setIndex(f);
    const rata = q.toNonIndexed(); rata.computeVertexNormals(); buang.push(q, rata);
    const sisi = new T.Mesh(rata, bahanSisi); sisi.name = 'Sisi medan'; grup.add(sisi);
  }
  return { grup, min, maks, alasY };
}

function bangunJalur(grup, daftar, skala, pilihan, buang) {
  const r = skala * .0095 * s.tebal, bahan = new T.MeshStandardMaterial({ name: 'Jalur', color: linear(s.warna), roughness: .55, emissive: linear(s.warna), emissiveIntensity: .28 });
  const putih = new T.MeshStandardMaterial({ name: 'Titik pos', color: linear('#ffffff'), roughness: .5, emissive: linear('#ffffff'), emissiveIntensity: .2 });
  const bola = new T.SphereGeometry(1, 20, 14); buang.push(bahan, putih, bola);
  const titikBulat = (x, z, besar, mat, nama) => { const m = new T.Mesh(bola, mat); m.name = nama; m.position.set(x, ketinggian(x, z) + r * .9, z); m.scale.setScalar(besar); m.castShadow = true; grup.add(m); };
  const dekat = [];
  for (const n of pilihan) {
    const asli = rute[n].utm.map((u) => [u[0] / 1000, -u[1] / 1000]), rapat = [asli[0]];
    for (let i = 1; i < asli.length; i++) {
      const a = asli[i - 1], b = asli[i], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (skala / 220)));
      for (let k = 1; k <= m; k++) rapat.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]);
    }
    const garis = rapat.filter((p) => didalam(daftar, p[0], p[1])).map((p) => new T.Vector3(p[0], ketinggian(p[0], p[1]) + r * .75, p[1]));
    if (garis.length < 2) continue;
    dekat.push(...garis);
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(garis, false, 'centripetal'), Math.min(2200, garis.length * 2), r, 10, false);
    buang.push(g); const t = new T.Mesh(g, bahan); t.name = `Jalur ${rute[n].nama}`; t.castShadow = true; grup.add(t);
    for (const p of [garis[0], garis[garis.length - 1]]) titikBulat(p.x, p.z, r * 2.1, bahan, 'Ujung jalur');
  }
  for (const o of titik) {                                   // pos di sepanjang jalur terpilih
    if (o.q.jenis !== 'pos') continue;
    const { x, z } = o.bola.position;
    if (dekat.some((p) => Math.hypot(p.x - x, p.z - z) < .12)) titikBulat(x, z, r * 1.25, putih, o.d.textContent);
  }
}

const modeCetak = () => !!document.querySelector('[data-isi=ekspor].aktif') && isiEkspor() === 'cetak';
// untuk printer 3D relief 1 = proporsi asli; selain itu mengikuti medan di layar yang sudah dilebihkan
const faktorRelief = (cetak) => s.relief * (cetak ? (s.bentuk === 'ubin' ? .7 : 1) / VE : (s.bentuk === 'ubin' ? .55 : 1));
function susunModel(buang) {                                // medan + jalur, berpusat di titik nol, alas di y = 0
  const pilihan = dipilih(), { daftar, skala } = petak(pilihan), { grup, alasY, maks } = bangunMedan(daftar, skala, buang);
  bangunJalur(grup, daftar, skala, pilihan, buang);
  const rata = (k) => daftar.reduce((a, p) => a + p[k], 0) / daftar.length;
  grup.position.set(-rata('cx'), -alasY, -rata('cz'));
  const poros = new T.Group(), relief = faktorRelief(modeCetak());
  poros.add(grup); poros.rotation.y = s.putar * Math.PI / 180; poros.scale.y = relief;
  return { poros, grup, skala, tinggiModel: (maks - alasY) * relief };
}
let renderer = null;
function gambarModel(lebar, tinggi) {                       // foto potongan medan dengan latar tembus pandang
  renderer ||= new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(lebar, tinggi, false); renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const buang = [], adegan = new T.Scene(), { poros, grup, skala, tinggiModel } = susunModel(buang), jangkau = skala * 2.4 + tinggiModel;
  adegan.add(poros);
  const matahari = new T.DirectionalLight(0xfff4e4, 2.1); matahari.position.set(-jangkau, jangkau * .52, -jangkau * .6);
  matahari.castShadow = true; matahari.shadow.mapSize.set(2048, 2048); matahari.shadow.bias = -.0005; matahari.shadow.normalBias = skala * .004;
  Object.assign(matahari.shadow.camera, { left: -skala * 2, right: skala * 2, top: skala * 2, bottom: -skala * 2, near: .1, far: jangkau * 4 });
  adegan.add(matahari, new T.HemisphereLight(0xdfe8ff, 0x4a4038, .42));
  const miring = 14 * Math.PI / 180, cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, jangkau * 8);
  cam.position.set(0, Math.cos(miring) * jangkau * 3, Math.sin(miring) * jangkau * 3); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  // bingkai pandang pas dengan isi model
  adegan.updateMatrixWorld(true);
  const v = new T.Vector3(); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  grup.traverse((o) => {
    const p = o.geometry?.attributes.position; if (!p) return;
    for (let i = 0; i < p.count; i += 7) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
  });
  const perPx = Math.max((x1 - x0) / lebar, (y1 - y0) / tinggi) * 1.03, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  Object.assign(cam, { left: mx - perPx * lebar / 2, right: mx + perPx * lebar / 2, top: my + perPx * tinggi / 2, bottom: my - perPx * tinggi / 2 }); cam.updateProjectionMatrix();
  renderer.render(adegan, cam);
  const hasil = el('canvas', { width: lebar, height: tinggi }); hasil.getContext('2d').drawImage(renderer.domElement, 0, 0);
  buang.forEach((b) => b.dispose()); matahari.shadow.map?.dispose();
  return hasil;
}

/* ------------------------------------------------------------------ tata letak poster (satuan desain 1000 x 1414) */
const huruf = (tebal, px) => `${tebal} ${px}px "Segoe UI",system-ui,sans-serif`;
const judulHuruf = (px) => `900 ${px}px "Arial Black","Segoe UI",sans-serif`;
function ukurPas(c, teks, font, px, lebar) { c.font = font(px); const w = c.measureText(teks).width; return w > lebar ? px * lebar / w : px; }
function spasi(c, teks, x, y, jarak) {                      // teks berjarak, rata tengah
  const huruf2 = [...teks], w = huruf2.reduce((a, h) => a + c.measureText(h).width + jarak, -jarak);
  let p = x - w / 2; const lama = c.textAlign; c.textAlign = 'left';
  for (const h of huruf2) { c.fillText(h, p, y); p += c.measureText(h).width + jarak; }
  c.textAlign = lama;
}
function lukisPoster(lebar) {
  const g = GAYA[s.gaya], cv = el('canvas', { width: lebar, height: Math.round(lebar * Math.SQRT2) }), c = cv.getContext('2d'), u = lebar / 1000, Y = cv.height / u;
  c.scale(u, u); c.fillStyle = g.latar; c.fillRect(0, 0, 1000, Y);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const pilihan = dipilih(), satu = pilihan.length === 1 ? VIA[pilihan[0]] : null;   // angka otomatis hanya bermakna untuk satu jalur

  c.fillStyle = g.aksen; c.beginPath(); c.moveTo(478, 92); c.lineTo(495, 64); c.lineTo(504, 78); c.lineTo(509, 71); c.lineTo(523, 92); c.closePath(); c.fill();
  const lokasi = s.lokasi || `${G.prov}, Indonesia`;
  c.fillStyle = g.tinta; c.font = huruf(400, ukurPas(c, lokasi, (p) => huruf(400, p), 23, 700)); c.fillText(lokasi, 500, 122);
  // judul: maksimal dua baris
  const judul = (s.judul || namaGunung()).toUpperCase(), kata = judul.split(/\s+/);
  let baris = [judul];
  if (kata.length > 1 && judul.length > 11) {
    let terbaik = 1e9;
    for (let i = 1; i < kata.length; i++) { const a = kata.slice(0, i).join(' '), b = kata.slice(i).join(' '), m = Math.max(a.length, b.length); if (m < terbaik) { terbaik = m; baris = [a, b]; } }
  }
  const px = Math.min(...baris.map((t) => ukurPas(c, t, judulHuruf, 100, 790)));
  c.font = judulHuruf(px); let y = 150 + px * .82;
  for (const t of baris) { c.fillText(t, 500, y); y += px * 1.02; }
  const sub = (s.sub || (satu ? `Via ${satu.nama}` : 'Pendakian')).toUpperCase();
  c.fillStyle = g.aksen; c.font = huruf(700, 25); spasi(c, sub.slice(0, 40), 500, y - px * .42 + 34, 4);
  const atas = y - px * .42 + 62, adaNama = s.nomor || s.nama, bawah = Y - (adaNama ? 345 : 235);

  const lm = 860, tm = Math.max(300, bawah - atas);
  const model = gambarModel(Math.round(lm * u), Math.round(tm * u));
  c.save(); c.shadowColor = 'rgba(0,0,0,.42)'; c.shadowBlur = 34 * u; c.shadowOffsetY = 18 * u; c.drawImage(model, (1000 - lm) / 2, atas, lm, tm); c.restore();

  if (s.nomor) { c.fillStyle = g.aksen; c.font = judulHuruf(58); c.fillText((/^\d/.test(s.nomor) ? '#' : '') + s.nomor.slice(0, 10), 500, Y - 275); }
  if (s.nama) { c.fillStyle = g.tinta; const t = s.nama.toUpperCase(); c.font = huruf(800, ukurPas(c, t, (p) => huruf(800, p), 36, 780)); c.fillText(t, 500, Y - (s.nomor ? 228 : 258)); }

  const data = [
    ['Jarak', s.jarak || (satu ? `${angka(satu.jarak_km, 1)} km` : '')],
    ['Elevasi naik', s.naik || (satu ? `${angka(satu.naik_m)} m` : '')],
    ['Puncak', `${angka(G.tinggi)} mdpl`],
    ['Tanggal', s.tanggal],
    ['Waktu', s.waktu],
  ].filter(([, v]) => v);
  const lk = Math.min(200, 820 / data.length), x0 = 500 - lk * data.length / 2;
  data.forEach(([label, nilai], i) => {
    const x = x0 + lk * (i + .5);
    c.fillStyle = g.redup; c.font = huruf(600, 15); spasi(c, label.toUpperCase(), x, Y - 154, 1.5);
    c.fillStyle = g.tinta; c.font = huruf(700, ukurPas(c, nilai, (p) => huruf(700, p), 27, lk - 18)); c.fillText(nilai, x, Y - 116);
    if (i) { c.strokeStyle = g.redup; c.globalAlpha = .55; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(x0 + lk * i, Y - 172); c.lineTo(x0 + lk * i, Y - 104); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  });
  c.fillStyle = g.redup; c.font = huruf(700, 16); spasi(c, 'ATLAS GUNUNG JAWA', 500, Y - 58, 4);
  const kredit = `Elevasi: Terrain Tiles (AWS)${pilihan.some((n) => !jalur[n].sendiri) ? ' • Jalur: Bank Data Astacala' : ''}${s.medan === 'citra' || s.medan === 'permukaan' ? ' • Citra © Esri, Maxar' : ''} • Bukan untuk navigasi`;
  c.font = huruf(400, 11); c.fillText(kredit, 500, Y - 36);
  if (BINGKAI[s.bingkai]) {
    const t = 34;
    c.strokeStyle = BINGKAI[s.bingkai]; c.lineWidth = t; c.strokeRect(t / 2, t / 2, 1000 - t, Y - t);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.strokeRect(t, t, 1000 - 2 * t, Y - 2 * t);
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.strokeRect(2, 2, 996, Y - 4);
  }
  return cv;
}

function lukisPotongan(lebar) {
  const cv = el('canvas', { width: lebar, height: lebar }), c = cv.getContext('2d'), n = Math.round(lebar * .9);
  c.fillStyle = GAYA[s.gaya].latar; c.fillRect(0, 0, lebar, lebar);
  c.shadowColor = 'rgba(0,0,0,.42)'; c.shadowBlur = lebar * .035; c.shadowOffsetY = lebar * .02; c.drawImage(gambarModel(n, n), (lebar - n) / 2, (lebar - n) / 2);
  return cv;
}

/* ------------------------------------------------------------------ ekspor Blender: hanya gunung dan jalur */
const UKURAN_RENDER = [1920, 1440];
async function glb(adeganLengkap) {
  const buang = [], { poros } = susunModel(buang), benda = [], kamera = [], lampu = [], kanvas = kanvasMedan();
  poros.traverse((o) => { if (o.isMesh) benda.push({ obj: o, nama: o.name, ...(o.name === 'Medan' && kanvas && { kanvas }) }); });
  if (adeganLengkap) {                                        // kamera dan lampu, tanpa benda tambahan
    poros.updateMatrixWorld(true);
    const muka = new T.Box3().setFromObject(poros), pusat = muka.getCenter(new T.Vector3()), r = muka.getSize(new T.Vector3()).length(), aspek = UKURAN_RENDER[0] / UKURAN_RENDER[1];
    const sudutKotak = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new T.Vector3(i & 1 ? muka.max.x : muka.min.x, i & 2 ? muka.max.y : muka.min.y, i & 4 ? muka.max.z : muka.min.z));
    const pasangKamera = (nama, arah) => {                    // mundur sampai semua isi masuk bingkai
      const fov = 26, k = new T.PerspectiveCamera(fov, aspek, r * .05, r * 40), a = new T.Vector3(...arah).normalize();
      if (Math.abs(a.y) > .95) k.up.set(0, 0, -1);
      for (let j = r * .8; j < r * 12; j *= 1.03) {
        k.position.copy(pusat).addScaledVector(a, j); k.lookAt(pusat); k.updateMatrixWorld(true); k.updateProjectionMatrix();
        if (sudutKotak.every((p) => { const q = p.clone().project(k); return Math.abs(q.x) < .92 && Math.abs(q.y) < .92; })) break;
      }
      kamera.push({ nama, obj: k, fov, aspek, dekat: k.near, jauh: k.far });
    };
    const pasangLampu = (nama, arah, warna, kuat) => { const o = new T.PerspectiveCamera(); o.position.copy(pusat).addScaledVector(new T.Vector3(...arah).normalize(), r * 2); o.lookAt(pusat); lampu.push({ nama, obj: o, warna, kuat }); };
    pasangKamera('Kamera serong', [-.25, .95, 1]); pasangKamera('Kamera atas', [0, 1, .001]);
    pasangLampu('Matahari', [-1, .95, -.6], [1, .95, .88], 3.6); pasangLampu('Lampu pengisi', [.8, 1, 1], [.86, .91, 1], .6);
  }
  try {
    return await tulisGLB(benda, { nama: namaGunung(), kamera, lampu,
      hak: `Elevasi Terrain Tiles (AWS); jalur Bank Data Astacala${s.medan === 'citra' || s.medan === 'permukaan' ? '; citra (c) Esri, Maxar, Earthstar Geographics' : ''}` });
  } finally { buang.forEach((b) => b.dispose()); }
}
// skrip Blender: membuat scene baru, mengimpor .glb di folder yang sama, lalu mengatur render
function skrip(berkas) {
  const [l, t] = UKURAN_RENDER;
  return `# Penata adegan Atlas Gunung Jawa untuk Blender 3.6 ke atas.
# Simpan di folder yang sama dengan ${berkas}, lalu buka di tab Scripting dan tekan Run.
# Scene yang sedang terbuka tidak diubah: semuanya masuk ke scene baru.
import bpy, os, math

BERKAS = ${JSON.stringify(berkas)}
teks = getattr(bpy.context.space_data, "text", None)
folder = [os.path.dirname(bpy.path.abspath(teks.filepath)) if teks and teks.filepath else "",
          os.path.dirname(os.path.abspath(globals().get("__file__", ""))),
          os.path.join(os.path.expanduser("~"), "Downloads")]
jalan = next((os.path.join(f, BERKAS) for f in folder if f and os.path.isfile(os.path.join(f, BERKAS))), None)
if jalan is None:
    raise FileNotFoundError(BERKAS + " tidak ditemukan. Simpan di folder yang sama dengan skrip ini.")

bpy.ops.scene.new(type="EMPTY")
sc = bpy.context.scene
sc.name = ${JSON.stringify(namaGunung())}
bpy.ops.import_scene.gltf(filepath=jalan)

kamera = sorted((o for o in sc.objects if o.type == "CAMERA"), key=lambda o: "serong" not in o.name)
if kamera:
    sc.camera = kamera[0]
for o in sc.objects:
    if o.type == "LIGHT":
        o.data.angle = math.radians(4)          # tepi bayangan lembut
        if "pengisi" in o.name:
            o.data.use_shadow = False

r = sc.render
r.film_transparent = True                       # latar PNG tembus pandang, hanya gunung dan jalur
r.resolution_x, r.resolution_y, r.resolution_percentage = ${l}, ${t}, 100
for mesin in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):   # ganti ke "CYCLES" untuk hasil lebih halus
    try:
        r.engine = mesin
        break
    except TypeError:
        pass
sc.view_settings.view_transform = "Standard"    # warna sama seperti di website
dunia = bpy.data.worlds.new("Latar Atlas")
dunia.use_nodes = True
latar = dunia.node_tree.nodes.get("Background")
if latar:
    latar.inputs[0].default_value = (0.75, 0.82, 1.0, 1.0)
    latar.inputs[1].default_value = 0.25
sc.world = dunia

for w in bpy.context.window_manager.windows:    # viewport langsung dari kamera
    for a in w.screen.areas:
        if a.type == "VIEW_3D":
            sp = a.spaces.active
            sp.shading.type = "MATERIAL"
            sp.shading.use_scene_lights = sp.shading.use_scene_world = True
            if kamera:
                sp.region_3d.view_perspective = "CAMERA"
print("Selesai. Tekan F12 untuk render.")
`;
}

/* ------------------------------------------------------------------ antarmuka */
document.head.appendChild(el('style', { textContent: `
#atur select,#atur input[type=text]{width:100%;box-sizing:border-box}
#rekam .dua{display:flex;gap:6px}#rekam .dua>label{flex:1;min-width:0}
#atur input[type=color]{width:100%;height:30px;border:0;padding:0;background:none}
#rekam [hidden]{display:none!important}
#pratinjau{display:block;width:100%;margin-top:8px;border-radius:6px;cursor:zoom-in;background:#24405f;min-height:40px}
#besar{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(6,12,22,.9);cursor:zoom-out}
#besar img{max-width:96vw;max-height:96vh}` }));
const hasil = el('div', { className: 'hasil' }), pratinjau = el('img', { id: 'pratinjau', alt: 'Pratinjau poster' });
pratinjau.onclick = () => {
  if (!pratinjau.src) return;
  const lapis = el('div', { id: 'besar', onclick: () => lapis.remove() }, el('img', { src: lukisPratinjau(1000).toDataURL('image/jpeg', .9), alt: 'Poster' }));
  document.body.appendChild(lapis);
};
let tunda = 0;
const diEkspor = () => !!document.querySelector('[data-isi=ekspor].aktif'), hanyaPotongan = diEkspor;
const lukisPratinjau = (lebar) => (hanyaPotongan() ? lukisPotongan(lebar) : lukisPoster(lebar));
function segar() {
  simpan(); clearTimeout(tunda);
  tunda = setTimeout(() => {
    if (!atur.offsetParent) return;                          // sedang tidak terlihat
    try { pratinjau.src = lukisPratinjau(480).toDataURL('image/jpeg', .9); } catch (e) { hasil.textContent = 'Gagal membuat pratinjau: ' + e.message; console.error(e); }
  }, 250);
}
const pilih = (kunciS, daftar, saat) => {
  const i = el('select', {}, ...daftar.map(([v, t]) => new Option(t, v)));
  i.value = s[kunciS]; i.onchange = () => { s[kunciS] = i.value; saat?.(); segar(); }; return i;
};
const teks = (kunciS, contoh, maks = 40) => {
  const i = el('input', { type: 'text', value: s[kunciS], placeholder: contoh, maxLength: maks });
  i.oninput = () => { s[kunciS] = i.value; segar(); }; return i;
};
const geser = (kunciS, min, max, step) => {
  const i = el('input', { type: 'range', min, max, step, value: s[kunciS] });
  i.oninput = () => { s[kunciS] = +i.value; segar(); }; return i;
};
const lab = (t, i) => el('label', {}, t, i), dua = (a, b) => el('div', { className: 'dua' }, a, b);
const iWarna = el('input', { type: 'color', value: s.warna }); iWarna.oninput = () => { s.warna = iWarna.value; segar(); };
const iMedan = pilih('medan', [['hitam', 'Hitam matte'], ['putih', 'Putih'], ['biru', 'Biru'], ['hijau', 'Hijau alami'], ['citra', 'Citra satelit'], ['permukaan', 'Seperti layar (kontur dll.)']]);
const iGaya = pilih('gaya', Object.entries(GAYA).map(([k, v]) => [k, v.nama]), () => { s.medan = iMedan.value = GAYA[s.gaya].medan; s.warna = iWarna.value = GAYA[s.gaya].jalur; });
const iRute = el('select'); iRute.onchange = () => { s.rute = iRute.value; segar(); };
function isiRute() {
  iRute.replaceChildren(new Option('Jalur yang dicentang', 'menyala'), ...VIA.map((v) => new Option('Via ' + v.nama, v.nama)), new Option('Tanpa jalur', 'tanpa'));
  iRute.value = s.rute; if (!iRute.value) s.rute = iRute.value = 'menyala';
}
const buat = () => {
  hasil.textContent = 'Menyiapkan file cetak…';
  setTimeout(() => {
    try {
      const jpg = iFormat.value === 'jpg', cv = lukisPoster(s.ukuran === 'A3' ? 3508 : 2480);
      cv.toBlob((b) => {
        if (!b) { hasil.textContent = 'Gagal: perangkat ini tidak sanggup membuat gambar sebesar itu. Pilih A4.'; return; }
        const x = jpg ? 'jpg' : 'png', nama = `${G.id}_poster_${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}.${x}`;
        hasil.replaceChildren(el('a', { href: URL.createObjectURL(b), download: nama, textContent: `⬇ Simpan ${x.toUpperCase()} ${s.ukuran} (${angka(b.size / 1e6, 1)} MB)` }));
      }, jpg ? 'image/jpeg' : 'image/png', .93);
    } catch (e) { hasil.textContent = 'Gagal: ' + e.message; console.error(e); }
  }, 60);
};
const iFormat = el('select', {}, new Option('PNG', 'png'), new Option('JPG (lebih kecil)', 'jpg'));
const hanyaPoster = el('div', {},
  lab('Lokasi', teks('lokasi', `${G.prov}, Indonesia`)),
  lab('Judul', teks('judul', namaGunung(), 36)),
  lab('Subjudul', teks('sub', 'Via …')),
  dua(lab('Nomor', teks('nomor', '84', 10)), lab('Nama pendaki', teks('nama', 'Nama kamu', 30))),
  dua(lab('Jarak', teks('jarak', 'otomatis', 14)), lab('Elevasi naik', teks('naik', 'otomatis', 14))),
  dua(lab('Tanggal', teks('tanggal', '5 Okt 2026', 16)), lab('Waktu', teks('waktu', '12:14:32', 12))),
  dua(lab('Bingkai', pilih('bingkai', [['tanpa', 'Tanpa'], ['hitam', 'Hitam'], ['kayu', 'Kayu'], ['putih', 'Putih']])), lab('Ukuran', pilih('ukuran', [['A4', 'A4'], ['A3', 'A3']]))));
const atur = el('div', { id: 'atur' }, pratinjau,
  dua(lab('Gaya', iGaya), lab('Potongan', pilih('bentuk', [['lingkaran', 'Lingkaran'], ['heksagon', 'Heksagon'], ['persegi', 'Persegi'], ['ubin', 'Ubin heksagon']]))),
  lab('Warna medan', iMedan),
  dua(lab('Warna jalur', iWarna), lab('Tebal jalur', geser('tebal', .5, 2.2, .1))),
  lab('Jalur', iRute),
  dua(lab('Tinggi relief', geser('relief', 1, 2.8, .1)), lab('Putar medan', geser('putar', -180, 180, 5))),
  hanyaPoster);
const slotTab = el('div', {}, atur);
tab('poster', '🖼 Poster', slotTab, lab('Format', iFormat), el('div', { className: 'row' }, el('button', { textContent: '🖼 Buat file cetak', onclick: buat })), hasil);
let keadaan = '';
function tempatkan() {                                      // satu set pengaturan, berpindah ke tab yang sedang dibuka
  const tujuan = diEkspor() ? slotPoster : slotTab;
  if (atur.parentNode !== tujuan) tujuan.appendChild(atur);
  hanyaPoster.hidden = hanyaPotongan();
  const kini = atur.offsetParent ? `${diEkspor()}${hanyaPotongan()}${modeCetak()}` : '';
  if (kini && kini !== keadaan) { isiRute(); segar(); }
  keadaan = kini;
}
new MutationObserver(tempatkan).observe(document.getElementById('rekam'), { attributes: true, subtree: true, attributeFilter: ['class'] });
document.getElementById('jalur').parentNode.addEventListener('change', () => segar());
isiRute();
window.POSTER = { dalam: { s, petak, jariJari, didalam, ketinggian, dipilih, namaGunung, faktorRelief, warnaMedan: () => WARNA_MEDAN[s.medan] || '#6f8f45' }, lukisPoster, glb, skrip, tempatkan, atur: (o) => { Object.assign(s, o); segar(); } };
document.body.appendChild(el('script', { src: 'cetak.js?v=4' }));
})();
