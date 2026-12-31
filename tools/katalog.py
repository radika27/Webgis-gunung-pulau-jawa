"""Katalog gunung: sumber kebenaran untuk nama, tinggi, status, dan deskripsi.

Status MAGMA = tingkat aktivitas dari https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas
(dicek 31 Desember 2026). None = tidak ada di daftar MAGMA.
Tinggi: Wikidata kecuali diberi sumber lain di kolom `tinggi_sumber`.
"""

TANGGAL_MAGMA = "2026-12-31"

KATALOG = [
    # ---------------------------------------------------------------- JAWA BARAT
    dict(id="salak", nama="Salak", prov="Jawa Barat", tinggi=2211, magma=1, magma_nama="Salak",
         jenis="Gunung api strato (kompleks)", kawasan="TN Gunung Halimun Salak",
         desk="Kompleks gunung api strato di perbatasan Kabupaten Bogor dan Sukabumi dengan beberapa puncak (Salak I dan Salak II). "
              "Aktivitasnya kini terlihat di Kawah Ratu berupa solfatara dan fumarol. Lereng curam berhutan lebat dan kabut yang cepat turun "
              "membuat navigasi di Salak menuntut kehati-hatian."),
    dict(id="gede", nama="Gede–Pangrango", prov="Jawa Barat", tinggi=3019, tinggi_ket="Pangrango 3.019 m · Gede 2.958 m",
         magma=1, magma_nama="Gede", jenis="Pasangan gunung api strato", kawasan="TN Gunung Gede Pangrango",
         desk="Dua puncak bertetangga di salah satu taman nasional pertama Indonesia (1980) dan inti Cagar Biosfer Cibodas. "
              "Gede adalah kerucut aktif dengan Kawah Ratu, Wadon, dan Lanang; Pangrango lebih tua dan tidak menunjukkan aktivitas. "
              "Kandang Badak menjadi pelana di antara keduanya, sedangkan Alun-alun Suryakencana adalah padang edelweis jawa "
              "(Anaphalis javanica) yang dilindungi—tidak boleh dipetik."),
    dict(id="halimun", nama="Halimun", prov="Jawa Barat", tinggi=1929, tinggi_ket="Puncak Halimun Utara",
         magma=None, jenis="Pegunungan vulkanik tua", kawasan="TN Gunung Halimun Salak",
         desk="Bukan satu kerucut, melainkan rangkaian pegunungan vulkanik tua. Kawasan ini menyimpan salah satu hutan hujan "
              "pegunungan terluas yang tersisa di Jawa dan menjadi habitat owa jawa serta elang jawa. Jalurnya panjang, lembap, dan sepi."),
    dict(id="patuha", nama="Patuha", prov="Jawa Barat", tinggi=2434, magma=None, jenis="Gunung api strato",
         kawasan="Ciwidey, Kab. Bandung",
         desk="Gunung api di selatan Bandung yang terkenal lewat Kawah Putih, danau kawah asam dengan endapan belerang yang warnanya "
              "berubah antara putih kehijauan dan toska. Di bawahnya terdapat lapangan panas bumi Patuha. Gas belerang di sekitar kawah "
              "membuat pengunjung tidak dianjurkan berlama-lama."),
    dict(id="tangkuban", nama="Tangkuban Parahu", prov="Jawa Barat", tinggi=2084, magma=1, magma_nama="Tangkuban Parahu",
         jenis="Gunung api strato", kawasan="TWA Gunung Tangkuban Parahu",
         desk="Gunung api di utara Bandung yang bentuknya memanjang seperti perahu terbalik—asal nama dan legenda Sangkuriang. "
              "Tangkuban Parahu dan Burangrang adalah sisa Gunung Sunda purba yang runtuh membentuk kaldera. Kawah Ratu, Upas, dan Domas "
              "masih aktif; erupsi freatik terakhir yang cukup besar terjadi pada 2019."),
    dict(id="burangrang", nama="Burangrang", prov="Jawa Barat", tinggi=2050, magma=None, jenis="Gunung api tua (sisa kaldera)",
         kawasan="Kab. Bandung Barat–Purwakarta",
         desk="Puncak bergerigi di barat laut Tangkuban Parahu, bagian dari dinding kaldera Gunung Sunda purba. Tidak lagi menunjukkan "
              "aktivitas vulkanik. Jalurnya relatif pendek tetapi curam, melewati hutan pinus lalu hutan alam."),
    dict(id="bukittunggul", nama="Bukit Tunggul", prov="Jawa Barat", tinggi=2209, tinggi_sumber="umum dipakai",
         magma=None, jenis="Gunung api tua", kawasan="Kab. Bandung–Subang",
         desk="Puncak tertinggi di kawasan Bandung Utara, bagian dari rangkaian gunung api tua di utara Cekungan Bandung. "
              "Lerengnya berupa hutan pinus dan hutan alam, dengan jalur yang umumnya berawal dari Suntenjaya, Lembang."),
    dict(id="manglayang", nama="Manglayang", prov="Jawa Barat", tinggi=1835, magma=None, jenis="Gunung api tua",
         kawasan="Kab. Bandung–Sumedang",
         desk="Gunung api tua di timur laut Bandung, berbatasan dengan Sumedang. Karena dekat dengan kota dan jalurnya pendek, "
              "Manglayang sering dijadikan tempat latihan pendakian—meski beberapa jalurnya cukup terjal."),
    dict(id="malabar", nama="Malabar", prov="Jawa Barat", tinggi=2343, magma=None, jenis="Pegunungan vulkanik tua",
         kawasan="Kab. Bandung",
         desk="Pegunungan vulkanik tua di selatan Bandung dengan beberapa puncak: Puncak Besar, Haruman, dan Puntang. "
              "Di lereng Puntang terdapat reruntuhan stasiun Radio Malabar, pemancar yang pada era Hindia Belanda menghubungkan Jawa "
              "langsung dengan Belanda (diresmikan 1923)."),
    dict(id="wayang", nama="Wayang–Windu", prov="Jawa Barat", tinggi=2182, magma=None, jenis="Kompleks gunung api",
         kawasan="Pangalengan, Kab. Bandung",
         desk="Kompleks gunung api di Pangalengan yang menjadi lokasi pembangkit listrik tenaga panas bumi Wayang Windu. "
              "Di kakinya terdapat Situ Cisanti, yang dikenal sebagai titik nol Sungai Citarum."),
    dict(id="rakutak", nama="Rakutak", prov="Jawa Barat", tinggi=None, magma=None, jenis="Gunung api tua",
         kawasan="Kab. Bandung",
         desk="Gunung di selatan Kabupaten Bandung yang dikenal dengan punggungan sempit menjelang puncak, dijuluki "
              "“Shiratal Mustaqim”. Jalurnya pendek tetapi tajam dan berbahaya saat angin kencang atau hujan."),
    dict(id="kendang", nama="Kendang", prov="Jawa Barat", tinggi=None, magma=None, jenis="Gunung api strato",
         kawasan="Kab. Bandung–Garut",
         desk="Gunung api di perbatasan Kabupaten Bandung dan Garut, bertetangga dengan Papandayan. Di lerengnya terdapat Kawah Manuk "
              "dengan sumber lumpur panas dan solfatara (foto: arsip Tropenmuseum, awal abad ke-20)."),
    dict(id="papandayan", nama="Papandayan", prov="Jawa Barat", tinggi=2665, magma=1, magma_nama="Papandayan",
         jenis="Gunung api strato", kawasan="TWA & CA Gunung Papandayan",
         desk="Gunung api di Garut dengan kawah terbuka ke arah timur laut yang mudah dicapai, sehingga populer bagi pendaki pemula—"
              "dengan pendamping dan cek status. Letusan 1772 meruntuhkan sebagian tubuh gunung dan menelan ribuan korban; erupsi freatik "
              "terakhir yang signifikan terjadi pada 2002. Di atasnya terdapat Hutan Mati, padang edelweis Tegal Alun, dan lebih ke selatan "
              "savana Tegal Panjang."),
    dict(id="guntur", lat=-7.14281, lon=107.84137, nama="Guntur", prov="Jawa Barat", tinggi=2249, tinggi_ket="Puncak Masigit", magma=1, magma_nama="Guntur",
         jenis="Kompleks gunung api strato", kawasan="Kab. Garut",
         desk="Kompleks gunung api di Garut yang pada abad ke-19 termasuk paling aktif di Jawa, dengan letusan terakhir tercatat pada 1847. "
              "Puncak tertingginya adalah Masigit. Lerengnya berupa padang rumput dan batuan lepas: terik di siang hari dan mudah tergelincir."),
    dict(id="cikuray", nama="Cikuray", prov="Jawa Barat", tinggi=2821, tinggi_sumber="umum dipakai", magma=None,
         jenis="Gunung api strato tua", kawasan="Kab. Garut",
         desk="Kerucut tertinggi di Garut, berdiri tunggal di selatan kota sehingga bentuknya mudah dikenali. Tidak tercatat aktif dalam "
              "sejarah. Jalur paling umum berawal dari perkebunan teh Dayeuhmanggung dan menanjak terus hampir tanpa bagian datar."),
    dict(id="galunggung", lat=-7.24692, lon=108.06046, nama="Galunggung", prov="Jawa Barat", tinggi=2168, magma=1, magma_nama="Galunggung",
         jenis="Gunung api strato", kawasan="Kab. Tasikmalaya",
         desk="Letusan 1982–1983 menyemburkan abu hingga jalur penerbangan dan membuat keempat mesin pesawat British Airways 9 mati "
              "sementara. Bukit-bukit kecil yang bertebaran di sekitar Tasikmalaya (“Bukit Sepuluh Ribu”) adalah endapan longsoran raksasa "
              "dari runtuhnya tubuh gunung pada masa prasejarah."),
    dict(id="ciremai", lat=-6.89295, lon=108.40683, nama="Ciremai", prov="Jawa Barat", tinggi=3078, magma=1, magma_nama="Ciremai",
         jenis="Gunung api strato", kawasan="TN Gunung Ciremai",
         desk="Puncak tertinggi di Jawa Barat, berdiri di antara Kuningan dan Majalengka. Gunung api strato ini memiliki kawah ganda "
              "di puncaknya. Jalurnya panjang dengan sumber air terbatas, jadi rencanakan logistik air sejak basecamp."),
    # ---------------------------------------------------------------- JAWA TENGAH & DIY
    dict(id="slamet", nama="Slamet", prov="Jawa Tengah", tinggi=3428, magma=2, magma_nama="Slamet",
         jenis="Gunung api strato", kawasan="Brebes, Tegal, Pemalang, Purbalingga, Banyumas",
         desk="Gunung api tertinggi di Jawa Tengah dan kedua di Pulau Jawa setelah Semeru. Statusnya saat ini Level II (Waspada), "
              "sehingga berlaku radius bahaya di sekitar kawah—baca pengumuman resmi dan pengelola jalur sebelum berangkat."),
    dict(id="prau", nama="Prau", prov="Jawa Tengah", tinggi=2565, magma=None, jenis="Bagian Kompleks Gunung Api Dieng",
         kawasan="Wonosobo–Batang–Kendal",
         desk="Punggungan panjang di utara Dataran Tinggi Dieng. Puncaknya berupa bukit-bukit rumput yang landai dengan panorama "
              "Sindoro, Sumbing, dan Merbabu. Sangat ramai dan dingin; suhu bisa mendekati 0 °C pada puncak kemarau."),
    dict(id="dieng", nama="Dieng", prov="Jawa Tengah", tinggi=None, tinggi_ket="Dataran tinggi ±2.000 m", magma=1, magma_nama="Dieng",
         jenis="Kompleks gunung api (dataran tinggi)", kawasan="Banjarnegara–Wonosobo", lat=-7.2185, lon=109.9045,
         desk="Dataran tinggi vulkanik dengan banyak kawah kecil seperti Sikidang, Sileri, dan Timbang. Bahaya utamanya adalah gas "
              "beracun, bukan letusan besar: pada 1979 gas CO₂ dari kawasan Sinila–Timbang menewaskan 149 orang. Tidak ada data jalur "
              "Astacala untuk titik ini; lihat Prau dan Bisma di sekitarnya."),
    dict(id="bisma", nama="Bisma", prov="Jawa Tengah", tinggi=2365, tinggi_sumber="umum dipakai", magma=None,
         jenis="Bagian Kompleks Gunung Api Dieng", kawasan="Wonosobo",
         desk="Puncak di Kompleks Dieng yang dinamai dari tokoh Mahabharata, seperti banyak tempat lain di Dieng. Jalurnya melewati "
              "ladang sayur penduduk sebelum masuk ke punggungan berumput."),
    dict(id="sindoro", nama="Sindoro", prov="Jawa Tengah", tinggi=3136, magma=1, magma_nama="Sundoro",
         jenis="Gunung api strato", kawasan="Temanggung–Wonosobo",
         desk="Kerucut nyaris sempurna yang berpasangan dengan Sumbing, dipisahkan oleh Pelana Kledung. Sindoro (di MAGMA: “Sundoro”) "
              "adalah gunung api aktif yang dipantau; pada akhir 2011 statusnya sempat naik ke Waspada. Ini bukan gunung untuk "
              "“pemula”: tanjakannya konstan dan puncaknya terbuka."),
    dict(id="kembang", lat=-7.314008, lon=109.979153, nama="Kembang", prov="Jawa Tengah", tinggi=2340, tinggi_sumber="umum dipakai", magma=None,
         jenis="Kerucut parasit Sindoro", kawasan="Wonosobo",
         desk="Kerucut kecil di lereng selatan Sindoro. Hutannya masih relatif rapat dibanding gunung induknya, dan puncaknya menghadap "
              "langsung ke dinding Sindoro."),
    dict(id="sumbing", nama="Sumbing", prov="Jawa Tengah", tinggi=3371, magma=1, magma_nama="Sumbing",
         jenis="Gunung api strato", kawasan="Magelang, Temanggung, Wonosobo",
         desk="Gunung tertinggi ketiga di Jawa. Kawahnya luas dengan dinding curam; letusan terakhir tercatat pada 1730. Ladang tembakau "
              "dan sayur naik hingga lereng tinggi, sehingga awal jalur panas tanpa naungan."),
    dict(id="ungaran", nama="Ungaran", prov="Jawa Tengah", tinggi=2050, magma=None, jenis="Gunung api tua",
         kawasan="Kab. Semarang–Kendal",
         desk="Gunung api tua yang berdiri sendiri di utara deretan gunung Jawa Tengah. Di lereng selatannya terdapat kompleks "
              "Candi Gedong Songo (abad ke-8–9) dan perkebunan teh Medini."),
    dict(id="andong", nama="Andong", prov="Jawa Tengah", tinggi=1726, tinggi_sumber="umum dipakai", magma=None,
         jenis="Gunung api kecil", kawasan="Kab. Magelang",
         desk="Bukit vulkanik kecil yang bertetangga dengan Telomoyo. Puncaknya berupa punggungan sempit dengan pemandangan Merbabu, "
              "Merapi, Sumbing, dan Sindoro, sehingga populer untuk pendakian singkat."),
    dict(id="telomoyo", nama="Telomoyo", prov="Jawa Tengah", tinggi=1894, magma=None, jenis="Gunung api strato",
         kawasan="Kab. Semarang–Magelang",
         desk="Puncaknya bisa dicapai lewat jalan beraspal menuju menara pemancar, dan lerengnya dipakai sebagai lokasi paralayang. "
              "Jalur kakinya tetap menarik untuk melihat Rawa Pening dari atas."),
    dict(id="merbabu", nama="Merbabu", prov="Jawa Tengah", tinggi=3142, magma=None, jenis="Gunung api strato",
         kawasan="TN Gunung Merbabu",
         desk="Bersanding dengan Merapi dan dipisahkan oleh Pelana Selo. Letusan terakhirnya tercatat pada 1797 dan kini tidak dipantau "
              "rutin—bukan berarti “mati”. Punggungannya berupa sabana luas: indah, tetapi tanpa perlindungan saat badai petir."),
    dict(id="merapi", lat=-7.54022, lon=110.44646, nama="Merapi", prov="DIY–Jawa Tengah", tinggi=2910, tinggi_ket="Berubah mengikuti pertumbuhan kubah lava",
         magma=3, magma_nama="Merapi", jenis="Gunung api strato", kawasan="TN Gunung Merapi",
         desk="Salah satu gunung api paling aktif di Indonesia. Erupsi 2010 menewaskan lebih dari 300 orang. Sejak November 2020 "
              "statusnya Level III (Siaga) dan pendakian ke puncak ditutup. Jalur di peta ini adalah arsip, bukan ajakan mendaki.",
         peringatan="Pendakian ditutup selama status Siaga."),
    # ---------------------------------------------------------------- JAWA TIMUR
    dict(id="lawu", lat=-7.62732, lon=111.19435, nama="Lawu", prov="Jawa Tengah–Jawa Timur", tinggi=3265, tinggi_ket="Puncak Hargo Dumilah", magma=None,
         jenis="Gunung api strato", kawasan="Karanganyar–Magetan",
         desk="Letusan terakhirnya tercatat pada 1885 dan Lawu tidak termasuk yang dipantau rutin—tetapi itu tidak sama dengan "
              "“tidak aktif”. Lerengnya kaya situs budaya, termasuk Candi Sukuh dan Candi Cetho di sisi barat."),
    dict(id="wilis", lat=-7.81383, lon=111.75987, nama="Wilis", prov="Jawa Timur", tinggi=2563, tinggi_ket="Puncak Liman", magma=None,
         jenis="Kompleks gunung api", kawasan="Madiun, Ponorogo, Nganjuk, Kediri, Tulungagung, Trenggalek",
         desk="Massif vulkanik besar di Jawa Timur bagian barat yang membentang di enam kabupaten. Puncak tertingginya Liman. "
              "Jalurnya panjang dan sepi, melewati hutan yang masih rapat—bawa navigasi cadangan."),
    dict(id="kelud", nama="Kelud", prov="Jawa Timur", tinggi=1731, magma=1, magma_nama="Kelud",
         jenis="Gunung api strato", kawasan="Kediri, Blitar, Malang",
         desk="Kecil tetapi mematikan. Lahar letusan 1919 menewaskan lebih dari 5.000 orang, sehingga dibangun terowongan untuk "
              "mengurangi air danau kawahnya. Letusan eksplosif Februari 2014 menyebarkan abu hingga Yogyakarta."),
    dict(id="kawibutak", nama="Kawi–Butak", prov="Jawa Timur", tinggi=2868, tinggi_ket="Puncak Butak", tinggi_sumber="umum dipakai",
         magma=None, jenis="Kompleks gunung api", kawasan="Kab. Malang–Blitar",
         desk="Kompleks gunung api di barat Malang yang terdiri dari Gunung Kawi dan Gunung Butak. Di dekat puncak Butak terdapat "
              "sabana luas; Gunung Kawi sendiri lebih dikenal sebagai tempat ziarah."),
    dict(id="anjasmoro", nama="Anjasmoro", prov="Jawa Timur", tinggi=2277, tinggi_sumber="umum dipakai", magma=None,
         jenis="Pegunungan vulkanik tua", kawasan="Tahura R. Soerjo",
         desk="Pegunungan di perbatasan Batu, Malang, Jombang, dan Mojokerto yang bersambung dengan Arjuno–Welirang di timurnya. "
              "Sumber air panas Cangar berada di kakinya."),
    dict(id="arjuno", nama="Arjuno–Welirang", prov="Jawa Timur", tinggi=3339, tinggi_ket="Arjuno 3.339 m · Welirang 3.156 m",
         magma=1, magma_nama="Arjuno Welirang", jenis="Kompleks gunung api strato", kawasan="Tahura R. Soerjo",
         desk="Kompleks gunung api kembar: Arjuno di selatan dan Welirang di utara, dihubungkan punggungan tinggi. Welirang aktif dengan "
              "solfatara dan belerangnya ditambang secara tradisional. Keduanya dipantau sebagai satu gunung api."),
    dict(id="penanggungan", lat=-7.61545, lon=112.62, nama="Penanggungan", prov="Jawa Timur", tinggi=1653, magma=None, jenis="Gunung api strato kecil",
         kawasan="Mojokerto–Pasuruan",
         desk="Kerucut kecil yang dikelilingi empat bukit, sehingga oleh masyarakat Jawa kuno dianggap replika Mahameru. Lerengnya "
              "menyimpan lebih dari seratus situs purbakala Hindu–Buddha—jangan memanjat atau memindahkan batu candi."),
    dict(id="semeru", lat=-8.10764, lon=112.92181, nama="Semeru", prov="Jawa Timur", tinggi=3676, tinggi_ket="Puncak Mahameru", magma=3, magma_nama="Semeru",
         jenis="Gunung api strato", kawasan="TN Bromo Tengger Semeru",
         desk="Gunung tertinggi di Pulau Jawa, dengan kawah Jonggring Saloko yang meletus hampir terus-menerus. Awan panas guguran "
              "4 Desember 2021 menewaskan puluhan warga di Lumajang. Padang ungu di Oro-oro Ombo adalah verbena (Verbena brasiliensis), "
              "tanaman invasif—bukan lavender.",
         peringatan="Status Siaga: pendakian dibatasi atau ditutup. Cek pengumuman Balai Besar TNBTS."),
    dict(id="bromo", nama="Bromo", prov="Jawa Timur", tinggi=2329, magma=2, magma_nama="Bromo",
         jenis="Kerucut aktif dalam Kaldera Tengger", kawasan="TN Bromo Tengger Semeru",
         desk="Kerucut aktif di dalam Kaldera Tengger yang dikelilingi lautan pasir. Status saat ini Level II (Waspada), sehingga "
              "pengunjung dilarang mendekati bibir kawah dalam radius tertentu. Belum ada data jalur Astacala untuk Bromo."),
    dict(id="lamongan", nama="Lamongan", prov="Jawa Timur", tinggi=1651, magma=1, magma_nama="Lamongan",
         jenis="Gunung api strato kecil", kawasan="Lumajang–Probolinggo",
         desk="Dikelilingi puluhan maar dan danau kawah (ranu), seperti Ranu Klakah dan Ranu Pakis. Letusan terakhirnya tercatat pada "
              "akhir abad ke-19. Belum ada data jalur Astacala untuk Lamongan."),
    dict(id="argopuro", nama="Argopuro", prov="Jawa Timur", tinggi=3088, tinggi_sumber="umum dipakai", magma=None,
         jenis="Kompleks gunung api (Iyang–Argopuro)", kawasan="SM Dataran Tinggi Yang",
         desk="Jalur pendakian terpanjang di Pulau Jawa. Rutenya melewati Danau Taman Hidup, sabana Cikasur yang pernah menjadi landasan "
              "pesawat era kolonial, dan Puncak Rengganis dengan reruntuhan bangunan kuno."),
    dict(id="raung", nama="Raung", prov="Jawa Timur", tinggi=3332, tinggi_sumber="Smithsonian GVP", magma=2, magma_nama="Raung",
         jenis="Gunung api strato berkaldera", kawasan="Banyuwangi, Bondowoso, Jember",
         desk="Kaldera puncaknya selebar ±2 km dan sedalam ratusan meter; termasuk gunung api paling aktif di Jawa. Erupsi 2015 sempat "
              "mengganggu penerbangan ke Bali dan Lombok. Jalur menuju Puncak Sejati melewati punggungan sempit yang membutuhkan teknik "
              "dan peralatan pemanjatan.",
         peringatan="Status Waspada; jalur puncak butuh keterampilan teknis."),
    dict(id="ijen", nama="Ijen", prov="Jawa Timur", tinggi=2769, tinggi_ket="Puncak Merapi (Ungup-ungup); bibir Kawah Ijen ±2.386 m",
         magma=1, magma_nama="Ijen", jenis="Kompleks gunung api", kawasan="Banyuwangi–Bondowoso",
         desk="Kawah Ijen menampung danau kawah asam terbesar di dunia, dan pada malam hari gas belerang yang terbakar menghasilkan "
              "“api biru”. Puncak tertinggi kompleks ini adalah Gunung Merapi (Ungup-ungup), bukan bibir Kawah Ijen. Penambang belerang "
              "tradisional masih bekerja di dasar kawah; gunakan masker gas."),
    dict(id="muria", lat=-6.61654, lon=110.89017, nama="Muria", prov="Jawa Tengah", tinggi=1625, magma=None, jenis="Gunung api tua",
         kawasan="Kudus, Jepara, Pati",
         desk="Gunung api tua di pesisir utara Jawa Tengah. Dahulu terpisah dari daratan Jawa oleh Selat Muria yang kemudian tertutup "
              "sedimen. Di lerengnya, di Colo, terdapat makam Sunan Muria. Belum ada data jalur Astacala untuk Muria."),
    dict(id='kencana', nama='Kencana', prov='Jawa Barat', lat=-6.65917, lon=106.97944, tinggi=1800, tinggi_sumber='umum dipakai', magma=None,
         jenis='Puncak perbukitan', kawasan='Puncak, Kab. Bogor',
         desk='Puncak rendah di kawasan Puncak Bogor yang jalurnya melewati perkebunan teh. Populer untuk pendakian singkat pemula dengan pemandangan ke arah Gede–Pangrango.'),
    dict(id='parang', nama='Parang', prov='Jawa Barat', lat=-6.59483, lon=107.34564, tinggi=963, tinggi_sumber='Wikidata', magma=None,
         jenis='Menara batu andesit', kawasan='Tegalwaru, Purwakarta',
         desk='Tebing batu menjulang di dekat Waduk Jatiluhur. Dikenal lewat via ferrata, yaitu memanjat tebing dengan tangga besi dan tali pengaman bersama operator.'),
    dict(id='mongkrang', nama='Mongkrang', prov='Jawa Tengah', lat=-7.68917, lon=111.18604, tinggi=2194, tinggi_sumber='OpenStreetMap', magma=None,
         jenis='Bukit di lereng Lawu', kawasan='Tawangmangu, Karanganyar',
         desk='Puncak di sisi selatan Gunung Lawu dengan punggungan terbuka dan sabana. Banyak dipilih pendaki muda untuk tektok dan camping.'),
    dict(id='nglanggeran', nama='Api Purba Nglanggeran', prov='DI Yogyakarta', lat=-7.84027, lon=110.5436, tinggi=700, tinggi_sumber='umum dipakai', magma=None,
         jenis='Gunung api purba', kawasan='Patuk, Gunungkidul (Geopark Gunung Sewu)',
         desk='Sisa gunung api purba berupa bongkahan breksi raksasa yang dikelola desa wisata. Jalurnya pendek dengan celah batu, cocok untuk menikmati matahari terbit dan terbenam.'),
    dict(id='lorokan', nama='Lorokan', prov='Jawa Timur', lat=-7.68826, lon=112.52308, tinggi=1100, tinggi_sumber='umum dipakai', magma=None,
         jenis='Puncak perbukitan', kawasan='Pacet, Mojokerto',
         desk='Puncak rendah di Pacet yang bisa dicapai dalam waktu singkat, ramai dibicarakan sebagai pilihan pendakian pertama.'),
    dict(id='pundak', nama='Pundak', prov='Jawa Timur', lat=-7.69463, lon=112.57043, tinggi=1585, tinggi_sumber='umum dipakai', magma=None,
         jenis='Puncak di lereng Welirang', kawasan='Pacet, Mojokerto',
         desk='Puncak di lereng utara kompleks Welirang dengan area puncak yang lapang, sering dipakai camping dan menunggu matahari terbit.'),
    dict(id='piramid', nama='Piramid', prov='Jawa Timur', lat=-7.94148, lon=113.73165, tinggi=1521, tinggi_sumber='umum dipakai', magma=None,
         jenis='Puncak Pegunungan Argopuro–Hyang', kawasan='Curahdami, Bondowoso',
         desk='Puncak runcing berjuluk Punggung Naga karena punggungan menuju puncaknya sangat sempit dengan jurang di kedua sisi.', peringatan='Pendakian dilarang Perhutani KPH Bondowoso sejak 2024 karena sangat berbahaya dan sudah memakan korban jiwa. Jangan mendaki.'),
    dict(id='karang', nama='Karang', prov='Banten', lat=-6.268608, lon=106.049111, tinggi=1778, tinggi_sumber='umum dipakai', magma=None,
         jenis='Gunung api tua', kawasan='Pandeglang',
         desk='Gunung tertinggi di Banten yang menjulang di atas kota Pandeglang, bertetangga dengan Pulosari dan Aseupan.'),
    dict(id='aseupan', nama='Aseupan', prov='Banten', lat=-6.29611, lon=105.92917, tinggi=1174, tinggi_sumber='umum dipakai', magma=None,
         jenis='Gunung api tua', kawasan='Pandeglang',
         desk='Puncak berbentuk kerucut di barat Gunung Karang.'),
    dict(id='parakasak', nama='Parakasak', prov='Banten', lat=-6.24904, lon=105.98244, tinggi=1001, tinggi_sumber='umum dipakai', magma=None,
         jenis='Puncak vulkanik tua', kawasan='Pandeglang (disebut juga Prakasak)',
         desk='Puncak di sekitar kelompok Gunung Karang, Pandeglang.'),
    dict(id='sawal', nama='Sawal', prov='Jawa Barat', lat=-7.189143, lon=108.271688, tinggi=1764, tinggi_sumber='umum dipakai', magma=None,
         jenis='Gunung api tua', kawasan='Suaka Margasatwa Gunung Sawal, Ciamis',
         desk='Gunung tua di Ciamis yang hutannya dilindungi sebagai suaka margasatwa. Masuk kawasan konservasi membutuhkan izin.'),
    dict(id='sagara', nama='Sagara', prov='Jawa Barat', lat=-7.221652, lon=108.058, tinggi=2132, tinggi_sumber='umum dipakai', magma=None,
         jenis='Puncak vulkanik', kawasan='Kab. Garut',
         desk='Puncak berhutan di timur Garut, di kawasan sekitar Talagabodas dan Galunggung.'),
    dict(id='karacak', nama='Karacak', prov='Jawa Barat', lat=-7.26907, lon=107.97365, tinggi=1838, tinggi_sumber='umum dipakai', magma=None,
         jenis='Puncak vulkanik tua', kawasan='Kab. Garut',
         desk='Puncak di selatan kota Garut yang jalurnya melewati kebun warga dan hutan.'),
    dict(id='kerenceng', nama='Kerenceng', prov='Jawa Barat', lat=-6.93406, lon=107.881901, tinggi=1742, tinggi_sumber='umum dipakai', magma=None,
         jenis='Puncak vulkanik tua', kawasan='Kawasan Kareumbi, Sumedang–Bandung',
         desk='Puncak di kawasan hutan Kareumbi, di perbatasan Kabupaten Bandung dan Sumedang.'),
    dict(id='pulosari', nama='Pulosari', prov='Banten', lat=-6.3417, lon=105.9783, tinggi=1346, tinggi_sumber='OpenStreetMap', magma=None,
         jenis='Gunung api', kawasan='Pandeglang',
         desk='Gunung api di selatan kelompok Gunung Karang dengan kawah berbau belerang di lerengnya.'),
    dict(id='sanggabuana', nama='Sanggabuana', prov='Jawa Barat', lat=-6.5908, lon=107.2208, tinggi=1279, tinggi_sumber='OpenStreetMap', magma=None,
         jenis='Pegunungan berhutan', kawasan='Karawang',
         desk='Rangkaian perbukitan berhutan yang menjadi puncak tertinggi di wilayah Karawang.'),
    dict(id='tampomas', nama='Tampomas', prov='Jawa Barat', lat=-6.7637, lon=107.9606, tinggi=1684, tinggi_sumber='OpenStreetMap', magma=None,
         jenis='Gunung api tua', kawasan='TWA Gunung Tampomas, Sumedang',
         desk='Gunung tua yang menjadi penanda Kabupaten Sumedang, sebagian hutannya berstatus taman wisata alam.'),
    dict(id='ringgit', nama='Ringgit', prov='Jawa Timur', lat=-7.7241, lon=113.8466, tinggi=1249, tinggi_sumber='OpenStreetMap', magma=None,
         jenis='Gunung api purba', kawasan='Situbondo',
         desk='Sisa gunung api purba di pesisir Situbondo dengan puncak-puncak bergerigi.'),
    dict(id='baluran', nama='Baluran', prov='Jawa Timur', lat=-7.8457, lon=114.3629, tinggi=1247, tinggi_sumber='OpenStreetMap', magma=None,
         jenis='Gunung api tidak aktif', kawasan='TN Baluran, Situbondo',
         desk='Gunung api tidak aktif di tengah Taman Nasional Baluran, dikelilingi savana dan hutan musim. Kunjungan mengikuti aturan taman nasional.'),
]
