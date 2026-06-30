const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { getTargetJids, numberToJid } = require('../lib/helpers');

// Setiap fungsi menerima (sock, msg, args, ctx)
// ctx = { groupId, sender, groupMetadata, isAdmin, isBotAdmin, reply }

module.exports = {
  kick: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu untuk kick member.');

    const targets = getTargetJids(msg);
    if (targets.length === 0) {
      return reply('Tag atau reply pesan orang yang mau dikick.\nContoh: /kick @user');
    }

    await sock.groupParticipantsUpdate(groupId, targets, 'remove');
    reply(`✅ ${targets.length} member berhasil dikick.`);
  },

  add: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu untuk menambah member.');

    if (args.length === 0) {
      return reply('Masukkan nomor yang mau ditambahkan.\nContoh: /add 628123456789');
    }

    const jid = numberToJid(args[0]);
    const result = await sock.groupParticipantsUpdate(groupId, [jid], 'add');
    reply(`✅ Berhasil menambahkan ${args[0]} ke grup.`);
  },

  promote: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    const targets = getTargetJids(msg);
    if (targets.length === 0) {
      return reply('Tag atau reply pesan orang yang mau dijadikan admin.\nContoh: /promote @user');
    }

    await sock.groupParticipantsUpdate(groupId, targets, 'promote');
    reply(`✅ ${targets.length} member berhasil dijadikan admin.`);
  },

  demote: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    const targets = getTargetJids(msg);
    if (targets.length === 0) {
      return reply('Tag atau reply pesan orang yang mau diturunkan dari admin.\nContoh: /demote @user');
    }

    await sock.groupParticipantsUpdate(groupId, targets, 'demote');
    reply(`✅ ${targets.length} admin berhasil diturunkan jadi member biasa.`);
  },

  open: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    await sock.groupSettingUpdate(groupId, 'not_announcement');
    reply('🔓 Grup dibuka. Semua member sekarang bisa kirim pesan.');
  },

  close: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    await sock.groupSettingUpdate(groupId, 'announcement');
    reply('🔒 Grup ditutup. Hanya admin yang bisa kirim pesan sekarang.');
  },

  setname: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    const newName = args.join(' ');
    if (!newName) return reply('Masukkan nama baru.\nContoh: /setname Grup Seru Banget');

    await sock.groupUpdateSubject(groupId, newName);
    reply(`✅ Nama grup diubah jadi: ${newName}`);
  },

  setdesc: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    const newDesc = args.join(' ');
    if (!newDesc) return reply('Masukkan deskripsi baru.\nContoh: /setdesc Selamat datang di grup kami');

    await sock.groupUpdateDescription(groupId, newDesc);
    reply('✅ Deskripsi grup berhasil diubah.');
  },

  seticon: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const imageMsg = msg.message?.imageMessage || quoted?.imageMessage;

    if (!imageMsg) {
      return reply('Kirim gambar dengan caption /seticon, atau reply gambar dengan /seticon.');
    }

    const buffer = await downloadMediaMessage(
      { message: { imageMessage: imageMsg }, key: msg.key },
      'buffer',
      {}
    );

    await sock.updateProfilePicture(groupId, buffer);
    reply('✅ Foto grup berhasil diubah.');
  },

  link: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    const code = await sock.groupInviteCode(groupId);
    reply(`🔗 Link grup:\nhttps://chat.whatsapp.com/${code}`);
  },

  revoke: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, isBotAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');
    if (!isBotAdmin) return reply('❌ Bot harus jadi admin dulu.');

    await sock.groupRevokeInvite(groupId);
    reply('✅ Link grup lama sudah tidak berlaku. Gunakan /link untuk link baru.');
  },
};
