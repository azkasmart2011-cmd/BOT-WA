const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { exec } = require('child_process');
const fs = require('fs-extra');
const path = require('path');
const os = require('os');

// Versi ini memakai ffmpeg langsung (command line) untuk convert ke webp/sticker,
// TANPA library sharp/wa-sticker-formatter, supaya ringan & nggak ribet diinstall di Termux.
//
// WAJIB: pastikan ffmpeg sudah terinstall:
//   Termux : pkg install ffmpeg -y
//   Linux  : sudo apt install ffmpeg -y
//   Mac    : brew install ffmpeg

function runFFmpeg(inputPath, outputPath, isVideo) {
  return new Promise((resolve, reject) => {
    // Gambar -> webp statis. Video/gif -> webp animasi (dibatasi 6 detik, dipercepat sedikit, 15fps, max 512x512)
    const cmd = isVideo
      ? `ffmpeg -y -i "${inputPath}" -t 6 -vf "fps=15,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:-1:-1:color=white@0.0" -loop 0 -an -vcodec libwebp -lossless 0 -compression_level 6 -q:v 50 -preset default "${outputPath}"`
      : `ffmpeg -y -i "${inputPath}" -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:-1:-1:color=white@0.0" -vcodec libwebp -lossless 0 -compression_level 6 -q:v 80 "${outputPath}"`;

    exec(cmd, (error, stdout, stderr) => {
      if (error) return reject(new Error(stderr || error.message));
      resolve();
    });
  });
}

module.exports = {
  sticker: async (sock, msg, args, ctx) => {
    const { reply } = ctx;

    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const imageMsg = msg.message?.imageMessage || quoted?.imageMessage;
    const videoMsg = msg.message?.videoMessage || quoted?.videoMessage;

    if (!imageMsg && !videoMsg) {
      return reply(
        'Kirim gambar/video/GIF dengan caption /sticker, atau reply media tersebut dengan /sticker.\n\n' +
          '⚠️ Video maksimal ~6 detik agar tidak gagal/kelamaan.'
      );
    }

    const tmpDir = os.tmpdir();
    const id = Date.now();
    const isVideo = !!videoMsg;
    const inputPath = path.join(tmpDir, `wa-in-${id}${isVideo ? '.mp4' : '.jpg'}`);
    const outputPath = path.join(tmpDir, `wa-out-${id}.webp`);

    try {
      reply('⏳ Membuat stiker...');

      const targetMessage = isVideo ? { videoMessage: videoMsg } : { imageMessage: imageMsg };
      const buffer = await downloadMediaMessage(
        { message: targetMessage, key: msg.key },
        'buffer',
        {}
      );

      await fs.writeFile(inputPath, buffer);
      await runFFmpeg(inputPath, outputPath, isVideo);

      const stickerBuffer = await fs.readFile(outputPath);
      await sock.sendMessage(ctx.groupId, { sticker: stickerBuffer });
    } catch (err) {
      console.error('Gagal membuat sticker:', err.message);
      reply(
        '❌ Gagal membuat stiker. Pastikan ffmpeg terinstall (`pkg install ffmpeg -y` di Termux) dan coba lagi.'
      );
    } finally {
      // Bersihkan file sementara
      fs.remove(inputPath).catch(() => {});
      fs.remove(outputPath).catch(() => {});
    }
  },
};
