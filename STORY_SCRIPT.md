# Naskah Cerita dan Dialog Trantibum Chaos Duta 110

Dokumen ini adalah panduan cerita penuh untuk 7 hari permainan di SMAN 110 Jakarta dan sekitarnya. Semua dialog ditulis dengan bahasa tongkrongan sehari-hari biar natural dan nggak kaku. Ekspresi karakter di dalam kurung sudah disesuaikan dengan enum PRD yaitu netral, senang, kesal, dan kaget.

## Profil Singkat Karakter

1. **Pemain (Duta Prabu)**
   Anak kelas 11 SMAN 110 yang baru aja dilantik jadi anggota Prabu. Niatnya cuma pengen nambah poin keaktifan dan bikin sekolah adem, eh malah kebagian jaga lingkungan paling absurd se-Koja.
2. **Pak Komandan (Satpol PP)**
   Komandan lapangan yang tegas tapi gampang darah tinggi kalau dipanggil buat urusan receh. Sayang banget sama anak-anak Prabu, cuma caranya aja yang agak ngegas.
3. **Bang Udin (Abang Cilok)**
   Pedagang cilok legendaris depan gerbang Jl. Bendungan Melayu. Orangnya santai, jago ngeles, dan lemah sama pantun.
4. **Raka (Anak Tongkrongan)**
   Pentolan nongkrong di belakang kantin. Kelihatannya bandel, padahal aslinya gampang baper dan cuma butuh diajak ngobrol enak.
5. **Bu Kantin**
   Sumber informasi tercepat di Sepoeltura. Lebih cepat dari grup WA warga kalau soal gosip sekolah.
6. **Mas Parkir**
   Warga lokal yang biasa bantu atur motor di jalur pasar dekat sekolah. Kadang ikut-ikutan bikin aturan sendiri.

---

## Prolog Hari 1 (Pagi di Gerbang SMAN 110)

**Pak Komandan** (netral)
"Selamat ya dek, kamu resmi jadi anggota Prabu SMAN 110. Inget pesen saya, tugas kamu bukan jadi satpam galak atau tukang adu domba."

**Pak Komandan** (senang)
"Ajak temen sama warga sekitar ngobrol baik-baik. Kalau ada masalah berat banget kayak potensi tawuran, baru panggil saya. Jangan dikit-dikit pencet tombol darurat, paham ya."

---

## Hari 1. Gerobak Cilok Anti Gravitasi
Lokasi di `map_gerbang` (Jl. Bendungan Melayu). NPC Bang Udin. Tingkat kasus RINGAN.

**Node start**
**Bang Udin** (netral)
"Eh dek Prabu, pagi-pagi udah rapi amat. Tenang aja, gerobak abang cuma makan separuh gerbang SMAN 110 doang kok. Anak-anak masih bisa miring-miring dikit lewat samping."

* Pilihan 1. Ajak adu pantun biar geser ke pinggir (Persuasif, masuk Mini-game Adu Pantun)
* Pilihan 2. Ancam bakal didata dan diusir sekarang juga (Tegas, ke `respon_kesal`)
* Pilihan 3. Panggil Backup Satpol PP (Eskalasi, ke `respon_komandan_ngomel`)

**Node respon_luluh** (Menang Mini-game)
Efek energi -15, ketertiban +15, respek_warga +15. Flag `gerobak_tertib` aktif. Misi selesai.
**Bang Udin** (senang)
"Buset, pantun lu cakep bener dek, kalah telak abang. Yaudah abang geser ke pinggir jalan Bendungan Melayu deh biar nggak bikin macet. Ntar istirahat beli cilok lima rebu ya."

**Node respon_gagal** (Kalah Mini-game)
Efek energi -10.
**Bang Udin** (kaget)
"Apaan tuh pantun nggak nyambung sama sekali. Coba lu mikir dulu deh dek, balik lagi nanti kalau udah nemu rima yang bener."

**Node respon_kesal** (Jalur Tegas)
Efek energi -10, ketertiban +12, respek_warga -15. Flag `gerobak_tertib` aktif. Misi selesai.
**Bang Udin** (kesal)
"Waduh galak amat kayak penagih utang. Iya dah abang geser sekarang, tapi besok-besok jangan harap dapet bonus saos kacang ya."

**Node respon_komandan_ngomel** (Jalur Backup)
Efek energi -10, ketertiban +10, respek_warga -10, emosi_komandan +30. Flag `gerobak_tertib` aktif. Misi selesai.
**Pak Komandan** (kesal)
"ASTAGA. Saya ngebut dari kantor kecamatan kirain ada tawuran, taunya cuma gerobak cilok depan gerbang. Darah tinggi saya naik ini dek. Bang Udin, tolong geser ke pinggir ya."

---

## Hari 2. Perang Coretan Galau
Lokasi di `map_halaman` (Area Hutan Jati SMAN 110). NPC Raka. Tingkat kasus RINGAN.

**Node start**
**Raka** (netral)
"Woy anak Prabu, jangan ganggu dulu lah. Gue lagi mengekspresikan luka hati nih di tembok Hutan Jati. Liat deh tulisan gue, Aku tanpamu bagaikan cilok tanpa bumbu."

* Pilihan 1. Ajak bersihin bareng terus ganti jadi mural keren (Persuasif, masuk Mini-game Bersih-Bersih)
* Pilihan 2. Foto mukanya terus ancam lapor guru BK (Tegas, ke `respon_kesal`)
* Pilihan 3. Panggil Backup Satpol PP (Eskalasi, ke `respon_komandan_ngomel`)

**Node respon_luluh** (Menang Mini-game)
Efek energi -15, ketertiban +15, respek_warga +15. Flag `tembok_bersih` aktif. Misi selesai.
**Raka** (senang)
"Anjay, keren juga jadinya tembok Hutan Jati kita. Ternyata gambar bareng gini lebih asik daripada nyoret galau. Makasih ya bro nggak langsung cepuin gue."

**Node respon_gagal** (Kalah Mini-game)
Efek energi -10.
**Raka** (kaget)
"Yah catnya malah belepotan kemana-mana bro. Istirahat dulu gih, ntar kita rapihin lagi."

**Node respon_kesal** (Jalur Tegas)
Efek energi -10, ketertiban +12, respek_warga -15. Flag `tembok_bersih` aktif. Misi selesai.
**Raka** (kesal)
"Dih cepu banget lu mentang-mentang pakai pin Prabu. Yaudah nih gue hapus sendiri, puas lu."

**Node respon_komandan_ngomel** (Jalur Backup)
Efek energi -10, ketertiban +10, respek_warga -10, emosi_komandan +30. Flag `tembok_bersih` aktif. Misi selesai.
**Pak Komandan** (kesal)
"Ya ampun dek, cuma coretan anak patah hati di tembok sekolah kamu panggil satu regu patroli. Kamu mau bikin saya pingsan di Hutan Jati ya."

---

## Hari 3. Detektif Hoaks Grup WA Sepoeltura
Lokasi di `map_gang` (Gang Kantin). NPC Bu Kantin. Tingkat kasus SEDANG.

**Node start**
**Bu Kantin** (kaget)
"Dek tolongin ibu dong. Anak-anak di kantin pada heboh gara-gara pesan berantai di grup WA. Katanya sore ini sekolah sebelah mau dateng ke jalur pasar. Padahal ibu cek ke tukang sayur, nggak ada apa-apa tuh."

* Pilihan 1. Bantu tenangin anak-anak dan jelasin fakta aslinya (Persuasif, masuk Mini-game Adu Pantun / Mediasi)
* Pilihan 2. Suruh semua siswa bubar paksa dan sita HP yang nyebar (Tegas, ke `respon_kesal`)
* Pilihan 3. Panggil Backup Satpol PP buat cek jalur pasar (Eskalasi, ke `respon_komandan_siaga`)

**Node respon_luluh** (Menang Mini-game)
Efek energi -15, ketertiban +15, respek_warga +15. Flag `hoaks_terbongkar` aktif. Misi selesai.
**Bu Kantin** (senang)
"Alhamdulillah pada tenang semua setelah kamu jelasin pelan-pelan. Emang jempol tuh kadang lebih cepet daripada otak ya dek."

**Node respon_gagal** (Kalah Mini-game)
Efek energi -10.
**Bu Kantin** (netral)
"Aduh anak-anak masih pada panik nih dek. Coba tarik napas dulu terus ajak ngobrol lagi ya."

**Node respon_kesal** (Jalur Tegas)
Efek energi -10, ketertiban +12, respek_warga -15. Flag `hoaks_terbongkar` aktif. Misi selesai.
**Bu Kantin** (kesal)
"Waduh dek, mereka emang bubar sih, tapi pada ngedumel katanya kamu sok galak main sita HP segala."

**Node respon_komandan_siaga** (Jalur Backup)
Efek energi -10, ketertiban +12, respek_warga -5, emosi_komandan +15. Flag `hoaks_terbongkar` aktif. Misi selesai.
**Pak Komandan** (netral)
"Oke saya udah keliling jalur pasar, aman terkendali. Ini cuma hoaks doang dek. Lain kali cek fakta dulu bareng warga sebelum pencet tombol darurat ya."

---

## Hari 4. Geng Bolos Belakang Kantin
Lokasi di `map_gang` (Gang Kantin). NPC Raka. Tingkat kasus RINGAN.

**Node start**
**Raka** (netral)
"Ssst diem lu. Gue cuma ngadem bentar di belakang kantin, pelajaran matematika hari ini bikin kepala gue ngebul. Jangan bilang siapa-siapa ya."

* Pilihan 1. Ajak ngobrol santai terus bujuk balik ke kelas (Persuasif, masuk Mini-game Adu Pantun / Mediasi)
* Pilihan 2. Teriak manggil guru piket sekarang juga (Tegas, ke `respon_kesal`)
* Pilihan 3. Panggil Backup Satpol PP (Eskalasi, ke `respon_komandan_ngomel`)

**Node respon_luluh** (Menang Mini-game)
Efek energi -15, ketertiban +15, respek_warga +15. Flag `geng_bolos_insaf` aktif. Misi selesai.
**Raka** (senang)
"Bener juga kata lu, kalau gue ketahuan bolos terus ntar orang tua gue yang repot dipanggil ke sekolah. Yaudah gue balik ke kelas deh, makasih bro."

**Node respon_gagal** (Kalah Mini-game)
Efek energi -10.
**Raka** (netral)
"Ah lu ceramah mulu kayak dosen. Gue masih males gerak nih, coba bujuk lagi ntar."

**Node respon_kesal** (Jalur Tegas)
Efek energi -10, ketertiban +12, respek_warga -15. Flag `geng_bolos_insaf` aktif. Misi selesai.
**Raka** (kesal)
"Parah lu, temen sendiri dicepuin. Liat aja nanti nggak ada yang mau nongkrong sama lu lagi."

**Node respon_komandan_ngomel** (Jalur Backup)
Efek energi -10, ketertiban +10, respek_warga -10, emosi_komandan +30. Flag `geng_bolos_insaf` aktif. Misi selesai.
**Pak Komandan** (kesal)
"DEK. Anak bolos di dalam lingkungan sekolah itu urusan guru piket sama kamu, bukan urusan patroli jalan raya. Saya udah mau minum obat darah tinggi nih."

---

## Hari 5. Spanduk Liar Menutup Rambu
Lokasi di `map_gerbang` (Jl. Bendungan Melayu). NPC Mas Parkir. Tingkat kasus SEDANG.

**Node start**
**Mas Parkir** (netral)
"Eh dek Prabu, liat tuh spanduk promo pinjol ilegal nempel persis nutupin rambu jalan depan sekolah. Tadi motor hampir senggolan gara-gara nggak keliatan."

* Pilihan 1. Ajak Mas Parkir kerja bakti copot bareng (Persuasif, masuk Mini-game Bersih-Bersih)
* Pilihan 2. Marahin Mas Parkir karena dibiarin aja dari pagi (Tegas, ke `respon_kesal`)
* Pilihan 3. Panggil Backup Satpol PP buat penertiban (Eskalasi, ke `respon_komandan_ok`)

**Node respon_luluh** (Menang Mini-game)
Efek energi -15, ketertiban +15, respek_warga +15. Flag `spanduk_rapi` aktif. Misi selesai.
**Mas Parkir** (senang)
"Mantap dek, akhirnya rambu jalannya keliatan lagi. Kalau kompak sama warga gini kan Jl. Bendungan Melayu jadi aman."

**Node respon_gagal** (Kalah Mini-game)
Efek energi -10.
**Mas Parkir** (kaget)
"Waduh talinya keras banget dek, belum lepas nih. Coba lagi pelan-pelan ya."

**Node respon_kesal** (Jalur Tegas)
Efek energi -10, ketertiban +12, respek_warga -15. Flag `spanduk_rapi` aktif. Misi selesai.
**Mas Parkir** (kesal)
"Lah kok abang yang kena omel sih, kan bukan abang yang masang. Yaudah nih abang copotin sendiri, galak bener jadi anak sekolah."

**Node respon_komandan_ok** (Jalur Backup)
Efek energi -10, ketertiban +15, respek_warga +5, emosi_komandan +10. Flag `spanduk_rapi` aktif. Misi selesai.
**Pak Komandan** (netral)
"Bagus dek, spanduk liar yang nutupin rambu emang masuk pelanggaran ketertiban umum. Tim saya langsung angkut ya."

---

## Hari 6. Klimaks Fase 1 Redam Provokasi Jalur Pasar
Lokasi di `map_halaman` (Halaman SMAN 110). NPC Raka. Tingkat kasus SEDANG.

**Node start**
**Raka** (kaget)
"Bro gawat. Kali ini bukan hoaks, ada akun anonim di sosmed nantangin anak-anak buat kumpul besok pulang sekolah di depan gerbang. Anak tongkrongan udah mulai kepancing emosinya nih."

* Pilihan 1. Bujuk Raka bantu redam emosi temen-temennya (Persuasif, masuk Mini-game Adu Pantun / Mediasi)
* Pilihan 2. Ancam bakal laporin semua nama anak tongkrongan (Tegas, ke `respon_kesal`)
* Pilihan 3. Panggil Backup Satpol PP buat sosialisasi pencegahan (Eskalasi, ke `respon_komandan_siap`)

**Node respon_luluh** (Menang Mini-game)
Efek energi -15, ketertiban +15, respek_warga +15. Flag `provokasi_redam` aktif. Misi selesai.
**Raka** (senang)
"Siap bro, gue percaya sama lu. Gue bakal bilangin anak-anak jangan ada yang terpancing besok. Kita jaga nama baik Sepoeltura."

**Node respon_gagal** (Kalah Mini-game)
Efek energi -10.
**Raka** (kesal)
"Susah bro, mereka lagi panas banget. Coba lu yakinin gue lagi deh."

**Node respon_kesal** (Jalur Tegas)
Efek energi -10, ketertiban +10, respek_warga -15. Flag `provokasi_redam` aktif. Misi selesai.
**Raka** (kesal)
"Terserah lu deh, gue males ikut campur kalau cara lu ngancem gitu."

**Node respon_komandan_siap** (Jalur Backup)
Efek energi -10, ketertiban +15, respek_warga +5, emosi_komandan +5. Flag `provokasi_redam` aktif. Misi selesai.
**Pak Komandan** (netral)
"Nah ini baru laporan deteksi dini yang bener. Besok saya siapkan personel jaga di sekitar Jl. Bendungan Melayu ya dek."

---

## Hari 7. Klimaks Fase 2 Konfrontasi di Gerbang SMAN 110
Lokasi di `map_gerbang` (Gerbang SMAN 110). NPC Mas Parkir. Tingkat kasus BERAT.

**Node start**
**Mas Parkir** (kaget)
"Dek cepat ke sini. Udah ada rombongan luar nongkrong di ujung jalan Bendungan Melayu teriak-teriak mancing keributan. Kalau nggak cepet ditangani bisa pecah tawuran ini."

* Pilihan 1. Panggil Backup Satpol PP sekarang juga (Eskalasi Tepat, ke `respon_komandan_epik`)
* Pilihan 2. Coba maju sendiri mediasi tanpa backup (Persuasif Nekat, masuk Mini-game Adu Pantun / Mediasi)
* Pilihan 3. Teriak ngusir dari jauh sendirian (Tegas Nekat, ke `respon_nekat`)

**Node respon_komandan_epik** (Jalur Backup Tepat)
Efek energi -15, ketertiban +25, respek_warga +15, emosi_komandan -20. Flag `konflik_damai` aktif. Misi selesai dan langsung memicu Ending.
**Pak Komandan** (senang)
"Kerja bagus dek Prabu. Kamu tau kapan harus mediasi dan kapan harus koordinasi sama aparat. Rombongan luar udah kita bubarkan secara humanis tanpa ada yang luka. SMAN 110 aman."

**Node respon_luluh** (Menang Mini-game Nekat)
Efek energi -20, ketertiban +20, respek_warga +20. Flag `konflik_damai` aktif. Misi selesai dan langsung memicu Ending.
**Mas Parkir** (senang)
"Gila nyali lu gede banget dek. Untung warga sekitar ikut bantu misahin jadi mereka langsung bubar. Tapi lain kali kalau kasus berat gini langsung panggil Satpol PP aja ya."

**Node respon_gagal** (Kalah Mini-game)
Efek energi -15, ketertiban -10.
**Mas Parkir** (kaget)
"Aduh mereka nggak mau dengerin dek, malah makin rame. Cepet panggil Satpol PP sekarang sebelum makin parah."

**Node respon_nekat** (Jalur Tegas Nekat)
Efek energi -15, ketertiban -15, respek_warga -10. Flag `konflik_damai` aktif. Misi selesai dan langsung memicu Ending.
**Mas Parkir** (kesal)
"Waduh dek malah jadi saling lempar ejekan untung warga cepet turun tangan. Jalanan sempat macet total nih."

---

## Dialog Tambahan dan Easter Egg

### Salah Sambung Telepon Pak Komandan (Dari Ponsel Prabu)
Efek emosi_komandan +15.
**Pak Komandan** (kesal)
"Halo. Siapa ini. Nggak ada kejadian apa-apa kok main pencet telepon darurat. Kamu lagi ngetes pulsa apa gimana sih dek."

### Dialog Idle NPC (Saat Tidak Ada Misi Aktif)
* **Bang Udin** (senang)
  "Cilok anget nih dek, cocok buat ngisi energi habis patroli keliling Sepoeltura."
* **Raka** (netral)
  "Santai bro, hari ini gue jadi warga teladan dulu. Nggak bikin ulah kok."
* **Bu Kantin** (senang)
  "Kalau capek patroli, inget pulang lewat Pos Jaga ya dek. Jangan sampai pingsan di lapangan."
* **Mas Parkir** (netral)
  "Jalur Bendungan Melayu aman lancar jaya dek. Tetap semangat ya duta ketertiban."

---

## 3 Ending Utama (Evaluasi Akhir Hari ke-7)

### Ending A. Duta Legendaris Sepoeltura
Syarat ketertiban minimal 75 dan respek_warga minimal 70.
**Teks Layar Ending**
"Luar biasa. Dalam 7 hari, kamu berhasil bikin lingkungan SMAN 110 dan Jl. Bendungan Melayu jadi super tertib tanpa bikin warga maupun temen sekolah jengkel. Bang Udin jualan makin laris di tempat aman, tembok Hutan Jati penuh mural keren, dan Pak Komandan akhirnya bisa tidur nyenyak tanpa minum obat darah tinggi. Kamu resmi jadi Duta Prabu panutan se-Jakarta Utara."

### Ending B. Si Paling Cepu
Syarat ketertiban minimal 75 tetapi respek_warga di bawah 70.
**Teks Layar Ending**
"Lingkungan SMAN 110 dan sekitarnya emang jadi bersih dan tertib banget. Nggak ada gerobak nutup jalan, nggak ada coretan, nggak ada yang berani bolos. Tapi setiap kali kamu lewat kantin, semua orang mendadak diem dan pura-pura sibuk main HP. Kamu sukses menjaga aturan, tapi lupa satu hal penting. Ketertiban bakal jauh lebih awet kalau dibangun pakai empati, bukan rasa takut."

### Ending C. Kelurahan Chaos
Syarat ketertiban di bawah 75.
**Teks Layar Ending**
"Waduh, 7 hari patroli berlalu tapi Jl. Bendungan Melayu masih aja rame sama drama. Gerobak masih parkir suka-suka, spanduk liar masih melambai, dan Pak Komandan akhirnya minta cuti panjang buat nenangin pikiran. Jangan menyerah ya, coba main lagi dan atur strategi mediasi serta koordinasi yang lebih pas."