const axios = require('axios');

// CATATAN PENTING:
// Fitur download di sini memakai API publik tidak resmi (tikwm untuk TikTok)
// dan layanan pihak ketiga untuk YouTube/Instagram.
// API semacam ini SERING berubah/down sewaktu-waktu di luar kendali kita.
// Kalau salah satu fitur error terus, biasanya API-nya yang sedang bermasalah
// dan endpoint perlu diganti dengan layanan lain.

module.exports = {
  tiktok: async (sock, msg, args, ctx) => {
    const { reply, groupId } = ctx;
    const url = args[0];
    if (!url) return reply('Masukkan link TikTok.\nContoh: /tiktok https://vt.tiktok.com/xxxx');

    try {
      reply('⏳ Mengunduh video TikTok...');
      const { data } = await axios.get('https://www.tikwm.com/api/', {
        params: { url },
      });

      if (!data?.data?.play) {
        return reply('❌ Gagal mengambil video. Pastikan link TikTok valid dan publik.');
      }

      await sock.sendMessage(groupId, {
        video: { url: data.data.play },
        caption: `🎵 ${data.data.title || 'TikTok video'}`,
      });
    } catch (err) {
      console.error('Error tiktok:', err.message);
      reply('❌ Terjadi kesalahan saat mengunduh video TikTok.');
    }
  },

  ytmp4: async (sock, msg, args, ctx) => {
    const { reply } = ctx;
    const url = args[0];
    if (!url) return reply('Masukkan link YouTube.\nContoh: /ytmp4 https://youtu.be/xxxx');

    reply(
      '⚠️ Fitur download YouTube butuh API/library tambahan yang sering berubah ' +
        '(YouTube rutin memblokir downloader pihak ketiga).\n\n' +
        'Rekomendasi: gunakan library "@distube/ytdl-core" atau API seperti RapidAPI "YouTube Media Downloader" ' +
        'dengan API key sendiri, lalu sambungkan di sini. Aku bisa bantu pasang kalau kamu sudah punya API key-nya.'
    );
  },

  ytmp3: async (sock, msg, args, ctx) => {
    const { reply } = ctx;
    const url = args[0];
    if (!url) return reply('Masukkan link YouTube.\nContoh: /ytmp3 https://youtu.be/xxxx');

    reply(
      '⚠️ Sama seperti /ytmp4, fitur audio YouTube butuh API key pihak ketiga yang stabil.\n' +
        'Kabari aku kalau sudah punya API key (misal dari RapidAPI), aku bantu sambungkan.'
    );
  },

  ig: async (sock, msg, args, ctx) => {
    const { reply, groupId } = ctx;
    const url = args[0];
    if (!url) return reply('Masukkan link Instagram.\nContoh: /ig https://instagram.com/p/xxxx');

    try {
      reply('⏳ Mengunduh media Instagram...');
      // Contoh memakai endpoint publik (tidak resmi, bisa berubah kapan saja)
      const { data } = await axios.get('https://api.tiklydown.eu.org/api/ig', {
        params: { url },
      });

      const mediaUrl = data?.result?.media?.[0]?.url || data?.result?.url;
      if (!mediaUrl) return reply('❌ Gagal mengambil media. Pastikan post publik (bukan private).');

      await sock.sendMessage(groupId, { video: { url: mediaUrl } }).catch(async () => {
        await sock.sendMessage(groupId, { image: { url: mediaUrl } });
      });
    } catch (err) {
      console.error('Error ig:', err.message);
      reply('❌ Terjadi kesalahan saat mengunduh media Instagram. API mungkin sedang down.');
    }
  },
};
