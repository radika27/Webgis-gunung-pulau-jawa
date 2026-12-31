// Ekspor untuk printer 3D: potongan medan padat + jalur sebagai bagian terpisah. Satuan milimeter, Z ke atas.
(function () {
const { T, rute, titik } = window.ATLAS, { s, petak, jariJari, didalam, ketinggian, dipilih, namaGunung, faktorRelief, warnaMedan } = window.POSTER.dalam;
const { tulisSTL } = window.STUDIO;

// benda padat: v = [[x, y, z]], f = [[a, b, c]] (berlawanan jarum jam dilihat dari luar)
function medanPadat(p, keMm, alas) {
  const cincin = p.halus, ruas = p.sisi ? p.sisi * Math.ceil(p.halus * 2 / p.sisi) : p.halus * 2, v = [keMm(p.cx, p.cz)], f = [];
  for (let i = 1; i <= cincin; i++) for (let j = 0; j < ruas; j++) {
    const a = p.sudut + j / ruas * 2 * Math.PI, r = jariJari(p, a) * i / cincin;
    v.push(keMm(p.cx + r * Math.cos(a), p.cz + r * Math.sin(a)));
  }
  const n = (i, j) => 1 + (i - 1) * ruas + j % ruas, bawah = v.length, pusat = bawah + ruas;
  for (let j = 0; j < ruas; j++) { const [x, y] = v[n(cincin, j)]; v.push([x, y, 0]); }
  v.push([v[0][0], v[0][1], 0]);
  for (let j = 0; j < ruas; j++) {
    const k = (j + 1) % ruas;
    f.push([0, n(1, k), n(1, j)]);
    for (let i = 1; i < cincin; i++) f.push([n(i, j), n(i, k), n(i + 1, j)], [n(i, k), n(i + 1, k), n(i + 1, j)]);
    f.push([n(cincin, j), n(cincin, k), bawah + j], [n(cincin, k), bawah + k, bawah + j], [pusat, bawah + j, bawah + k]);
  }
  return { v, f };
}
function pipaPadat(garis, r) {
  const sisi = 10, panjang = garis.reduce((a, p, i) => a + (i ? p.distanceTo(garis[i - 1]) : 0), 0), ruas = Math.max(8, Math.min(2500, Math.round(panjang / .6)));
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(garis, false, 'centripetal'), ruas, r, sisi, false), q = g.attributes.position, v = [], f = [];
  for (let j = 0; j <= ruas; j++) for (let i = 0; i < sisi; i++) { const k = j * (sisi + 1) + i; v.push([q.getX(k), q.getY(k), q.getZ(k)]); }
  g.dispose();
  const n = (j, i) => j * sisi + i % sisi, awal = v.length;
  for (const p of [garis[0], garis[garis.length - 1]]) v.push(p.toArray());
  for (let i = 0; i < sisi; i++) {
    for (let j = 0; j < ruas; j++) f.push([n(j, i), n(j + 1, i), n(j, i + 1)], [n(j + 1, i), n(j + 1, i + 1), n(j, i + 1)]);
    f.push([awal, n(0, i), n(0, i + 1)], [awal + 1, n(ruas, i + 1), n(ruas, i)]);
  }
  return { v, f };
}
function bolaPadat([x, y, z], r) {
  const lintang = 10, bujur = 18, v = [[x, y, z + r]], f = [], n = (i, j) => 1 + (i - 1) * bujur + j % bujur;
  for (let i = 1; i < lintang; i++) for (let j = 0; j < bujur; j++) {
    const a = Math.PI * i / lintang, b = 2 * Math.PI * j / bujur; v.push([x + r * Math.sin(a) * Math.cos(b), y + r * Math.sin(a) * Math.sin(b), z + r * Math.cos(a)]);
  }
  const dasar = v.length; v.push([x, y, z - r]);
  for (let j = 0; j < bujur; j++) {
    f.push([0, n(1, j), n(1, j + 1)], [dasar, n(lintang - 1, j + 1), n(lintang - 1, j)]);
    for (let i = 1; i < lintang - 1; i++) f.push([n(i, j), n(i + 1, j), n(i, j + 1)], [n(i + 1, j), n(i + 1, j + 1), n(i, j + 1)]);
  }
  return { v, f };
}
const gabung = (daftar) => { const v = [], f = []; for (const b of daftar) { const n = v.length; for (const p of b.v) v.push(p); for (const [a, c, d] of b.f) f.push([a + n, c + n, d + n]); } return { v, f }; };

function bangun() {
  const pilihan = dipilih(), { daftar } = petak(pilihan), ukuran = Math.max(40, Math.min(1000, +s.lebarMm || 150)), alas = Math.max(1, Math.min(30, +s.alasMm || 4));
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, rendah = Infinity;
  for (const p of daftar) for (let i = 0; i <= 60; i++) for (let j = 0; j < 180; j++) {
    const a = p.sudut + j / 180 * 2 * Math.PI, r = jariJari(p, a) * i / 60, x = p.cx + r * Math.cos(a), z = p.cz + r * Math.sin(a);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); rendah = Math.min(rendah, ketinggian(x, z));
  }
  const k = ukuran / Math.max(x1 - x0, z1 - z0), kv = k * faktorRelief(true);
  const tinggiMm = (x, z) => Math.max(alas * .8, (ketinggian(x, z) - rendah) * kv + alas), keMm = (x, z) => [(x - x0) * k, (z1 - z) * k, tinggiMm(x, z)];
  const medan = daftar.map((p) => medanPadat(p, keMm, alas));
  // jalur minimal setebal 1,6 mm supaya bisa dicetak nozzle 0,4 mm; separuhnya tertanam di medan
  const r = Math.max(.8, ukuran * .0048 * s.tebal), jalur = [], semua = [];
  for (const n of pilihan) {
    let ruas = [];
    const garis = [];
    for (const [i, u] of rute[n].utm.entries()) {            // rapatkan titik, potong di tepi bentuk
      const b = [u[0] / 1000, -u[1] / 1000], a = i ? [rute[n].utm[i - 1][0] / 1000, -rute[n].utm[i - 1][1] / 1000] : b, m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * k));
      for (let t = i ? 1 : m; t <= m; t++) {
        const x = a[0] + (b[0] - a[0]) * t / m, z = a[1] + (b[1] - a[1]) * t / m;
        if (!didalam(daftar, x, z)) { if (ruas.length > 2) garis.push(ruas); ruas = []; continue; }
        const [px, py, pz] = keMm(x, z), v = new T.Vector3(px, py, pz + r * .3);
        if (!ruas.length || v.distanceTo(ruas[ruas.length - 1]) > .25) ruas.push(v);
      }
    }
    if (ruas.length > 2) garis.push(ruas);
    for (const g of garis) { jalur.push(pipaPadat(g, r)); semua.push(...g); }
    if (garis.length) for (const p of [garis[0][0], garis[garis.length - 1].at(-1)]) jalur.push(bolaPadat(p.toArray(), r * 2));
  }
  for (const o of titik) {
    if (o.q.jenis !== 'pos') continue;
    const { x, z } = o.bola.position, [px, py, pz] = keMm(x, z);
    if (didalam(daftar, x, z) && semua.some((p) => Math.hypot(p.x - px, p.y - py) < .12 * k)) jalur.push(bolaPadat([px, py, pz + r * .3], r * 1.4));
  }
  const bagian = medan.map((b, i) => ({ nama: medan.length > 1 ? `Medan ${i + 1}` : 'Medan', warna: 0, ...b }));
  if (jalur.length) bagian.push({ nama: 'Jalur', warna: 1, ...gabung(jalur) });
  let tinggi = 0; for (const b of bagian) for (const p of b.v) tinggi = Math.max(tinggi, p[2]);
  return { bagian, dimensi: [(x1 - x0) * k, (z1 - z0) * k, tinggi] };
}

/* ------------------------------------------------------------------ 3MF = arsip zip berisi XML */
const TABEL = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc32 = (b) => { let c = ~0; for (const x of b) c = TABEL[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
async function zip(berkas) {
  const isi = [], pusat = []; let letak = 0;
  for (const [nama, teks] of berkas) {
    const n = new TextEncoder().encode(nama), asli = new TextEncoder().encode(teks), crc = crc32(asli);
    let data = asli, cara = 0;
    if (window.CompressionStream) try { data = new Uint8Array(await new Response(new Blob([asli]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); cara = 8; } catch { /* browser lama: simpan tanpa kompresi */ }
    const kepala = (tanda, tambahan) => {
      const d = new DataView(new ArrayBuffer(tambahan ? 46 : 30)); let o = 0; const u16 = (x) => { d.setUint16(o, x, true); o += 2; }, u32 = (x) => { d.setUint32(o, x, true); o += 4; };
      u32(tanda); if (tambahan) u16(20); u16(20); u16(0); u16(cara); u16(0); u16(0x21); u32(crc); u32(data.length); u32(asli.length); u16(n.length); u16(0);
      if (tambahan) { u16(0); u16(0); u16(0); u32(0); u32(letak); }
      return new Uint8Array(d.buffer);
    };
    pusat.push(kepala(0x02014b50, true), n);
    const h = kepala(0x04034b50, false); isi.push(h, n, data); letak += h.length + n.length + data.length;
  }
  const besar = pusat.reduce((a, b) => a + b.length, 0), d = new DataView(new ArrayBuffer(22));
  d.setUint32(0, 0x06054b50, true); d.setUint16(8, berkas.length, true); d.setUint16(10, berkas.length, true); d.setUint32(12, besar, true); d.setUint32(16, letak, true);
  return new Blob([...isi, ...pusat, d.buffer], { type: 'model/3mf' });
}
const xml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
async function tigaMF() {
  const { bagian, dimensi } = bangun(), a = (n) => +n.toFixed(4);
  const benda = bagian.map((b, i) => `<object id="${i + 2}" type="model" name="${xml(b.nama)}" pid="1" pindex="${b.warna}"><mesh><vertices>${b.v.map((p) => `<vertex x="${a(p[0])}" y="${a(p[1])}" z="${a(p[2])}"/>`).join('')}</vertices><triangles>${b.f.map((t) => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join('')}</triangles></mesh></object>`);
  const induk = bagian.length + 2;
  const model = `<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="id" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">${xml(namaGunung())}</metadata><metadata name="Application">Atlas Gunung Jawa</metadata><metadata name="Copyright">Elevasi: Terrain Tiles (AWS). Jalur: Bank Data Astacala.</metadata><resources><basematerials id="1"><base name="Medan" displaycolor="${warnaMedan().toUpperCase()}FF"/><base name="Jalur" displaycolor="${s.warna.toUpperCase()}FF"/></basematerials>${benda.join('')}<object id="${induk}" type="model" name="${xml(namaGunung())}"><components>${bagian.map((_, i) => `<component objectid="${i + 2}"/>`).join('')}</components></object></resources><build><item objectid="${induk}"/></build></model>`;
  return { dimensi, blob: await zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'],
    ['3D/3dmodel.model', model]]) };
}
function stl() {
  const { bagian, dimensi } = bangun();
  return { dimensi, blob: tulisSTL(bagian.flatMap((b) => b.f.map((t) => t.map((n) => b.v[n])))) };
}
window.CETAK = { bangun, tigaMF, stl };
})();
