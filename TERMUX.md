# Panduan Termux + Pairing Code

Panduan ini khusus untuk yang menjalankan bot di **Termux** (HP Android) dan login pakai **kode pairing** (bukan scan QR).

---

## 1. Install Termux

Download Termux dari **F-Droid** (bukan Play Store, versi Play Store sudah tidak di-update):
https://f-droid.org/packages/com.termux/

## 2. Setup Awal Termux

Buka Termux, jalankan satu per satu:

```bash
pkg update && pkg upgrade -y
pkg install nodejs git -y
```

Cek Node.js terinstal:
```bash
node -v
```
Pastikan versinya 18 atau lebih baru. Kalau versi `nodejs` di Termux ketinggalan, install versi LTS dengan:
```bash
pkg install nodejs-lts -y
```

## 3. (Opsional tapi disarankan) Izinkan Akses Storage

Supaya gampang pindah file dari HP ke folder Termux:
```bash
termux-setup-storage
```

## 4. Pindahkan Project ke Termux

Cara paling mudah: taruh folder `wa-bot-grup` (hasil download) di folder **Download** HP kamu, lalu di Termux:
```bash
cd ~
cp -r /sdcard/Download/wa-bot-grup ~/wa-bot-grup
cd ~/wa-bot-grup
```

## 5. Install Dependencies

```bash
npm install
```

Kalau muncul error terkait `sharp` (dipakai untuk fitur sticker), jalankan:
```bash
pkg install ffmpeg -y
```

## 6. Atur Nomor Owner

Edit `config.js` langsung di Termux dengan nano:
```bash
nano config.js
```
Ganti nomor di `ownerNumbers`, simpan dengan `Ctrl+O` lalu Enter, keluar dengan `Ctrl+X`.

## 7. Jalankan Bot

```bash
npm start
```

## 8. Masukkan Pairing Code

- Bot akan tanya: `📱 Masukkan nomor WhatsApp BOT (format: 628xxxxxxxxxx, tanpa + atau spasi):`
- Ketik nomor WA yang mau dipakai jadi bot, contoh `6281234567890`, lalu Enter.
- Tunggu beberapa detik, akan muncul kode pairing 8 digit, contoh: `🔑 Kode Pairing kamu: ABCD1234`
- Di HP yang **nomornya kamu masukkan tadi**, buka WhatsApp → **Settings** → **Linked Devices** → **Link a Device** → pilih **"Link with phone number instead"** (di bagian bawah layar) → masukkan kode 8 digit tersebut.
- Tunggu sampai muncul `✅ Bot WhatsApp berhasil terhubung!` di Termux.

> 💡 **Penting**: pairing code cuma diminta **sekali saat pertama kali login**. Setelah itu sesi tersimpan di folder `auth_info/`, jadi setiap kali jalankan `npm start` lagi, bot langsung connect tanpa minta pairing code lagi (selama folder `auth_info/` tidak dihapus/logout).

---

## Supaya Bot Tetap Jalan walau Termux Ditutup

Termux bisa "tertidur" kalau di-minimize lama atau Android mematikan proses background. Solusinya:

1. **Acquire wakelock** (mencegah Termux dibekukan sistem):
   ```bash
   termux-wake-lock
   ```
   Jalankan ini sebelum `npm start`.

2. **Matikan battery optimization** untuk Termux:
   Settings HP → Apps → Termux → Battery → pilih "Unrestricted"/"Tidak ada batasan".

3. **(Lanjutan) Pakai `tmux` atau `screen`** supaya proses bot tetap jalan walau sesi terminal ditutup:
   ```bash
   pkg install tmux -y
   tmux new -s wabot
   npm start
   ```
   Untuk keluar tanpa mematikan proses: tekan `Ctrl+B` lalu `D`.
   Untuk masuk lagi ke sesi yang sama: `tmux attach -t wabot`

---

## Troubleshooting Khusus Termux

| Masalah | Solusi |
|---|---|
| `npm install` gagal, error `node-gyp` | Jalankan `pkg install python make clang -y` lalu coba lagi |
| Sticker dari video gagal | Pastikan `pkg install ffmpeg -y` sudah dijalankan |
| Bot mati sendiri setelah HP dikunci | Pakai `termux-wake-lock` + nonaktifkan battery optimization (lihat di atas) |
| Pairing code ditolak ("kode tidak valid") | Pastikan nomor yang dimasukkan ke bot SAMA dengan nomor WA yang dipakai scan, dan kode dimasukkan sebelum kadaluarsa (~60 detik) |
| Mau ganti nomor bot / login ulang | Hapus folder `auth_info/` (`rm -rf auth_info`), lalu `npm start` lagi |
