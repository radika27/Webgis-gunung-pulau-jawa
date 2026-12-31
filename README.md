# Atlas Gunung Jawa

WebGIS statis berisi 62 gunung di Pulau Jawa: status aktivitas gunung api dari MAGMA Indonesia, jalur pendakian **dibagi per via** dari Bank Data Astacala, profil elevasi tiap via, dan foto berlisensi bebas.

Demo: https://radika27.github.io/Webgis-gunung-pulau-jawa/

## Fitur

- Penanda segitiga diwarnai menurut tingkat aktivitas MAGMA (Level I–IV). Gunung di luar daftar MAGMA ditandai "tidak dipantau", bukan "tidak aktif".
- Saringan provinsi dan status, filter "punya data jalur", pencarian nama gunung, kawasan, atau basecamp, serta pengurutan.
- Panel detail berisi foto dan kreditnya, status MAGMA beserta tanggal pengambilan, peringatan, deskripsi, dan sumber tinggi dan koordinat.
- Jalur per via berwarna. Memilih via akan menyorot rute utama dan menampilkan profil elevasi interaktif berisi waypoint (pos, camp, sumber air, puncak). Klik grafik untuk zoom ke titik itu di peta.
- Jalur yang ditutup ditandai garis titik-titik merah.
- Tautan langsung ke gunung atau via, misalnya `#/merbabu/Selo`.
- Tampilan 3D untuk semua gunung (`3d/gunung.html?id=<id>`), bisa diputar, digeser (W A S D), dan diklik jalurnya untuk melihat profil elevasi. Medan (Terrain Tiles AWS) dan citra (Esri) dimuat saat dibuka, jadi tidak ada data 3D di repo.
- Studio 3D saat halaman 3D dibuka di tab baru: rekam video dan gambar, tambah jalur sendiri (gambar di medan atau impor GPX/KML/GeoJSON), ganti permukaan (citra, hitam putih, gradien, kontur), buat poster A4/A3, serta ekspor ke Blender (GLB), printer 3D (3MF/STL), dan data jalur (GPX/GeoJSON/CSV).
- Tampilan ponsel memakai bottom sheet.
- Peta dasar: OpenTopoMap, citra Esri, dan Esri Light Gray, dengan bayangan relief.

## Struktur

```
index.html, css/, js/app.js        antarmuka (Leaflet 1.9.4 di vendor/, tanpa build)
data/gunung.json                   katalog 62 gunung
data/jalur/<id>.geojson            segmen jalur + waypoint + ringkasan via
data/ringkasan_jalur.json          ringkasan antara untuk bangun_data.py
img/gunung/                        foto WebP (960 px) + thumbnail
3d/gunung.html                     tampilan 3D (three.js di vendor/)
3d/studio.js, poster.js, cetak.js  alat studio: jalur, tampilan, ekspor, poster, cetak 3D
tools/katalog.py                   deskripsi, status MAGMA, tinggi (diedit manual)
tools/olah_jalur.py                GPX Astacala → GeoJSON per via (+ elevasi Copernicus DEM)
tools/bangun_data.py               katalog + Wikidata + foto → data/gunung.json
```

## Menjalankan secara lokal

```
python -m http.server 8000
```

Lalu buka http://localhost:8000. Halaman tidak bisa dibuka langsung sebagai `file://` karena data dimuat lewat `fetch`.

## Membangun ulang data

```
pip install rasterio pillow numpy
python tools/olah_jalur.py <folder_gpx_astacala> <folder_kml_trackgunung>
python tools/bangun_data.py <folder_wiki>
```

`olah_jalur.py` membaca DEM Copernicus GLO-30 langsung dari bucket AWS publik dan menyimpannya di cache `tools/.cache_dem.pkl`. Status MAGMA ada di `tools/katalog.py` (`TANGGAL_MAGMA`) dan harus diperbarui secara manual.

## Metodologi via

1. Track GPX dipecah menjadi segmen. Segmen ganda dibuang, lalu geometri disederhanakan dengan Douglas–Peucker (±5 m).
2. Untuk 34 gunung, daftar via diambil dari peta trackgunung.blogspot.com dan tiap via dijangkarkan ke waypoint basecamp atau gerbangnya (`VIA_RESMI` di `olah_jalur.py`). Track yang melewati jangkar dipotong di titik itu. Untuk gunung lain, segmen yang ujung bawahnya berjarak ≤ 600 m dari waypoint basecamp atau gerbang menjadi awal sebuah via. Segmen yang menyambung di atasnya (≤ 200 m) ikut masuk via tersebut.
3. Nama via dirapikan dengan alias manual per gunung. Via dengan panjang < 1 km atau kenaikan < 400 m dibuang. Segmen sisanya ditampilkan sebagai "jalur penghubung".
4. Jarak dan total naik dihitung dari rute utama (basecamp → titik tertinggi) memakai elevasi DEM dengan ambang 5 m.

## Keterbatasan

- Track Astacala adalah rekaman GPS anggota, bukan jalur resmi. Sebagian jalur bisa sudah ditutup atau dipindah.
- Via resmi yang belum punya track di data: Sadarehe (Ciremai) dan Sumberwringin (Raung). Burangrang via Pintu Komando juga belum punya titik awal.
- Status buka/tutup hanya tersedia untuk Gede–Pangrango (dari peta My Maps trackgunung).
- 18 gunung belum punya foto berlisensi bebas: Rakutak, Kembang, Kencana, Lorokan, Pundak, Piramid, Karang, Aseupan, Parakasak, Sawal, Sagara, Karacak, Kerenceng, Pulosari, Sanggabuana, Tampomas, Ringgit, dan Baluran.
- File 3MF/STL sudah diperiksa rapat dan ukurannya benar, tetapi belum dicoba di slicer atau printer sungguhan.
- Belum ada peta Kawasan Rawan Bencana (KRB).
- Status MAGMA adalah potret pada tanggal pengambilan, bukan data langsung.

## Sumber dan lisensi

- Status gunung api: [MAGMA Indonesia – PVMBG, Badan Geologi](https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas)
- Jalur pendakian: [Bank Data Jalur Pendakian Gunung – Astacala](https://astacala.org/bank-data), diinisiasi oleh Wahyu Djatmiko (A-030-H)
- Daftar via dan status jalur: [trackgunung.blogspot.com](https://trackgunung.blogspot.com/) (KML Google My Maps; GPX-nya identik dengan Bank Data Astacala)
- Elevasi: Copernicus DEM GLO-30 © DLR e.V. 2010–2014 dan © Airbus Defence and Space GmbH 2014–2018, disediakan di bawah program COPERNICUS oleh Uni Eropa dan ESA
- Tinggi dan koordinat: Wikidata (CC0)
- Foto: Wikimedia Commons. Fotografer dan lisensi tiap foto tercantum di dialog "Sumber & metodologi".
- Medan 3D: Terrain Tiles (AWS Open Data; SRTM dan lainnya)
- Peta dasar: OpenTopoMap (CC-BY-SA), Esri. Citra Esri tunduk pada ketentuan Esri.

Dibuat oleh [Radhyka Galih Pranata](https://www.linkedin.com/in/radhyka-galih-pranata-b78249209/).
