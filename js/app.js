/* Atlas Gunung Jawa — Leaflet 1.9.4, tanpa framework. */
(() => {
  "use strict";

  const STATUS = {
    4: { label: "Level IV · Awas", pendek: "Awas", warna: "#d7263d" },
    3: { label: "Level III · Siaga", pendek: "Siaga", warna: "#f08a24" },
    2: { label: "Level II · Waspada", pendek: "Waspada", warna: "#f2c14e" },
    1: { label: "Level I · Normal", pendek: "Normal", warna: "#3fa66a" },
    0: { label: "Tidak dipantau", pendek: "Tidak dipantau", warna: "#86adc8" },
  };
  const WARNA_VIA = ["#e4572e", "#00A8FF", "#f2c14e", "#b07cc6", "#5cc8a4", "#ff8fab", "#a3c45a", "#f4a259", "#7aa2f7", "#eaf4fb"];
  const WPT = {
    puncak: { warna: "#f2c14e", label: "Puncak", r: 7 },
    basecamp: { warna: "#e9e6df", label: "Basecamp / gerbang", r: 6 },
    pos: { warna: "#86adc8", label: "Pos", r: 4 },
    camp: { warna: "#5cc8a4", label: "Area kemah", r: 5 },
    air: { warna: "#4ea8de", label: "Sumber air", r: 5 },
    lain: { warna: "#b9bfb8", label: "Titik lain", r: 3 },
  };
  // tampilan 3D: satu penampil untuk semua gunung, dimuat hanya saat dibuka
  const tigaD = (id) => `3d/gunung.html?id=${encodeURIComponent(id)}&v=10`;
  const PROV = ["Banten", "Jawa Barat", "Jawa Tengah", "DI Yogyakarta", "Jawa Timur"];

  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const angka = (n, d = 0) => (n == null ? "–" : Number(n).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const lv = (g) => g.magma ?? 0;

  const state = { data: [], meta: {}, prov: new Set(), status: "semua", jalurSaja: false, cari: "", urut: "tinggi", pilih: null, via: null, cache: {} };

  /* ------------------------------------------------------------------ peta */
  const map = L.map("map", { zoomControl: false, minZoom: 6, maxBounds: [[-11.5, 102], [-3, 118]] }).setView([-7.35, 110.2], 7);
  L.control.zoom({ position: "topright" }).addTo(map);
  L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

  // koordinat di bawah tengah (mengikuti kursor, atau pusat peta di layar sentuh) + menu klik kanan
  {
    const kotak = $("#koordinat"), menu = $("#menuPeta"), tulis = (p) => `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`;
    let kursor = null, teks = "";
    const tampil = () => { kotak.textContent = tulis((kursor || map.getCenter()).wrap()); };
    const letak = () => { // tengah bagian peta yang terlihat, dinaikkan sampai tidak menimpa card mana pun
      const panel = $("#panel").getBoundingClientRect(), sempit = innerWidth <= 820;
      const kiri = !sempit && !document.body.classList.contains("panel-tutup") ? panel.right : 0;
      const w = kotak.offsetWidth, h = kotak.offsetHeight, x = kiri + (innerWidth - kiri - w) / 2;
      const card = ["#panel", "#profilDock", "#legend", ".leaflet-control-attribution", ".leaflet-control-scale"]
        .map((q) => document.querySelector(q)?.getBoundingClientRect()).filter((r) => r && r.width && r.height);
      let y = innerHeight - h - 6;
      for (let lagi = true; lagi;) {
        lagi = false;
        for (const r of card) if (x < r.right && x + w > r.left && y < r.bottom && y + h > r.top) { y = r.top - h - 6; lagi = true; }
      }
      Object.assign(kotak.style, { left: `${x}px`, top: `${y}px`, visibility: y < 60 ? "hidden" : "visible" });
    };
    const tutup = () => { menu.hidden = true; };
    map.on("mousemove", (e) => { kursor = e.latlng; tampil(); });
    map.on("mouseout", () => { kursor = null; tampil(); });
    map.on("move", tampil);
    map.on("contextmenu", (e) => {
      const p = e.latlng.wrap(), klik = e.originalEvent;
      teks = tulis(p);
      $("#menuKoord").textContent = teks;
      $("#salinKoord").textContent = "Salin koordinat";
      $("#keGmaps").href = `https://www.google.com/maps/search/?api=1&query=${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;
      menu.hidden = false;
      menu.style.left = `${Math.max(4, Math.min(klik.clientX, innerWidth - menu.offsetWidth - 4))}px`;
      menu.style.top = `${Math.max(4, Math.min(klik.clientY, innerHeight - menu.offsetHeight - 4))}px`;
    });
    map.on("click movestart zoomstart", tutup);
    $("#keGmaps").addEventListener("click", tutup);
    $("#salinKoord").addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(teks); e.target.textContent = "Tersalin"; setTimeout(tutup, 700); }
      catch { e.target.textContent = "Gagal menyalin, salin manual"; getSelection().selectAllChildren($("#menuKoord")); }
    });
    document.addEventListener("pointerdown", (e) => { if (!menu.contains(e.target)) tutup(); }, true);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { e.stopImmediatePropagation(); tutup(); } }, true);
    const ukur = new ResizeObserver(letak), kelas = new MutationObserver(() => requestAnimationFrame(letak));
    for (const q of ["#panel", "#profilDock", "#legend"]) ukur.observe($(q));
    kelas.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    kelas.observe($("#panel"), { attributes: true, attributeFilter: ["class"] });
    $("#panel").addEventListener("transitionend", letak);
    addEventListener("resize", letak);
    tampil();
    requestAnimationFrame(letak);
  }
  const basis = {
    "Topografi": L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
      maxZoom: 17, attribution: 'Peta: © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA), © OpenStreetMap, SRTM',
    }),
    "Citra satelit": L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 18, attribution: "Citra: © Esri, Maxar, Earthstar Geographics",
    }),
    "Terang": L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 16, attribution: "© Esri",
    }),
  };
  const hillshade = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 16, opacity: 0.35, attribution: "Hillshade: © Esri",
  });
  basis["Citra satelit"].addTo(map);
  L.control.layers(basis, { "Bayangan relief": hillshade }, { position: "topright" }).addTo(map);

  const hp = () => window.matchMedia("(max-width: 820px)").matches;
  function pad(px = 40) {
    const dock = $("#profilDock");
    const pn = $("#panel").classList;
    const sheet = !hp() || document.body.classList.contains("panel-tutup") ? 0 : pn.contains("kecil") ? 108 : innerHeight * (pn.contains("penuh") ? 0.88 : 0.46);
    const bawah = sheet + (dock && !dock.hidden ? dock.offsetHeight + 16 : 0);
    return { paddingTopLeft: [px, hp() ? (state.pilih ? px : 110) : px], paddingBottomRight: [hp() ? px : px + 40, bawah + px] };
  }

  // waypoint selalu digambar di atas garis jalur
  map.createPane("wpt").style.zIndex = 450;
  map.createPane("fokus").style.zIndex = 460;
  let penandaFokus = null;
  function fokusKe(ll, label, zoom = 16) {
    if (penandaFokus) map.removeLayer(penandaFokus);
    penandaFokus = L.circleMarker(ll, { pane: "fokus", radius: 11, color: "#fff", weight: 2.5, fill: false, interactive: false }).addTo(map);
    if (label) penandaFokus.bindTooltip(label, { permanent: true, direction: "top", className: "tt-wpt", offset: [0, -10] }).openTooltip();
    map.flyTo(ll, Math.max(map.getZoom(), zoom), { duration: 0.7 });
  }
  function hapusFokus() { if (penandaFokus) { map.removeLayer(penandaFokus); penandaFokus = null; } }

  // generalisasi: segitiga kecil saat peta jauh, terbesar di zoom menengah, mengecil lagi saat melihat jalur
  function aturSkalaGunung() {
    const z = map.getZoom();
    const skala = z <= 7 ? 0.5 : z <= 8 ? 0.6 : z <= 9 ? 0.72 : z <= 11 ? 0.82 : z <= 12 ? 0.68 : 0.52;
    map.getContainer().style.setProperty("--skala-gunung", skala);
    map.getContainer().classList.toggle("nama-tampil", z >= 10); // skala garis 10 km atau lebih dekat
  }
  map.on("zoomend", aturSkalaGunung);
  aturSkalaGunung();

  const lapisGunung = L.layerGroup().addTo(map);
  const lapisJalur = L.layerGroup().addTo(map);
  const lapisWpt = L.layerGroup().addTo(map);
  let penandaHover = null;
  const marker = {};

  function ikonGunung(g, aktif) {
    const t = g.tinggi || 1800;
    const h = Math.round(16 + ((Math.min(Math.max(t, 1400), 3700) - 1400) / 2300) * 14);
    const w = Math.round(h * 1.15);
    const c = STATUS[lv(g)].warna;
    const tepi = lv(g) >= 2 ? "#fff" : "#03253a";
    return L.divIcon({
      className: "m-gunung" + (aktif ? " aktif" : ""),
      iconSize: [w, h], iconAnchor: [w / 2, h],
      html: `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="M1 ${h - 1} ${w / 2} 2 ${w - 1} ${h - 1}Z" fill="${c}" stroke="${tepi}" stroke-width="1.6" stroke-linejoin="round"/>${
        lv(g) >= 2 ? `<path d="M${w / 2 - 3} 9 ${w / 2} 4 ${w / 2 + 3} 9" stroke="#fff" stroke-width="1.6" fill="none"/>` : ""}</svg><span class="nama-gunung">${esc(g.nama)}</span>`,
    });
  }

  function gambarMarker() {
    lapisGunung.clearLayers();
    for (const g of state.data) {
      const m = L.marker([g.lat, g.lon], { icon: ikonGunung(g, state.pilih === g.id), title: g.nama, riseOnHover: true, keyboard: false })
        .bindTooltip(`${esc(g.nama)} <span style="opacity:.7">${g.tinggi ? angka(g.tinggi) + " m" : ""}</span>`, {
          className: "m-label", direction: "top", offset: [0, -18],
        })
        .on("click", () => buka(g.id))
        .on("mouseover", () => document.querySelector(`[data-id="${g.id}"]`)?.classList.add("hover"))
        .on("mouseout", () => document.querySelector(`[data-id="${g.id}"]`)?.classList.remove("hover"));
      m.setZIndexOffset(lv(g) * 100 + (g.tinggi || 0) / 100);
      m.addTo(lapisGunung);
      marker[g.id] = m;
    }
  }

  /* ------------------------------------------------------------------ daftar */
  function lolos(g) {
    if (state.prov.size && ![...state.prov].some((p) => g.prov.includes(p))) return false;
    if (state.status === "dipantau" && !g.magma) return false;
    if (state.status === "waspada" && lv(g) < 2) return false;
    if (state.status === "tidak" && g.magma) return false;
    if (state.jalurSaja && !(g.jalur && g.jalur.via)) return false;
    if (state.cari) {
      const teks = [g.nama, g.prov, g.kawasan, g.jenis, ...(g.jalur?.via_nama || [])].join(" ").toLowerCase();
      if (!state.cari.split(/\s+/).every((k) => teks.includes(k))) return false;
    }
    return true;
  }

  function urutkan(a, b) {
    switch (state.urut) {
      case "status": return lv(b) - lv(a) || (b.tinggi || 0) - (a.tinggi || 0);
      case "nama": return a.nama.localeCompare(b.nama, "id");
      case "barat": return a.lon - b.lon;
      default: return (b.tinggi || 0) - (a.tinggi || 0);
    }
  }

  const ikonKosong = '<svg viewBox="0 0 24 24"><path d="M2 20 9 7l4 6 2-3 7 10Z"/></svg>';

  function gambarDaftar() {
    const hasil = state.data.filter(lolos).sort(urutkan);
    $("#jumlah").textContent = `${hasil.length} dari ${state.data.length} gunung`;
    $("#daftar").innerHTML = hasil.map((g) => `
      <li><button class="item" data-id="${g.id}">
        ${g.foto ? `<img class="thumb" src="${g.foto.thumb}" alt="" loading="lazy" width="58" height="58">` : `<span class="thumb kosong">${ikonKosong}</span>`}
        <span>
          <h3>${esc(g.nama)}</h3>
          <p>${esc(g.prov)} · ${g.jalur && g.jalur.via ? `${g.jalur.via} via` : "tanpa data jalur"}</p>
          <span class="badge b${lv(g)}" style="margin-top:4px">${STATUS[lv(g)].pendek}</span>
        </span>
        <span class="tinggi">${g.tinggi ? angka(g.tinggi) : "±2.000"}<small>m dpl</small></span>
      </button></li>`).join("") || `<li class="note" style="padding:12px">Tidak ada gunung yang cocok dengan saringan.</li>`;
    const ids = new Set(hasil.map((g) => g.id));
    for (const [id, m] of Object.entries(marker)) m.setOpacity(ids.has(id) ? 1 : 0.18);
  }

  function gambarSaringan() {
    $("#fProv").innerHTML = PROV.map((p) => `<button class="chip" data-prov="${p}" aria-pressed="false">${p}</button>`).join("");
    const st = [["semua", "Semua status"], ["dipantau", "Gunung api aktif"], ["waspada", "Waspada ke atas"], ["tidak", "Tidak dipantau"]];
    $("#fStatus").innerHTML = st.map(([k, l]) => `<button class="chip" data-status="${k}" aria-pressed="${k === state.status}">${
      k === "waspada" ? `<i style="background:${STATUS[2].warna}"></i>` : k === "dipantau" ? `<i style="background:${STATUS[1].warna}"></i>` : ""}${l}</button>`).join("");
  }

  function gambarStat() {
    const d = state.data;
    const via = d.reduce((s, g) => s + (g.jalur?.via || 0), 0);
    $("#stats").innerHTML = [
      [d.length, "gunung"], [d.filter((g) => g.magma).length, "gunung api aktif"], [via, "jalur"],
    ].map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join("");
    const t = new Date(state.meta.tanggal_magma);
    $("#tglMagma").textContent = "· " + t.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  /* ------------------------------------------------------------------ detail */
  async function ambilJalur(id) {
    if (!state.cache[id]) state.cache[id] = fetch(`data/jalur/${id}.geojson`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    return state.cache[id];
  }

  function spark(profil, warna) {
    const w = 120, h = 26;
    const maxX = profil[profil.length - 1][0] || 1;
    const es = profil.map((p) => p[1]);
    const lo = Math.min(...es), hi = Math.max(...es);
    const pts = profil.map((p) => `${((p[0] / maxX) * w).toFixed(1)},${(h - 2 - ((p[1] - lo) / (hi - lo || 1)) * (h - 4)).toFixed(1)}`);
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="M0,${h} L${pts.join(" L")} L${w},${h}Z" fill="${warna}" opacity=".18"/><polyline points="${pts.join(" ")}" fill="none" stroke="${warna}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
  }

  async function buka(id, viaNama = null, { terbang = true } = {}) {
    const g = state.data.find((x) => x.id === id);
    if (!g) return;
    const lama = state.pilih;
    aturPanel(true);
    state.pilih = id;
    state.via = null;
    if (lama && marker[lama]) marker[lama].setIcon(ikonGunung(state.data.find((x) => x.id === lama), false));
    marker[id].setIcon(ikonGunung(g, true));
    $("#viewList").hidden = true;
    $("#viewDetail").hidden = false;
    $("#viewDetail").scrollTop = 0;
    $("#panel").classList.remove("kecil");
    lapisJalur.clearLayers();
    lapisWpt.clearLayers();
    tutupProfil();

    const s = STATUS[lv(g)];
    const magmaUrl = "https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas";
    $("#detail").innerHTML = `
      ${g.foto ? `<figure class="hero"><img src="${g.foto.src}" alt="Foto ${esc(g.nama)}"><figcaption>Foto: ${esc(g.foto.kredit)} · ${esc(g.foto.lisensi)} · <a href="${g.foto.url}" target="_blank" rel="noopener">Wikimedia Commons</a></figcaption></figure>`
        : `<div class="hero kosong">Belum ada foto berlisensi bebas</div>`}
      <div class="d-body">
        <div class="d-title"><h2>${esc(g.nama)}</h2><span class="elev">${g.tinggi ? angka(g.tinggi) : "±2.000"} <small>m dpl</small></span></div>
        <p class="d-meta">${esc(g.jenis)} · ${esc(g.prov)}${g.tinggi_ket ? `<br>${esc(g.tinggi_ket)}` : ""}</p>
        <div class="status-box">
          <div class="row"><span class="badge b${lv(g)}">${s.label}</span>${g.magma ? `<a href="${magmaUrl}" target="_blank" rel="noopener">MAGMA Indonesia ↗</a>` : ""}</div>
          <div class="row"><span>${g.magma ? `Nama di MAGMA: ${esc(g.magma_nama)} · per ${new Date(state.meta.tanggal_magma).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`
            : "Bukan gunung api yang dipantau rutin. Ini tidak berarti “mati”."}</span></div>
        </div>
        <button type="button" class="btn-3d" id="btn3d">Lihat ${esc(g.nama)} dalam 3D</button>
        ${g.peringatan ? `<div class="warn">⚠ ${esc(g.peringatan)}</div>` : ""}
        <p class="desk">${esc(g.desk)}</p>
        <dl class="facts">
          <div><dt>Kawasan</dt><dd>${esc(g.kawasan)}</dd></div>
          <div><dt>Koordinat penanda</dt><dd>${g.lat.toFixed(4)}, ${g.lon.toFixed(4)}<br><small style="color:var(--abu-3)">${esc(g.koord_sumber)}</small></dd></div>
          <div><dt>Sumber tinggi</dt><dd>${esc(g.tinggi_sumber || "–")}</dd></div>
          <div><dt>Bacaan lanjut</dt><dd>${g.wiki ? `<a href="${g.wiki}" target="_blank" rel="noopener">Wikipedia ↗</a>` : "–"}</dd></div>
        </dl>
        <div id="viaBox">${g.jalur ? `<p class="note">Memuat jalur…</p>` : `<div class="sec-h"><h3>Jalur pendakian</h3></div><p class="note">Belum ada data jalur dari Bank Data Astacala untuk gunung ini.</p>`}</div>
      </div>`;

    $("#btn3d")?.addEventListener("click", () => buka3d(g));
    if (terbang && !g.jalur) map.flyToBounds(L.latLng(g.lat, g.lon).toBounds(6000), { ...pad(40), maxZoom: 13, duration: 0.8 });
    if (!viaNama) setHash(id);
    if (!g.jalur) return;

    let fc;
    try { fc = await ambilJalur(id); } catch (e) {
      $("#viaBox").innerHTML = `<p class="note">Gagal memuat data jalur (${esc(e.message)}).</p>`;
      return;
    }
    if (state.pilih !== id) return;
    const vias = fc.properties.via;
    const warna = Object.fromEntries(vias.map((v, i) => [v.nama, WARNA_VIA[i % WARNA_VIA.length]]));
    state._warna = warna;
    const garis = fc.features.filter((f) => f.geometry.type === "LineString");
    const titik = fc.features.filter((f) => f.geometry.type === "Point");

    const layerSeg = {};
    for (const f of garis) {
      const v = f.properties.via.find((n) => warna[n]);
      const tutup = f.properties.status === "ditutup";
      const l = L.geoJSON(f, { style: gayaSeg(v, tutup) })
        .bindTooltip(`${tutup ? "⛔ Jalur ditutup" : esc(f.properties.via.join(" / "))} · ${angka(f.properties.jarak_km, 1)} km · ${angka(f.properties.ele_min)}–${angka(f.properties.ele_max)} m`, { sticky: true })
        .on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          if (v && state.via !== v) pilihVia(v, { terbang: false });
          map.flyToBounds(l.getBounds(), { ...pad(50), maxZoom: 16, duration: 0.7 });
        });
      l.addTo(lapisJalur);
      layerSeg[f.properties.id] = { l, f, v, tutup };
    }
    for (const f of titik) {
      const k = WPT[f.properties.jenis] || WPT.lain;
      if (f.properties.jenis === "lain" && titik.length > 40) continue;
      const ll = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
      L.circleMarker(ll, {
        pane: "wpt", radius: k.r, color: "#03253a", weight: 1.5, fillColor: k.warna, fillOpacity: 1,
      }).bindTooltip(`${esc(f.properties.nama)}${f.properties.ele ? ` · ${angka(f.properties.ele)} m` : ""}`, { className: "tt-wpt", direction: "top" })
        .on("click", () => fokusKe(ll, null, 16))
        .addTo(lapisWpt);
    }
    for (const v of vias) {
      L.circleMarker([v.basecamp[1], v.basecamp[0]], { pane: "wpt", radius: 8, color: "#03253a", weight: 2, fillColor: warna[v.nama], fillOpacity: 1 })
        .bindTooltip(`Via ${esc(v.nama)}`, { className: "tt-wpt", direction: "top", permanent: map.getZoom() >= 13 })
        .on("click", () => pilihVia(v.nama)).addTo(lapisWpt);
    }
    const b = L.featureGroup(Object.values(layerSeg).map((x) => x.l)).getBounds();
    if (b.isValid() && terbang) map.flyToBounds(b, { ...pad(40), maxZoom: 14, duration: 0.8 });

    const penghubung = garis.filter((f) => !f.properties.via.some((n) => warna[n]) && f.properties.status !== "ditutup").length;
    const ditutup = garis.filter((f) => f.properties.status === "ditutup").length;
    $("#viaBox").innerHTML = `
      <div class="sec-h"><h3>Jalur per via</h3><span>${vias.length} via · ${angka(fc.features.length - titik.length)} segmen</span></div>
      <div class="vias">${vias.map((v) => `
        <button class="via" data-via="${esc(v.nama)}" aria-pressed="false">
          <span class="bar" style="background:${warna[v.nama]}"></span>
          <span><h4>Via ${esc(v.nama)}</h4>
            <p>${angka(v.ele_awal)} → ${angka(v.ele_puncak)} m · naik ±${angka(v.naik_m)} m</p>
            ${spark(v.profil, warna[v.nama])}</span>
          <span class="num"><b>${angka(v.jarak_km, 1)}</b>km</span>
        </button>`).join("") || `<p class="note">Track tersedia, tetapi titik awalnya tidak bisa dipastikan sebagai basecamp. Ditampilkan sebagai jalur penghubung (garis putus-putus).</p>`}
      </div>
      <div class="wpt-legend">${Object.entries(WPT).filter(([k]) => k !== "lain").map(([, k]) => `<span><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="${k.warna}" stroke="#03253a"/></svg>${k.label}</span>`).join("")}
        ${penghubung ? `<span><svg width="18" height="6"><line x1="0" y1="3" x2="18" y2="3" stroke="#b9bfb8" stroke-width="2" stroke-dasharray="4 3"/></svg>Jalur penghubung</span>` : ""}
        ${ditutup ? `<span><svg width="18" height="6"><line x1="1" y1="3" x2="18" y2="3" stroke="#d7263d" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 5"/></svg>Jalur ditutup</span>` : ""}</div>
      <p class="note">Jarak dan total naik dihitung dari rute utama tiap via (basecamp → titik tertinggi) memakai elevasi Copernicus DEM 30 m, sehingga bisa berbeda beberapa puluh meter dari angka di papan basecamp. Track: Bank Data Astacala (rekaman anggota, bukan jalur resmi). Selalu cek status buka/tutup ke pengelola.</p>`;

    state.via = null;
    state._seg = layerSeg;
    state._vias = vias;
    state._titik = titik;
    state._warna = warna;
    $("#viaBox").querySelectorAll(".via").forEach((el) => el.addEventListener("click", () => pilihVia(el.dataset.via)));
    if (viaNama) pilihVia(viaNama, { terbang });
  }

  function gayaSeg(v, tutup) {
    if (tutup) return { color: "#d7263d", weight: 3, opacity: 0.85, dashArray: "2 7", lineCap: "round" };
    return { color: v ? state._warna?.[v] ?? "#b9bfb8" : "#b9bfb8", weight: v ? 4 : 2.5, opacity: v ? 0.9 : 0.6, dashArray: v ? null : "5 6" };
  }

  function pilihVia(nama, { terbang = true } = {}) {
    const v = state._vias?.find((x) => x.nama === nama);
    if (!v) return;
    const sama = state.via === nama;
    state.via = sama ? null : nama;
    document.querySelectorAll(".via").forEach((el) => el.setAttribute("aria-pressed", String(el.dataset.via === state.via)));
    for (const { l, f, v: vv, tutup } of Object.values(state._seg)) {
      if (!state.via || tutup) {
        l.setStyle(gayaSeg(vv, tutup));
        continue;
      }
      const anggota = f.properties.via.includes(state.via);
      const utama = v.rute.includes(f.properties.id);
      l.setStyle({ color: anggota ? state._warna[state.via] : "#b9bfb8", opacity: anggota ? 1 : 0.25, weight: utama ? 6 : anggota ? 3.5 : 2 });
      if (anggota) l.bringToFront();
    }
    if (!state.via) { tutupProfil(); setHash(state.pilih); return; }
    setHash(state.pilih, state.via);
    if (hp()) { $("#panel").classList.remove("penuh"); $("#panel").classList.add("kecil"); }
    gambarProfil(v, state._warna[nama]);
    if (terbang) {
      const ll = v.profil.map((p) => [p[3], p[2]]);
      map.flyToBounds(L.latLngBounds(ll), { ...pad(50), maxZoom: 15, duration: 0.7 });
    }
  }

  /* ------------------------------------------------------------------ sembunyikan panel & legenda */
  function aturPanel(buka) {
    if (buka !== document.body.classList.contains("panel-tutup")) return;
    document.body.classList.toggle("panel-tutup", !buka);
    const b = $("#btnPanel"), teks = buka ? "Sembunyikan panel" : "Tampilkan panel";
    b.setAttribute("aria-expanded", String(buka));
    b.setAttribute("aria-label", teks);
    b.title = teks;
    // ukuran peta berubah: Leaflet dan profil elevasi digambar ulang
    setTimeout(() => window.dispatchEvent(new Event("resize")), 260);
  }

  function aturLegenda(buka) {
    $("#legend").classList.toggle("ringkas", !buka);
    $("#btnLegenda").setAttribute("aria-expanded", String(buka));
    localStorage.setItem("legenda", buka ? "buka" : "tutup");
  }

  /* ------------------------------------------------------------------ tampilan 3D */
  function buka3d(g) {
    const src = tigaD(g.id);
    $("#judul3d").textContent = `Gunung ${g.nama} dalam 3D`;
    $("#tab3d").href = src;
    $("#bingkai3d").src = src;
    $("#bingkai3d").onload = (e) => e.target.contentWindow?.focus(); // agar tombol keyboard langsung bekerja
    $("#dlg3d").showModal();
  }

  /* ------------------------------------------------------------------ profil elevasi */
  // Proyeksikan waypoint ke garis profil: ambil yang ≤ 150 m dari rute, catat km & elevasi di kurva.
  function wptDiProfil(v) {
    const p = v.profil, hasil = [];
    for (const f of state._titik || []) {
      const [lon, lat] = f.geometry.coordinates;
      const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110540;
      let best = { d: Infinity };
      for (let i = 0; i < p.length - 1; i++) {
        const ax = (p[i][2] - lon) * kx, ay = (p[i][3] - lat) * ky;
        const bx = (p[i + 1][2] - lon) * kx, by = (p[i + 1][3] - lat) * ky;
        const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
        const t = Math.max(0, Math.min(1, -(ax * vx + ay * vy) / l2));
        const d = Math.hypot(ax + t * vx, ay + t * vy);
        if (d < best.d) best = { d, km: p[i][0] + t * (p[i + 1][0] - p[i][0]), ele: p[i][1] + t * (p[i + 1][1] - p[i][1]) };
      }
      if (best.d <= 150) hasil.push({ ...best, nama: f.properties.nama, jenis: f.properties.jenis, eleWpt: f.properties.ele, ll: [lat, lon] });
    }
    hasil.sort((a, b) => a.km - b.km);
    const lihat = new Set();
    return hasil.filter((w) => { const k = w.nama.toLowerCase(); if (lihat.has(k)) return false; lihat.add(k); return true; });
  }

  function gambarProfil(v, warna) {
    $("#profilDock").hidden = false;
    $("#profilJudul").textContent = `Via ${v.nama}`;
    $("#profilInfo").innerHTML = `${angka(v.jarak_km, 1)} km · naik ±${angka(v.naik_m)} m · ${angka(v.ele_awal)} → ${angka(v.ele_puncak)} m dpl<i class="petunjuk" style="font-style:normal"> · klik grafik untuk zoom ke titik</i>`;
    const box = $("#profil");
    const W = box.clientWidth || 600, H = box.clientHeight || 150;
    const m = { l: 44, r: 10, t: 48, b: 22 };
    const wpt = wptDiProfil(v);
    const p = v.profil;
    const maxX = p[p.length - 1][0];
    const es = p.map((x) => x[1]);
    const lo = Math.floor(Math.min(...es) / 100) * 100, hi = Math.ceil(Math.max(...es) / 100) * 100;
    const X = (d) => m.l + (d / maxX) * (W - m.l - m.r);
    const Y = (e) => H - m.b - ((e - lo) / (hi - lo || 1)) * (H - m.t - m.b);
    const jalan = p.map((x) => `${X(x[0]).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(" L");
    const langkahY = (hi - lo) > 1500 ? 500 : (hi - lo) > 600 ? 200 : 100;
    let grid = "";
    for (let e = lo; e <= hi; e += langkahY) grid += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(e)}" y2="${Y(e)}" stroke="#1b5f8f"/><text x="${m.l - 6}" y="${Y(e) + 4}" text-anchor="end" fill="#86adc8" font-size="10">${angka(e)}</text>`;
    const langkahX = maxX > 12 ? 2 : maxX > 5 ? 1 : 0.5;
    for (let d = 0; d <= maxX + 1e-6; d += langkahX) grid += `<text x="${X(d)}" y="${H - 6}" text-anchor="middle" fill="#86adc8" font-size="10">${angka(d, langkahX < 1 ? 1 : 0)}${d === 0 ? " km" : ""}</text>`;
    // label: yang penting dulu (puncak, basecamp, camp, air, pos, lain), maks. 3 baris tanpa tabrakan
    const PRIO = { puncak: 0, basecamp: 1, camp: 2, air: 3, pos: 4, lain: 5 };
    const baris = [[], [], []];
    const label = new Map();
    for (const w of [...wpt].sort((a, b) => (PRIO[a.jenis] ?? 5) - (PRIO[b.jenis] ?? 5))) {
      const teks = w.nama.length > 18 ? w.nama.slice(0, 17) + "…" : w.nama;
      const lebar = teks.length * 5.3 + 6;
      const x = X(w.km);
      const kiri = Math.min(Math.max(x - lebar / 2, m.l), W - m.r - lebar);
      const r = baris.findIndex((isi) => isi.every(([a, b]) => kiri > b + 4 || kiri + lebar < a - 4));
      if (r < 0) continue;
      baris[r].push([kiri, kiri + lebar]);
      label.set(w, { teks, kiri, lebar, ly: 11 + r * 12 });
    }
    let wptSvg = "";
    for (const w of wpt) {
      const k = WPT[w.jenis] || WPT.lain;
      const x = X(w.km), y = Y(w.ele), lb = label.get(w);
      if (lb) wptSvg += `<line x1="${x}" x2="${x}" y1="${lb.ly + 3}" y2="${y}" stroke="${k.warna}" stroke-opacity=".4" stroke-dasharray="2 2"/>`
        + `<text x="${lb.kiri + lb.lebar / 2}" y="${lb.ly}" text-anchor="middle" fill="${k.warna}" font-size="9.5" font-weight="600">${esc(lb.teks)}</text>`;
      wptSvg += `<circle cx="${x}" cy="${y}" r="${w.jenis === "lain" ? 3 : 4}" fill="${k.warna}" stroke="#03253a" stroke-width="1.5"><title>${esc(w.nama)}</title></circle>`;
    }
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Profil elevasi via ${esc(v.nama)}">
      ${grid}
      <path d="M${X(0)},${H - m.b} L${jalan} L${X(maxX)},${H - m.b}Z" fill="${warna}" opacity=".22"/>
      <path d="M${jalan}" fill="none" stroke="${warna}" stroke-width="2"/>
      ${wptSvg}
      <line id="pLine" y1="${m.t}" y2="${H - m.b}" stroke="#e9e6df" stroke-width="1" visibility="hidden"/>
      <circle id="pDot" r="4" fill="#fff" stroke="${warna}" stroke-width="2" visibility="hidden"/>
      <rect x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent" id="pHit"/>
    </svg><div class="tip" id="pTip" hidden></div>`;
    const hit = $("#pHit"), line = $("#pLine"), dot = $("#pDot"), tip = $("#pTip");
    const gerak = (ev) => {
      const r = box.getBoundingClientRect();
      const cx = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) * (W / r.width);
      const d = Math.max(0, Math.min(maxX, ((cx - m.l) / (W - m.l - m.r)) * maxX));
      let i = 0;
      while (i < p.length - 1 && p[i + 1][0] < d) i++;
      const q = p[i];
      line.setAttribute("x1", X(q[0])); line.setAttribute("x2", X(q[0]));
      dot.setAttribute("cx", X(q[0])); dot.setAttribute("cy", Y(q[1]));
      line.setAttribute("visibility", "visible"); dot.setAttribute("visibility", "visible");
      tip.hidden = false;
      tip.style.left = `${(X(q[0]) / W) * 100}%`;
      const dekat = wpt.find((w) => Math.abs(w.km - q[0]) <= maxX * 0.012);
      tip.textContent = `${angka(q[0], 1)} km · ${angka(q[1])} m${dekat ? ` · ${dekat.nama}` : ""}`;
      const ll = [q[3], q[2]];
      if (!penandaHover) penandaHover = L.marker(ll, { icon: L.divIcon({ className: "m-hover" }), interactive: false }).addTo(map);
      else penandaHover.setLatLng(ll);
    };
    const keluar = () => {
      line.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); tip.hidden = true;
      if (penandaHover) { map.removeLayer(penandaHover); penandaHover = null; }
    };
    hit.addEventListener("mousemove", gerak);
    hit.addEventListener("touchmove", gerak, { passive: true });
    hit.addEventListener("click", (ev) => {
      const r = box.getBoundingClientRect();
      const d = Math.max(0, Math.min(maxX, (((ev.clientX - r.left) * (W / r.width) - m.l) / (W - m.l - m.r)) * maxX));
      const dekat = wpt.find((w) => Math.abs(w.km - d) <= maxX * 0.012);
      if (dekat) return fokusKe(dekat.ll, `${esc(dekat.nama)}${dekat.eleWpt ? ` · ${angka(dekat.eleWpt)} m` : ""}`, 16);
      let i = 0;
      while (i < p.length - 1 && p[i + 1][0] < d) i++;
      fokusKe([p[i][3], p[i][2]], `${angka(p[i][0], 1)} km · ${angka(p[i][1])} m`, 16);
    });
    hit.style.cursor = "pointer";
    hit.addEventListener("mouseleave", keluar);
    hit.addEventListener("touchend", keluar);
  }

  function tutupProfil() {
    $("#profilDock").hidden = true;
    hapusFokus();
    if (penandaHover) { map.removeLayer(penandaHover); penandaHover = null; }
  }

  function kembali() {
    const lama = state.pilih;
    state.pilih = null;
    state.via = null;
    if (lama) marker[lama].setIcon(ikonGunung(state.data.find((x) => x.id === lama), false));
    lapisJalur.clearLayers();
    lapisWpt.clearLayers();
    tutupProfil();
    hapusFokus();
    $("#viewDetail").hidden = true;
    $("#viewList").hidden = false;
    setHash();
    const yangTampil = state.data.filter(lolos);
    if (yangTampil.length) map.flyToBounds(L.latLngBounds(yangTampil.map((g) => [g.lat, g.lon])), { ...pad(30), duration: 0.8 });
  }

  /* ------------------------------------------------------------------ URL */
  let abaikanHash = false;
  function setHash(id, via) {
    abaikanHash = true;
    const h = id ? `#/${id}${via ? "/" + encodeURIComponent(via) : ""}` : "#/";
    if (location.hash !== h) history.replaceState(null, "", h);
    setTimeout(() => { abaikanHash = false; }, 0);
  }
  function dariHash(terbang = true) {
    const [, id, via] = location.hash.split("/");
    if (id && state.data.some((g) => g.id === id)) buka(id, via ? decodeURIComponent(via) : null, { terbang });
  }
  window.addEventListener("hashchange", () => { if (!abaikanHash) dariHash(); });

  /* ------------------------------------------------------------------ tentang */
  function isiTentang() {
    const fotos = state.data.filter((g) => g.foto);
    $("#tentangIsi").innerHTML = `
      <h2>Sumber data &amp; metodologi</h2>
      <p>Peta ini menggabungkan data terbuka. <strong>Bukan pengganti informasi resmi</strong>: sebelum mendaki, cek status di MAGMA Indonesia dan pengumuman pengelola kawasan.</p>
      <h3>Data</h3>
      <ul>
        <li><strong>Tingkat aktivitas gunung api</strong>: <a href="https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas" target="_blank" rel="noopener">MAGMA Indonesia – Badan Geologi</a>, diambil ${new Date(state.meta.tanggal_magma).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}. Gunung yang tidak ada di daftar MAGMA ditandai “tidak dipantau”, bukan “tidak aktif”.</li>
        <li><strong>Jalur pendakian</strong>: <a href="https://astacala.org/bank-data" target="_blank" rel="noopener">Bank Data Jalur Pendakian Gunung, Astacala</a> (Perhimpunan Mahasiswa Pecinta Alam Universitas Telkom), diinisiasi Wahyu Djatmiko (A-030-H). Rekaman GPS anggota, bukan jalur resmi.</li>
        <li><strong>Daftar via &amp; status jalur</strong>: <a href="https://trackgunung.blogspot.com/" target="_blank" rel="noopener">trackgunung.blogspot.com</a> (peta Google My Maps per gunung). Dipakai untuk menentukan titik awal tiap via resmi dan menandai jalur berstatus CLOSE.</li>
        <li><strong>Elevasi &amp; profil</strong>: Copernicus DEM GLO-30 (© DLR e.V. 2010–2014 dan © Airbus Defence and Space GmbH 2014–2018, disediakan di bawah program COPERNICUS oleh Uni Eropa dan ESA).</li>
        <li><strong>Tinggi &amp; koordinat puncak</strong>: Wikidata; untuk beberapa gunung koordinat diambil dari waypoint puncak Astacala karena data Wikidata kosong atau meleset.</li>
        <li><strong>Peta dasar</strong>: OpenTopoMap, Esri World Imagery, Esri World Hillshade.</li>
      </ul>
      <h3>Pengolahan</h3>
      <ul>
        <li>Track GPX Astacala untuk ${angka(state.data.filter((g) => g.jalur).length)} gunung di Pulau Jawa dibaca, segmen ganda dibuang, lalu geometri disederhanakan (Douglas–Peucker ±5 m).</li>
        <li>Segmen dikelompokkan per <strong>via</strong>: segmen yang ujung bawahnya ≤ 600 m dari basecamp/gerbang menjadi awal via, lalu segmen yang menyambung di atasnya ikut via itu. Untuk gunung yang punya daftar via di trackgunung, titik awal via diambil dari waypoint basecamp/gerbang via tersebut; track yang melewati titik itu dipotong di sana.</li>
        <li>Total naik dihitung dari elevasi DEM dengan ambang 5 m agar derau DEM tidak ikut terhitung.</li>
      </ul>
      <h3>Kredit foto (Wikimedia Commons)</h3>
      <table><tr><th>Gunung</th><th>Fotografer</th><th>Lisensi</th></tr>
      ${fotos.map((g) => `<tr><td>${esc(g.nama)}</td><td><a href="${g.foto.url}" target="_blank" rel="noopener">${esc(g.foto.kredit)}</a></td><td>${esc(g.foto.lisensi)}</td></tr>`).join("")}
      </table>
      <p style="margin-top:14px">Dibuat oleh <a href="https://www.linkedin.com/in/radhyka-galih-pranata-b78249209/" target="_blank" rel="noopener">Radhyka Galih Pranata</a>.</p>`;
  }

  /* ------------------------------------------------------------------ event */
  $("#cari").addEventListener("input", (e) => { state.cari = e.target.value.trim().toLowerCase(); gambarDaftar(); });
  $("#urut").addEventListener("change", (e) => { state.urut = e.target.value; gambarDaftar(); });
  $("#fJalur").addEventListener("change", (e) => { state.jalurSaja = e.target.checked; gambarDaftar(); });
  $("#fProv").addEventListener("click", (e) => {
    const b = e.target.closest("[data-prov]"); if (!b) return;
    const p = b.dataset.prov;
    state.prov.has(p) ? state.prov.delete(p) : state.prov.add(p);
    b.setAttribute("aria-pressed", String(state.prov.has(p)));
    gambarDaftar();
  });
  $("#fStatus").addEventListener("click", (e) => {
    const b = e.target.closest("[data-status]"); if (!b) return;
    state.status = b.dataset.status;
    document.querySelectorAll("[data-status]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    gambarDaftar();
  });
  $("#daftar").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) buka(b.dataset.id); });
  $("#daftar").addEventListener("mouseover", (e) => {
    const b = e.target.closest("[data-id]"); if (b) marker[b.dataset.id]?.openTooltip();
  });
  $("#daftar").addEventListener("mouseout", (e) => {
    const b = e.target.closest("[data-id]"); if (b) marker[b.dataset.id]?.closeTooltip();
  });
  $("#btnKembali").addEventListener("click", kembali);
  $("#tutup3d").addEventListener("click", () => { $("#dlg3d").close(); $("#bingkai3d").removeAttribute("src"); });
  // kosongkan bingkai saat ditutup supaya rendering 3D berhenti
  $("#dlg3d").addEventListener("close", () => $("#bingkai3d").removeAttribute("src"));
  $("#btnPanel").addEventListener("click", () => aturPanel(document.body.classList.contains("panel-tutup")));
  $("#btnLegenda").addEventListener("click", () => aturLegenda($("#legend").classList.contains("ringkas")));
  aturLegenda(localStorage.getItem("legenda") !== "tutup");
  $("#profilTutup").addEventListener("click", () => { if (state.via) pilihVia(state.via); else tutupProfil(); });
  $("#btnTentang").addEventListener("click", () => $("#dlgTentang").showModal());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && state.pilih && !$("#dlgTentang").open && !$("#dlg3d").open) kembali(); });
  $("#sheetHandle").addEventListener("click", () => {
    const p = $("#panel");
    if (p.classList.contains("kecil")) p.classList.remove("kecil");
    else if (p.classList.contains("penuh")) { p.classList.remove("penuh"); p.classList.add("kecil"); }
    else p.classList.add("penuh");
  });
  window.addEventListener("resize", () => {
    if (state.via && !$("#profilDock").hidden) gambarProfil(state._vias.find((x) => x.nama === state.via), state._warna[state.via]);
  });

  /* ------------------------------------------------------------------ mulai */
  fetch("data/gunung.json", { cache: "no-cache" }).then((r) => r.json()).then((d) => {
    state.data = d.gunung;
    state.meta = d.meta;
    gambarSaringan();
    gambarStat();
    gambarMarker();
    gambarDaftar();
    isiTentang();
    if (location.hash.length > 2) dariHash(true);
    else map.fitBounds(L.latLngBounds(state.data.map((g) => [g.lat, g.lon])), pad(30));
  }).catch((e) => {
    $("#daftar").innerHTML = `<li class="note" style="padding:12px">Gagal memuat data (${esc(e.message)}). Jika membuka berkas langsung, jalankan lewat server lokal.</li>`;
  });
})();
