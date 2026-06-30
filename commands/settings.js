const { getGroupSettings, updateGroupSettings } = require('../lib/db');

module.exports = {
  welcome: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');

    const mode = (args[0] || '').toLowerCase();
    if (mode !== 'on' && mode !== 'off') {
      return reply('Gunakan: /welcome on  atau  /welcome off');
    }

    updateGroupSettings(groupId, { welcome: mode === 'on' });
    reply(`✅ Welcome message di-${mode === 'on' ? 'aktifkan' : 'matikan'}.`);
  },

  setwelcome: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');

    const text = args.join(' ');
    if (!text) {
      return reply(
        'Masukkan teks welcome.\nBisa pakai @user dan @group sebagai placeholder.\nContoh: /setwelcome Halo @user, selamat datang di @group!'
      );
    }

    updateGroupSettings(groupId, { welcomeText: text });
    reply('✅ Teks welcome berhasil diubah.');
  },

  leave: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');

    const mode = (args[0] || '').toLowerCase();
    if (mode !== 'on' && mode !== 'off') {
      return reply('Gunakan: /leave on  atau  /leave off');
    }

    updateGroupSettings(groupId, { leave: mode === 'on' });
    reply(`✅ Leave message di-${mode === 'on' ? 'aktifkan' : 'matikan'}.`);
  },

  setleave: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');

    const text = args.join(' ');
    if (!text) {
      return reply('Masukkan teks leave.\nContoh: /setleave @user telah meninggalkan grup.');
    }

    updateGroupSettings(groupId, { leaveText: text });
    reply('✅ Teks leave berhasil diubah.');
  },

  antilink: async (sock, msg, args, ctx) => {
    const { groupId, isAdmin, reply } = ctx;
    if (!isAdmin) return reply('❌ Khusus admin grup.');

    const mode = (args[0] || '').toLowerCase();
    if (mode !== 'on' && mode !== 'off') {
      return reply('Gunakan: /antilink on  atau  /antilink off');
    }

    updateGroupSettings(groupId, { antilink: mode === 'on' });
    reply(
      `✅ Antilink di-${mode === 'on' ? 'aktifkan' : 'matikan'}.${
        mode === 'on' ? '\nMember non-admin yang kirim link grup WA akan otomatis di-kick.' : ''
      }`
    );
  },

  settings: async (sock, msg, args, ctx) => {
    const { groupId, reply } = ctx;
    const settings = getGroupSettings(groupId);
    reply(
      `⚙️ *Setting Grup Ini*\n\n` +
        `Antilink: ${settings.antilink ? 'ON ✅' : 'OFF ❌'}\n` +
        `Welcome: ${settings.welcome ? 'ON ✅' : 'OFF ❌'}\n` +
        `Leave: ${settings.leave ? 'ON ✅' : 'OFF ❌'}`
    );
  },
};
