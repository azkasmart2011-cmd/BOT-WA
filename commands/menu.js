const config = require('../config');

module.exports = {
  menu: async (sock, msg, args, ctx) => {
    const p = config.prefix;
    const text = `🤖 *${config.botName}*

*👮 Moderasi (admin only)*
${p}kick @user — keluarkan member
${p}add 628xxx — tambah member
${p}promote @user — jadikan admin
${p}demote @user — turunkan dari admin
${p}open — buka grup
${p}close — kunci grup
${p}setname <nama> — ganti nama grup
${p}setdesc <teks> — ganti deskripsi grup
${p}seticon — ganti foto grup (reply/kirim gambar)
${p}link — lihat link invite grup
${p}revoke — reset link invite grup

*⚙️ Setting Grup (admin only)*
${p}welcome on/off
${p}setwelcome <teks>
${p}leave on/off
${p}setleave <teks>
${p}antilink on/off
${p}settings — lihat setting grup ini

*🎨 Media*
${p}sticker — ubah gambar/video jadi stiker

*⬇️ Download*
${p}tiktok <link>
${p}ig <link>
${p}ytmp3 <link>
${p}ytmp4 <link>

*🎮 Game*
${p}math — kuis matematika
${p}quiz — tebak-tebakan

Placeholder teks welcome/leave: @user, @group`;

    ctx.reply(text);
  },
};
