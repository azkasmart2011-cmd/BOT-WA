# Bot WA Penjaga Grup (Baileys)

Bot WhatsApp untuk mengelola grup: moderasi (kick/promote/dll), welcome/leave otomatis, anti-link, sticker maker, downloader, dan game sederhana.

> Dibuat dengan [Baileys](https://github.com/WhiskeySockets/Baileys) — tanpa Puppeteer, jadi ringan.

---

## 📋 Yang Kamu Butuhkan

- **Laptop/PC** atau **VPS** yang nyala 24 jam (kalau mau bot online terus)
- **Node.js** versi 18 atau lebih baru → download di https://nodejs.org
- **ffmpeg** (khusus untuk fitur sticker dari video) → https://ffmpeg.org/download.html
- Nomor WhatsApp khusus untuk bot (jangan pakai nomor pribadi utama)

---

## 🚀 Langkah Instalasi (dari Nol)

### 1. Install Node.js
Download dan install dari https://nodejs.org (pilih versi LTS). Cek sudah terinstal dengan buka terminal/CMD:
```bash
node -v
```
Kalau muncul versi (misal `v20.x.x`), berarti berhasil.

### 2. Download/Extract Project Ini
Letakkan semua file (`index.js`, `config.js`, folder `commands/`, `lib/`) dalam satu folder, misal `wa-bot-grup`.

### 3. Install Dependencies
Buka terminal di dalam folder project, jalankan:
```bash
npm install
```
Tunggu sampai selesai (akan muncul folder `node_modules`).

### 4. Atur Nomor Owner
Buka file `config.js`, ganti nomor di `ownerNumbers` dengan nomor WhatsApp kamu (format `628xxxxxxxxxx`, tanpa `+` atau spasi):
```js
ownerNumbers: ['6281234567890'],
```

### 5. Jalankan Bot
```bash
npm start
```

### 6. Scan QR Code
- Akan muncul QR code di terminal.
- Di HP yang dipakai untuk bot: buka WhatsApp → **Settings** → **Linked Devices** → **Link a Device**.
- Scan QR tersebut.
- Tunggu sampai muncul `✅ Bot WhatsApp berhasil terhubung!`

### 7. Masukkan Bot ke Grup & Jadikan Admin
- Tambahkan nomor bot ke grup WhatsApp yang mau dijaga.
- **Jadikan bot sebagai admin grup** — ini WAJIB, karena fitur kick/promote/setname/dll hanya bisa dilakukan oleh admin.

### 8. Coba Command Pertama
Di grup, ketik:
```
/menu
```
Kalau muncul daftar command, bot sudah jalan dengan sempurna! 🎉

---

## 📜 Daftar Command

| Command | Fungsi |
|---|---|
| `/kick @user` | Keluarkan member dari grup |
| `/add 628xxx` | Tambah member ke grup |
| `/promote @user` | Jadikan member sebagai admin |
| `/demote @user` | Turunkan admin jadi member biasa |
| `/open` | Buka grup (semua bisa chat) |
| `/close` | Kunci grup (hanya admin yang bisa chat) |
| `/setname <nama>` | Ganti nama grup |
| `/setdesc <teks>` | Ganti deskripsi grup |
| `/seticon` | Ganti foto grup (kirim/reply gambar) |
| `/link` | Lihat link invite grup |
| `/revoke` | Reset link invite grup |
| `/welcome on/off` | Aktif/nonaktifkan welcome message |
| `/setwelcome <teks>` | Ubah teks welcome (pakai `@user`, `@group`) |
| `/leave on/off` | Aktif/nonaktifkan leave message |
| `/setleave <teks>` | Ubah teks leave |
| `/antilink on/off` | Aktif/nonaktifkan auto-kick pengirim link |
| `/settings` | Lihat status setting grup ini |
| `/sticker` | Ubah gambar/video jadi stiker |
| `/tiktok <link>` | Download video TikTok |
| `/ig <link>` | Download media Instagram |
| `/ytmp3` `/ytmp4` | ⚠️ Perlu setup API key tambahan (lihat di bawah) |
| `/math` | Kuis matematika (jawab langsung di chat) |
| `/quiz` | Tebak-tebakan trivia |

**Catatan untuk command admin:** hanya bisa dipakai oleh admin grup, dan **bot wajib jadi admin** agar bisa eksekusi (kick, promote, ganti nama, dll).

---

## ⚠️ Tentang Fitur Download YouTube

Fitur `/ytmp3` dan `/ytmp4` butuh API tambahan karena YouTube rutin memblokir downloader pihak ketiga (library seperti `ytdl-core` sering rusak dalam hitungan minggu). Opsi yang lebih stabil:
1. Daftar API "YouTube Media Downloader" di RapidAPI (ada free tier)
2. Kasih tahu aku API key-nya, aku bantu sambungkan ke command yang sudah ada

Fitur `/tiktok` dan `/ig` di project ini sudah jalan memakai API publik tidak resmi — bisa saja sewaktu-waktu berhenti berfungsi kalau API-nya down/berubah. Kalau itu terjadi, kasih tahu aku, kita cari endpoint pengganti.

---

## 🛠️ Cara Menambah Command Sendiri

1. Buka salah satu file di folder `commands/` (atau buat file baru).
2. Tambahkan fungsi baru, contoh di `commands/menu.js` atau file baru `commands/custom.js`:
   ```js
   module.exports = {
     halo: async (sock, msg, args, ctx) => {
       ctx.reply('Halo juga!');
     },
   };
   ```
3. Kalau bikin file baru, import di `index.js` pada bagian:
   ```js
   const commands = {
     ...require('./commands/moderation'),
     ...require('./commands/settings'),
     ...require('./commands/sticker'),
     ...require('./commands/downloader'),
     ...require('./commands/menu'),
     ...require('./commands/custom'), // tambahkan ini
   };
   ```
4. Restart bot (`Ctrl+C` lalu `npm start` lagi). Command `/halo` langsung bisa dipakai.

---

## 🔒 Catatan Keamanan

- **Folder `auth_info/`** menyimpan sesi login WhatsApp kamu. Jangan pernah dibagikan ke siapapun — itu setara memberi akses penuh ke akun WA tersebut.
- Jangan jalankan bot dengan command yang bisa di-spam sembarang orang (misal kick massal) tanpa pembatasan, supaya tidak disalahgunakan member nakal yang entah bagaimana jadi admin.
- WhatsApp bisa membatasi/banned nomor yang dianggap melakukan aktivitas otomatis berlebihan (spam invite, kirim pesan massal). Gunakan dengan wajar.

---

## 🗂️ Struktur Project

```
wa-bot-grup/
├── index.js              # Koneksi WA + dispatch command + welcome/leave/antilink
├── config.js             # Prefix, nomor owner
├── package.json
├── lib/
│   ├── db.js             # Simpan setting per grup (file JSON)
│   └── helpers.js        # Fungsi bantuan (cek admin, ambil mention, dll)
├── commands/
│   ├── moderation.js      # kick, promote, open, close, dll
│   ├── settings.js        # welcome, leave, antilink toggle
│   ├── sticker.js         # sticker maker
│   ├── downloader.js      # tiktok, ig, ytmp3/4
│   ├── game.js            # math, quiz
│   └── menu.js            # /menu
├── data/
│   └── groups.json        # (otomatis dibuat) setting tiap grup
└── auth_info/              # (otomatis dibuat) sesi login WA — JANGAN dibagikan
```
