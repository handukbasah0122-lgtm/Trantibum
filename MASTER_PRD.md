# MASTER PRD & DEVELOPMENT PLAN (v1.2 — FINAL EXECUTION SPEC)

**Nama Proyek (Sementara):** *Trantibum Chaos: Duta 110* (Judul final bisa diubah)

**Genre:** 2D Top-Down RPG / Life-Sim Komedi Satir (Referensi: *Citampi Stories* × *Warnet Life*)

**Target Platform:** Mobile-First (Android Offline-Ready via Capacitor & Web Browser)

**Lingkungan Development:** ThinkPad X230 (8GB RAM DDR3, HDD 320GB, Intel HD 4000) + Antigravity IDE

## 0. ATURAN WAJIB AI AGENT (ANTIGRAVITY DIRECTIVES)

Sebelum menulis satu baris kode pun, Agen AI **WAJIB** mematuhi seluruh aturan berikut:

 1. **Zero-Bundler & Zero `node_modules`:** Dilarang menginisialisasi `npm`, Vite, Webpack, React, atau menginstal paket eksternal lokal selama Plan 1–4. Gunakan **Vanilla HTML5, CSS3, dan ES6 Modules (`type="module"`)**.

 2. **Offline-Ready Tanpa Bundler:** Gunakan Phaser `3.80.1` (`phaser.min.js`) dan font lokal (`.woff2`) dari folder `/vendor/` (**Catatan:** pada Plan 1.1 wajib memakai link CDN Phaser 3.80.1 dan Google Fonts dulu di `index.html`, lalu wajib migrasi penuh ke `/vendor/` di Plan 5.3 agar APK Android berjalan 100% offline).

 3. **Paksa Mode Canvas 2D:** Konfigurasi Phaser wajib memakai `type: Phaser.CANVAS` (bukan WebGL), `pixelArt: true`, dan `roundPixels: true` agar tajam serta stabil di Intel HD 4000 dan HP *entry-level*.

 4. **100% Data-Driven (Efek Hanya di Level Node):** Dilarang keras menaruh teks dialog, daftar misi, data NPC, perubahan stat kasus, atau tata letak gameplay secara *hardcode* di file `.js`. Seluruh `effects`, `setFlag`, dan `completeMission` **wajib dieksekusi di level `node` dialog**, bukan di objek `choice` dan bukan dihitung ulang di kode JS.

 5. **Pemisahan Dunia vs UI:** Phaser Canvas **hanya** merender peta, karakter, properti dunia, dan tabrakan (*collision*). Seluruh HUD, kotak dialog, potret, HP in-game, tombol sentuh, dan menu wajib dibangun memakai **HTML/CSS Overlay** di atas canvas.

 6. **Koordinat Tile, Kamera Follow & Pemisahan Peta:**

    * Seluruh koordinat posisi di JSON **wajib memakai Koordinat Tile `(tx, ty)`**, bukan piksel, dan dikonversi melalui helper `tileToPx(tx, ty)`.

    * `WorldScene.js` wajib mengaktifkan `cameras.main.setBounds()` dan `cameras.main.startFollow(player, true)` agar peta yang lebih besar dari `640×360` tidak terpotong.

    * Pisahkan file ekspor visual Tiled (`assets/maps/map_*.json`) dari file metadata gameplay permanen (`data/maps/map_*.json`) agar ekspor ulang Tiled tidak menimpa portal, properti, atau objek interaksi.

 7. **Input State Locking:** Sistem wajib memiliki status input global (`EXPLORE`, `DIALOGUE`, `MINIGAME`, `MODAL`). Saat status bukan `EXPLORE`, gerakan player, Virtual Joystick, keyboard, dan timer waktu harian **wajib otomatis berhenti (pause)**, serta overlay HTML harus memblokir klik agar tidak tembus ke canvas.

 8. **Local HTTP Server & Portrait Guard:** Pengembangan wajib dijalankan via local HTTP server (mis. `python -m http.server 8000` atau ekstensi Live Server, **bukan** `file://` agar ES6 Modules dan `fetch()` tidak diblokir CORS). Wajib sediakan overlay CSS `@media (orientation: portrait)` agar pengguna mobile diminta memutar layar ke Landscape.

 9. **Eksekusi Berjenjang (1 Plan Kecil per Sesi) & Anti-Broken Import:** Kerjakan **hanya satu Plan Kecil** dalam satu waktu, jangan pernah mengimpor file yang baru dijadwalkan di Plan berikutnya. Setelah selesai, berhenti, jelaskan cara mengetesnya via local HTTP server, dan **tunggu konfirmasi pengguna** sebelum lanjut.

10. **Hormati `.geminiignore`:** Jangan memindai folder `/assets/`, `/vendor/`, atau file biner media agar *disk usage* HDD tetap rendah.

## 1. VISI GAME & CORE GAMEPLAY (INTI PRODUK)

### 1.1 Premis & Tone

Pemain berperan sebagai anggota baru **PRABU** (Pelajar Duta Ketertiban) yang bertugas menjaga kondusivitas di **SMAN 110 Jakarta** (*Sepoeltura*) dan lingkungan sekitarnya di kawasan **Jl. Bendungan Melayu, Tugu Selatan, Koja, Jakarta Utara**. (Game ini adalah simulasi fiksi-edukasi karya independen—tetap hindari pemakaian logo resmi instansi/sekolah dan cantumkan *disclaimer* jelas di Menu Utama demi keamanan kebijakan Google Play Store).

**Tone:** Komedi satir, ringan, dialog luwes bahasa tongkrongan SMA Jakarta Utara, penuh karakter absurd, namun menanamkan nilai **Trantibum** (ketertiban umum, empati, mediasi tanpa kekerasan, anti-tawuran, anti-vandalisme, menjaga kelestarian lingkungan sekolah Adiwiyata, dan aturan ruang publik).

### 1.2 Lingkup Versi 1.0 (Chapter 1)

* **Durasi Cerita:** **7 Hari dalam game** (1 hari ≈ 3–4 menit waktu nyata, berakhir lebih cepat jika `energi <= 0` atau pemain memilih **"Akhiri Patroli / Pulang"**).

* **Struktur Misi (Anti-Softlock):** Total **7 misi utama** (1 kasus per hari, dengan klimaks dipecah 2 fase pada Hari ke-6 dan Hari ke-7). Misi yang belum tuntas bersifat **carry-over** (tetap aktif selama `mission.day <= state.day` dan belum selesai).

* **Target Utama:** Menjaga lingkungan SMAN 110 & sekitarnya tetap kondusif hingga Hari ke-7 untuk membuka salah satu dari **3 Ending Utama** (saat Hari ke-7 berakhir, alur wajib langsung masuk ke layar Ending tanpa melewati Rekap Harian menuju Hari ke-8).

* **Anti-Scope Creep:** Fokus pada **3 area padat khas SMAN 110**, **7 kasus satir utama**, aktivitas sampingan ringan, dan transformasi visual peta:
  1. `map_gerbang`: **Gerbang SMAN 110 & Jl. Bendungan Melayu** (akses utama sekolah, trotoar depan, dan keramaian jalur menuju pasar tradisional).
  2. `map_halaman`: **Halaman & Hutan Jati SMAN 110** (lapangan upacara, lorong kelas, serta area hijau/hutan jati kebanggaan sekolah).
  3. `map_gang`: **Gang Kantin & Pos Jaga Tugu** (area kantin belakang, pos pantau Trantibum, dan gang pemukiman warga sekitar).

### 1.3 Mekanik Inti (Core Loop)

1. **Eksplorasi & Patroli:** Keliling 3 area utama (`map_gerbang`, `map_halaman`, `map_gang`) mencari ikon kasus (`!`) atau aktivitas sampingan ringan (misal pungut sampah plastik di area Hutan Jati/gerbang: `-5 energi`, `+2 ketertiban`).

2. **Penanganan Kasus (Dilema Satir):**

   * *Persuasif / Humor / Negosiasi:* Lewat mini-game ringan, menaikkan **Ketertiban** dan **Respek Warga**.

   * *Kaku / Ancam / Cepu:* Instan selesai, menaikkan **Ketertiban**, tetapi menjatuhkan **Respek Warga**.

   * *Panggil Backup Satpol PP:* Solusi untuk kasus berat (misal potensi tawuran di jalur pasar/gerbang). Kode JS hanya mengurus *cooldown* dan animasi/SFX sirine, sedangkan seluruh dampak stat (termasuk lonjakan **Emosi Komandan** pada kasus ringan) berasal 100% dari node tujuan di `dialogues.json`.

3. **Akhiri Patroli (Anti-Bengong):** Setelah kasus hari itu beres, pemain boleh langsung mengakhiri hari lewat tombol **"Akhiri Patroli / Pulang"** di Ponsel Prabu atau berinteraksi dengan objek **Pos Jaga**.

4. **Sistem 4 Variabel Utama:**

   * `energi` (0–100): Berkurang tiap aksi/mini-game. Pulih ke `maxEnergi` esok pagi.

   * `ketertiban` (0–100): Tingkat kerapian & keamanan lingkungan (memicu perubahan visual peta).

   * `respek_warga` (0–100): *Street cred* di mata siswa, pedagang jalur pasar, & warga Koja (bar "Anti-Cepu").

   * `emosi_komandan` (0–100): Darah tinggi Komandan Satpol PP. Jika mencapai 100, memicu teguran keras & `maxEnergi` esok hari dipotong jadi 70.

## 2. ARSITEKTUR TEKNIS, STRUKTUR FOLDER & KONTRAK DATA

### 2.1 Spesifikasi Layar & Kontrol Mobile

* **Resolusi Internal Canvas:** `640 × 360` px (Rasio `16:9` Landscape, `Phaser.Scale.FIT`, *center aligned*, latar hitam).

* **Tile Grid Standar:** `32 × 32` px (ukuran peta bebas, minimal `20 × 12` tile dan direkomendasikan hingga `24 × 15` tile dengan kamera *follow*).

* **Anti-Pillarbox HP Ultra-Wide (20:9):** Virtual Joystick (kiri bawah) dan 1 Tombol Aksi utama `INTERAKSI` (kanan bawah) wajib diposisikan dengan `position: fixed` menempel ke **tepi viewport layar** (bukan tepi canvas) memakai `env(safe-area-inset-*)`.

* **Storage:** `localStorage` dengan key `trantibum_save_v1`.

### 2.2 Struktur Folder Final

```text
trantibum-game/
├── .geminiignore              # Wajib abaikan assets/, vendor/, node_modules/
├── MASTER_PRD.md              # Single Source of Truth (file ini)
├── index.html                 # Entry point + kerangka HTML UI Overlay + Portrait Guard
├── vendor/                    # Library lokal agar 100% offline-ready (diabaikan .geminiignore)
│   ├── phaser.min.js          # Phaser 3.80.1 lokal
│   └── fonts/                 # File .woff2 (Plus Jakarta Sans & Pixelify Sans)
├── css/
│   ├── main.css               # Layout fullscreen, safe-area HP, Portrait Guard overlay
│   ├── hud.css                # Top bar (Hari, Jam, Energi, 3 Stat) & Ponsel Prabu
│   ├── dialogue.css           # Kotak dialog visual novel, potret, tombol opsi
│   └── controls.css           # Virtual Joystick kiri & 1 Tombol INTERAKSI kanan
├── js/
│   ├── config.js              # Konstanta game, ukuran tile (32), helper tileToPx(), Phaser config
│   ├── assetManifest.js       # Peta seluruh aset + saklar USE_REAL_ASSETS
│   ├── mapLoader.js           # Gabungkan data/maps/ (metadata) + assets/maps/ (Tiled di Plan 5.1)
│   ├── stateManager.js        # GameState global, InputState machine, stat, save/load localStorage
│   ├── audioManager.js        # Stub silent (Plan 4.2) -> BGM/SFX penuh + tap unlock (Plan 5.2)
│   ├── uiManager.js           # Pengendali DOM (HUD, Dialog, Ponsel Prabu, Rekap Hari, Ending)
│   ├── touchControls.js       # Input Virtual Joystick + 1 Tombol Aksi + sinkron Keyboard
│   ├── miniGameManager.js     # Overlay mini-game modular (Adu Pantun & Bersih-Bersih)
│   ├── scenes/
│   │   ├── BootScene.js       # Preload aset / fallback -> WorldScene (Plan 1.1-4.1) / MenuScene (4.2+)
│   │   ├── MenuScene.js       # Dibuat di Plan 4.2 (Layar judul, New Game / Continue / Disclaimer)
│   │   └── WorldScene.js      # Render peta via mapLoader, kamera follow, player, NPC, props, interactables
│   └── main.js                # Inisialisasi Phaser & penghubung modul aktif sesuai Plan
├── data/
│   ├── maps/                  # Metadata gameplay PERMANEN (tidak pernah ditimpa ekspor Tiled)
│   │   ├── map_gerbang.json
│   │   ├── map_halaman.json
│   │   └── map_gang.json
│   ├── npcs.json              # Daftar NPC, mapId, tilePos, flagPositions, mapping dialog
│   ├── missions.json          # Daftar 7 kasus (Hari 1-7), severity, targetFlag, deskripsi
│   └── dialogues.json         # Percakapan bercabang, enum ekspresi, effects/flag khusus di node
└── assets/                    # (Diabaikan oleh .geminiignore)
    ├── maps/                  # File ekspor visual Tiled JSON (dipasang di Plan 5.1)
    ├── tilesets/              # PNG tileset 32x32
    ├── sprites/               # Spritesheet jalan 4 arah
    ├── props/                 # Properti lokal before/after
    ├── portraits/             # Potret dialog 256x256 transparan
    └── audio/                 # File .mp3 / .ogg ringan
```

**Isi wajib `.geminiignore` (buat pertama kali di Plan 1.1):**

```text
assets/
vendor/
*.png
*.jpg
*.mp3
*.wav
*.ogg
*.woff2
node_modules/
```

### 2.3 Kontrak Skema Data (Wajib Ditaati 100% Tanpa Improvisasi)

**Enum Terkunci (Dilarang Mengarang Nilai Baru):**

* `mapId`: `"map_gerbang" | "map_halaman" | "map_gang"`

* `inputState`: `"EXPLORE" | "DIALOGUE" | "MINIGAME" | "MODAL"`

* `timeSlot`: `"PAGI" | "SIANG" | "SORE"`

* `expression`: `"netral" | "senang" | "kesal" | "kaget"`

* `severity`: `"RINGAN" | "SEDANG" | "BERAT"`

**A. Struktur `GameState` (`js/stateManager.js`):**

```json
{
  "day": 1,
  "timeSlot": "PAGI",
  "timeSeconds": 0,
  "inputState": "EXPLORE",
  "currentMap": "map_gerbang",
  "playerTile": { "tx": 10, "ty": 7 },
  "stats": {
    "energi": 100,
    "maxEnergi": 100,
    "ketertiban": 40,
    "respek_warga": 50,
    "emosi_komandan": 10
  },
  "backupCooldown": 0,
  "completedMissions": [],
  "dailySideTasksDone": [],
  "worldFlags": {
    "gerobak_tertib": false,
    "tembok_bersih": false,
    "hoaks_terbongkar": false,
    "geng_bolos_insaf": false,
    "spanduk_rapi": false,
    "provokasi_redam": false,
    "konflik_damai": false
  }
}
```

*Catatan `backupCooldown` & `dailySideTasksDone`:* Satuan `backupCooldown` dalam **hari** (`0` = siap pakai). Setiap pemakaian `call_backup` menyetel `backupCooldown = 1` (maksimal 1× per hari) dan berkurang 1 otomatis saat pergantian hari. Array `dailySideTasksDone` wajib di-reset menjadi `[]` setiap pergantian hari.

**B. Struktur `data/maps/map_gerbang.json` (Metadata Gameplay Permanen):**

```json
{
  "id": "map_gerbang",
  "name": "Gerbang SMAN 110 (Jl. Bendungan Melayu)",
  "width": 20,
  "height": 12,
  "tileSize": 32,
  "spawnDefault": { "tx": 10, "ty": 7 },
  "walls": [
    { "tx": 0, "ty": 0, "w": 20, "h": 1 },
    { "tx": 0, "ty": 11, "w": 20, "h": 1 }
  ],
  "portals": [
    { "tx": 10, "ty": 1, "targetMap": "map_halaman", "targetTile": { "tx": 10, "ty": 10 } },
    { "tx": 19, "ty": 6, "targetMap": "map_gang", "targetTile": { "tx": 1, "ty": 6 } }
  ],
  "interactables": [
    {
      "id": "pos_jaga",
      "tx": 2,
      "ty": 4,
      "spriteKey": "prop_pos_jaga",
      "label": "Pos Jaga (Akhiri Patroli)",
      "action": "end_day",
      "solid": true
    }
  ],
  "props": [
    {
      "id": "prop_gerobak_udin",
      "flag": "gerobak_tertib",
      "before": { "tx": 10, "ty": 5, "spriteKey": "prop_gerobak", "solid": true },
      "after": { "tx": 15, "ty": 8, "spriteKey": "prop_gerobak", "solid": true }
    },
    {
      "id": "prop_spanduk_liar",
      "flag": "spanduk_rapi",
      "before": { "tx": 6, "ty": 2, "spriteKey": "prop_spanduk", "solid": true },
      "after": null
    }
  ],
  "sideTasks": [
    { "id": "sampah_gerbang_1", "tx": 4, "ty": 8, "label": "Pungut Sampah Plastik", "energiCost": 5, "ketertibanGain": 2 }
  ]
}
```

*Aturan `props`:* Nilai `"after": null` sah digunakan untuk objek yang harus menghilang total (beserta *collider*-nya) saat `flag` bernilai `true`. Array `walls` hanya digunakan saat mode Greybox (`USE_REAL_ASSETS = false`); saat Tiled aktif di Plan 5.1, *collision* tembok diambil dari layer Tiled di `assets/maps/map_*.json`, sedangkan `portals`, `interactables`, `props`, dan `sideTasks` tetap dibaca dari file `data/maps/` ini.

**C. Struktur `data/npcs.json` (Dengan Pergeseran Dinamis `flagPositions`):**

```json
{
  "bang_udin": {
    "name": "Bang Udin (Cilok)",
    "map": "map_gerbang",
    "tilePos": { "tx": 11, "ty": 5 },
    "flagPositions": {
      "gerobak_tertib": { "tx": 14, "ty": 8 }
    },
    "spriteKey": "spr_pkl",
    "defaultDialogue": "udin_idle",
    "missionDialogues": {
      "m_cilok": "kasus_cilok_intro"
    }
  }
}
```

**D. Struktur `data/missions.json`:**

```json
{
  "m_cilok": {
    "title": "Gerobak Cilok Anti-Gravitasi",
    "day": 1,
    "map": "map_gerbang",
    "npcId": "bang_udin",
    "severity": "RINGAN",
    "description": "Gerobak Bang Udin nutupin setengah gerbang SMAN 110 di Jl. Bendungan Melayu. Bujuk geser tanpa bikin ribut.",
    "targetFlag": "gerobak_tertib"
  }
}
```

**E. Struktur `data/dialogues.json` (Efek 100% di Level `node`, Tanpa Efek di `choice`):**

```json
{
  "kasus_cilok_intro": {
    "nodes": {
      "start": {
        "speaker": "Bang Udin (Cilok)",
        "portrait": "bang_udin",
        "expression": "netral",
        "text": "Eh dek Prabu, gerobak abang cuma makan separuh gerbang SMAN 110 doang kok, anak-anak masih bisa merangkak lewat samping.",
        "choices": [
          {
            "label": "Ajak adu pantun buat geser ke pinggir [Persuasif]",
            "action": {
              "type": "start_minigame",
              "game": "adu_pantun",
              "missionId": "m_cilok",
              "onWinNode": "respon_luluh",
              "onLoseNode": "respon_gagal"
            }
          },
          {
            "label": "Ancam bakal didata & diusir sekarang juga [Tegas]",
            "next": "respon_kesal"
          },
          {
            "label": "Panggil Backup Satpol PP! [Eskalasi]",
            "action": {
              "type": "call_backup",
              "severity": "RINGAN",
              "missionId": "m_cilok",
              "onCompleteNode": "respon_komandan_ngomel"
            }
          }
        ]
      },
      "respon_luluh": {
        "speaker": "Bang Udin (Cilok)",
        "portrait": "bang_udin",
        "expression": "senang",
        "text": "Buset, pantun lu cakep bener dek! Yaudah abang geser ke pinggir jalan Bendungan Melayu dah, asal beli cilok lima rebu ya.",
        "effects": { "energi": -15, "ketertiban": 15, "respek_warga": 15 },
        "setFlag": "gerobak_tertib",
        "completeMission": "m_cilok",
        "next": null
      },
      "respon_gagal": {
        "speaker": "Bang Udin (Cilok)",
        "portrait": "bang_udin",
        "expression": "kaget",
        "text": "Apaan tuh pantun nggak nyambung! Coba balik lagi nanti kalo udah nemu rima yang bener.",
        "effects": { "energi": -10 },
        "next": null
      },
      "respon_kesal": {
        "speaker": "Bang Udin (Cilok)",
        "portrait": "bang_udin",
        "expression": "kesal",
        "text": "Waduh galak amat kayak penagih utang. Iya dah abang geser, tapi besok-besok gak dapet bonus saos ya!",
        "effects": { "energi": -10, "ketertiban": 12, "respek_warga": -15 },
        "setFlag": "gerobak_tertib",
        "completeMission": "m_cilok",
        "next": null
      },
      "respon_komandan_ngomel": {
        "speaker": "Pak Komandan",
        "portrait": "pak_komandan",
        "expression": "kesal",
        "text": "ASTAGA! Saya ngebut dari kantor kecamatan kirain ada tawuran, taunya cuma gerobak cilok depan SMAN 110?! Darah tinggi saya naik ini!",
        "effects": { "energi": -10, "ketertiban": 10, "respek_warga": -10, "emosi_komandan": 30 },
        "setFlag": "gerobak_tertib",
        "completeMission": "m_cilok",
        "next": null
      }
    }
  }
}
```

## 3. SPESIFIKASI ASET & PIPELINE ANTI-AI SLOP

Semua aset didaftarkan di `js/assetManifest.js`. Game menggunakan **Hybrid Asset Pipeline (Rp0)**:

| Kategori | Sumber / Cara Buat | Format & Ukuran Standar | Konvensi Penamaan | Fallback Mode Greybox |
| :--- | :--- | :--- | :--- | :--- |
| **Tileset & Peta Visual** | Aset gratis *Modern Exteriors/Interiors* (Itch.io) / Kenney.nl → disusun di **Tiled Map Editor** | Tileset `.png` grid `32×32` px; Peta Tiled `.json` | `assets/tilesets/city_32.png`, `assets/maps/map_*.json` | Kotak grid warna (aspal abu, trotoar krem, rumput hijau Hutan Jati, tembok merah tua) dari `data/maps/` |
| **Karakter Berjalan** | **Universal LPC Spritesheet Generator** (recolor baju Prabu SMAN 110 & khaki Satpol PP via Photopea) | `.png` transparan, `32×32` atau `32×48` px, 4 arah, 3–4 frame/arah | `assets/sprites/spr_player.png`, `spr_satpol.png`, `spr_pkl.png`, `spr_siswa_01.png` | Kotak `32×32` px berwarna dengan label inisial & indikator arah hadap |
| **Properti Lokal** | Generate AI → *Downscale Nearest Neighbor* → Kunci palet warna **Lospec (Resurrect 64)** | `.png` transparan, `32×32` atau `64×64` px | `assets/props/prop_gerobak.png`, `prop_coretan.png`, `prop_mural.png`, `prop_spanduk.png`, `prop_pos_jaga.png` | Persegi panjang berwarna dengan teks singkat |
| **Potret Dialog** | AI (Nano Banana / Gemini) dengan *Style Anchor* terkunci & *background* `#00FF00` lalu *cutout* bersih | `.png` transparan, `256×256` px (Bust-up) | `assets/portraits/{id}_{ekspresi}.png` (`netral`, `senang`, `kesal`, `kaget`) | Avatar lingkaran/kotak berwarna + ikon ekspresi di HTML |
| **UI, Tombol & HUD** | **100% HTML + CSS + inline SVG (Lucide)** (Dilarang pakai gambar AI untuk tombol/panel) | CSS3 & SVG | Diatur di `/css/` | Langsung memakai desain UI final sejak Plan 2 |
| **Audio (BGM/SFX)** | Aset gratis CC0 (Pixabay Audio / Freesound / Jsfxr) | `.mp3` / `.ogg` (< 500 KB BGM, < 50 KB SFX) | `assets/audio/bgm_pagi.mp3`, `sfx_blip.ogg`, `sfx_sirene.ogg` | Mode *silent* aman (tidak error bila file absen) |

**Style Anchor Wajib untuk Potret AI:**

> `2D cel-shaded visual novel character portrait, clean bold dark-brown lineart, flat vibrant tropical colors, slightly stylized anime-comic hybrid, expressive face, bust-up framing, isolated on solid #00FF00 chroma green background, no text, no watermark -- [DESKRIPSI KARAKTER & EKSPRESI]`

## 4. ROADMAP EKSEKUSI BERJENJANG (5 PLAN BESAR → 15 PLAN KECIL)

Agen AI wajib mengeksekusi secara berurutan dari **Plan 1.1** sampai **Plan 5.3** (satu Plan Kecil per sesi).

### PLAN BESAR 1: Fondasi Arsitektur, Mesin Inti & Kontrol Mobile (Greybox Core)

* [ ] **Plan 1.1 — Inisialisasi Proyek, Konfigurasi Phaser, Portrait Guard & Asset Fallback**

  * Buat `.geminiignore`, `index.html`, `css/main.css`, `js/config.js`, `js/assetManifest.js`, `js/scenes/BootScene.js`, `js/main.js`, serta stub minimal `js/scenes/WorldScene.js` (menampilkan teks `"WorldScene Ready"`) agar transisi berjalan tanpa error 404.

  * Gunakan link CDN Phaser 3.80.1 dan Google Fonts di `index.html` untuk tahap ini (migrasi ke `/vendor/` dilakukan di Plan 5.3).

  * Kunci Landscape `640×360` (`Phaser.CANVAS`, `Phaser.Scale.FIT`, `pixelArt: true`, `roundPixels: true`) + CSS `@media (orientation: portrait)` overlay ("Putar HP ke Landscape").

  * Bangun *fallback texture generator* di `BootScene.js` saat `USE_REAL_ASSETS = false` dan helper `tileToPx(tx, ty)` di `config.js`.

  * **Alur Scene Awal:** Selama Plan 1.1–4.1, `main.js` hanya memuat `BootScene` dan `WorldScene` (sehingga `BootScene` langsung masuk ke `WorldScene` tanpa mengimpor `MenuScene.js` yang belum dibuat).

  * Sertakan instruksi singkat menjalankan local HTTP server (`python -m http.server 8000`) untuk testing.

* [ ] **Plan 1.2 — Map Loader Abstrak, Dunia Greybox, Kamera Follow, Collision & Kontrol Mobile**

  * Bangun `js/mapLoader.js`, `data/maps/map_gerbang.json`, `js/scenes/WorldScene.js`, `js/touchControls.js`, dan `css/controls.css`.

  * Render peta greybox dari JSON tile grid (`walls`, `props`, `interactables`) lengkap dengan *arcade physics collider*.

  * Wajib aktifkan `this.cameras.main.setBounds(0, 0, mapPxW, mapPxH)` dan `this.cameras.main.startFollow(player, true)` agar baris tile terbawah tidak terpotong di `640×360`.

  * Implementasi gerakan mulus 4/8 arah via Keyboard (WASD/Arrow) & **Virtual Joystick** (kiri bawah viewport) + **1 Tombol `INTERAKSI`** (kanan bawah viewport) dengan `env(safe-area-inset-*)`.

* [ ] **Plan 1.3 — Sistem Multi-Area (3 Peta) & Zona Interaksi NPC / Objek**

  * Buat `data/maps/map_halaman.json` (Halaman & Hutan Jati SMAN 110), `data/maps/map_gang.json` (Gang Kantin & Pos Jaga Tugu), dan `data/npcs.json`.

  * Implementasi portal perpindahan antar-area dengan transisi *fade* singkat dan penempatan pemain sesuai `targetTile`.

  * Render NPC dari `npcs.json` (mendukung `tilePos` + override `flagPositions`) dan objek `interactables` (termasuk `pos_jaga` di `map_gerbang`) dengan indikator interaksi melayang (`!`) saat pemain mendekat.

### PLAN BESAR 2: Sistem Life-Sim, UI Overlay & Mesin Dialog Data-Driven

* [ ] **Plan 2.1 — State Manager, Input Locking & HUD Mobile-First**

  * Bangun `js/stateManager.js`, `js/uiManager.js`, dan `css/hud.css`.

  * Terapkan state machine `inputState` (`EXPLORE`, `DIALOGUE`, `MINIGAME`, `MODAL`) yang otomatis membekukan gerakan player & timer saat bukan `EXPLORE`.

  * Tampilkan top bar HUD (Hari, Waktu, bar Energi, Ketertiban, Respek, Emosi Komandan, dan tombol ikon **Ponsel Prabu**) dengan animasi delta (`+10`, `-5`).

* [ ] **Plan 2.2 — Mesin Dialog Bercabang & Potret Karakter**

  * Bangun `css/dialogue.css` dan fungsi dialog di `uiManager.js` yang membaca `data/dialogues.json` sesuai kontrak v1.2.

  * Fitur wajib: efek *typewriter* (tap untuk *skip*), slot potret dengan 4 enum ekspresi valid (`netral`, `senang`, `kesal`, `kaget`), eksekusi `effects`/`setFlag`/`completeMission` **secara seragam di level `node`**, menonaktifkan opsi `call_backup` bila `backupCooldown > 0`, serta *hook* ke `start_minigame` (`onWinNode`/`onLoseNode`) dan `call_backup` (`onCompleteNode`).

* [ ] **Plan 2.3 — Siklus Waktu, Opsi "Akhiri Patroli", Rekap Harian & Save/Load**

  * Implementasi siklus waktu (Pagi → Siang → Sore; pause otomatis di luar `EXPLORE`).

  * Tambahkan fitur **"Akhiri Patroli / Pulang"** (dari Ponsel Prabu maupun objek `interactables` Pos Jaga) dan aktivitas sampingan ringan (`sideTasks` pungut sampah dari JSON peta).

  * Buat modal **Rekap Harian (Laporan Prabu)** saat hari selesai: otomatis kurangi `backupCooldown` sebesar 1 (minimum 0), **reset `dailySideTasksDone` menjadi `[]`**, dan auto-save/load ke `localStorage` (`trantibum_save_v1`).

### PLAN BESAR 3: Mekanik Satir Trantibum, Backup Satpol PP & Mini-Game

* [ ] **Plan 3.1 — Ponsel Prabu, Misi Dinamis (Carry-Over) & Transformasi Visual Peta**

  * Lengkapi modal **Ponsel Prabu** (tab Daftar Misi dari `data/missions.json` dengan aturan *carry-over*: aktif jika `mission.day <= state.day` dan belum selesai, tab Gosip Warga, tombol "Akhiri Patroli", dan tombol gag "Telepon Pak Komandan").

  * Hubungkan `worldFlags` ke `WorldScene.js`: saat flag berubah jadi `true`, properti `before` otomatis berganti ke `after` (atau hilang total beserta *collider* jika `"after": null`) dan NPC dengan `flagPositions` ikut bergeser.

* [ ] **Plan 3.2 — Mekanik "Panggil Backup Satpol PP"**

  * Implementasi aksi `call_backup` di kode JS **hanya untuk mengurus validasi/set `backupCooldown = 1` + animasi kilatan/overlay sirine singkat**, lalu langsung lompat ke `onCompleteNode` di `dialogues.json` (nol perhitungan stat ganda di JS).

  * Jika tombol "Telepon Pak Komandan" di Ponsel Prabu dipencet saat tidak ada kasus aktif, picu dialog satir salah sambung dari JSON (`emosi_komandan +15`).

  * Jika `emosi_komandan >= 100`, picu event "Teguran Keras" yang memangkas `maxEnergi` hari berikutnya menjadi 70 lalu mereset emosi ke 50.

* [ ] **Plan 3.3 — Dua Mini-Game Modular Ringan (HTML Overlay)**

  * Bangun `js/miniGameManager.js` (input state terkunci ke `MINIGAME`):

    1. **Adu Pantun / Mediasi (*Timing Bar*):** Tekan tombol saat jarum di zona hijau 3 kali.

    2. **Aksi Bersih & Tata (*Tap/Swipe Cepat*):** Bersihkan noda/coretan sebelum waktu habis.

  * Kembalikan hasil menang/kalah secara otomatis ke `onWinNode` atau `onLoseNode` di `uiManager.js`.

### PLAN BESAR 4: Konten Chapter 1 (7 Hari Penuh), Multi-Ending & Polish

* [ ] **Plan 4.1 — Penulisan & Integrasi 7 Kasus Satir Inti di JSON (Hari 1–7)**

  * Isi penuh `data/npcs.json`, `data/missions.json`, dan `data/dialogues.json` untuk alur 7 hari berlatar SMAN 110 & sekitarnya tanpa hari kosong:

    1. **Hari 1:** *Gerobak Cilok Anti-Gravitasi di Jl. Bendungan Melayu* (`RINGAN`)

    2. **Hari 2:** *Perang Coretan Galau di Tembok Hutan Jati* (`RINGAN`)

    3. **Hari 3:** *Detektif Hoaks Grup WA Sepoeltura* (`SEDANG`)

    4. **Hari 4:** *Geng Bolos Belakang Kantin* (`RINGAN`)

    5. **Hari 5:** *Spanduk Liar Menutup Rambu Jalan* (`SEDANG` — properti `after: null`)

    6. **Hari 6:** *Klimaks Fase 1 — Redam Provokasi Jalur Pasar* (`SEDANG` — investigasi & persiapan di halaman/gang)

    7. **Hari 7:** *Klimaks Fase 2 — Konfrontasi Dua Kubu di Gerbang SMAN 110* (`BERAT` — kombinasi mediasi + backup Satpol PP; selesai atau sore Hari 7 langsung memicu layar Ending)

* [ ] **Plan 4.2 — Layar Judul, Stub AudioManager & Sistem 3 Ending**

  * Buat stub kosong `js/audioManager.js` (mode *silent* aman dengan API `unlock()`, `toggleMute()`, `playBgm()`, `playSfx()`) agar tombol *Mute* terhubung tanpa error.

  * Bangun `js/scenes/MenuScene.js` (*Main Baru*, *Lanjutkan*, *Reset Save*, tombol *Mute*, dan *Disclaimer* simulasi edukasi independen) lalu alihkan transisi `BootScene` ke `MenuScene` di `main.js`.

  * **Aturan Akhir Day 7:** Saat `day === 7` berakhir (baik karena misi klimaks selesai, timer habis, `energi <= 0`, atau klik "Akhiri Patroli"), alur wajib **langsung masuk ke layar 3 Ending** tanpa melewati Rekap Harian menuju Hari ke-8: **Duta Legendaris Sepoeltura** (`ketertiban >= 75 && respek_warga >= 70`), **Si Paling Cepu** (`ketertiban >= 75 && respek_warga < 70`), dan **Kelurahan Chaos** (`ketertiban < 75`).

* [ ] **Plan 4.3 — Balancing & Uji Main Mobile via Wi-Fi Lokal**

  * Uji menyeluruh dari Hari 1–7 di browser laptop dan browser HP asli via jaringan Wi-Fi lokal.

  * Perbaiki posisi tombol sentuh, keterbacaan font, kurva energi, dan pastikan nol *softlock*.

### PLAN BESAR 5: Integrasi Aset Final (Hot-Swap), Audio & Packaging Android

* [ ] **Plan 5.1 — Integrasi Peta Tiled JSON & Spritesheet Karakter LPC**

  * Pasang tileset (`assets/tilesets/`) dan ekspor Tiled JSON (`assets/maps/map_*.json`) tanpa menyentuh `data/maps/`.

  * Aktifkan parser Tiled di `mapLoader.js` (menggabungkan layer visual/collision dari `assets/maps/` dengan metadata gameplay dari `data/maps/`) dan saklar di `assetManifest.js`.

  * Pasang spritesheet 4 arah + animasi jalan/idle di `WorldScene.js` tanpa mengubah logika misi.

* [ ] **Plan 5.2 — Integrasi Potret Ekspresif AI, Properti Lokal & Audio Penuh**

  * Pasang potret `256×256` px (4 ekspresi) dan properti *palette-locked* ke `/assets/`.

  * Lengkapi implementasi `js/audioManager.js` dengan **AudioContext unlock pada tap pertama** (kebijakan browser mobile) + BGM/SFX nyata.

* [ ] **Plan 5.3 — Migrasi 100% Offline (`/vendor/`), Rilis Web Demo & Cloud Build Capacitor**

  * Pastikan `phaser.min.js` dan seluruh file font `.woff2` diload lokal dari `/vendor/` (nol ketergantungan internet).

  * Optimasi total ukuran aset (< 25 MB), rilis Web Demo untuk *playtest* publik, lalu tambahkan `capacitor.config.json` + workflow **GitHub Actions** untuk *cloud build* `.apk`/`.aab` Android tanpa Android Studio lokal.