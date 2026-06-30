const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const pino = require('pino');

// --- DATABASE & CONFIG ---
function getDB() {
    try { 
        const raw = fs.readFileSync('data.json', 'utf8');
        const parsed = JSON.parse(raw);
        if (!parsed.settings) parsed.settings = {};
        return parsed;
    } catch { 
        const d = { users: [], settings: {} }; 
        fs.writeFileSync('data.json', JSON.stringify(d)); 
        return d; 
    }
}
function saveDB(data) { fs.writeFileSync('data.json', JSON.stringify(data, null, 2)); }

const LINK_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9.-]+\.(com|net|org|id|xyz|io|co|me)[^\s]*)/i;

// --- VALIDASI USER ---
function validateUser(senderJid) {
    const db = getDB();
    const user = db.users.find(u => u.whatsapp === senderJid);
    if (!user) return { valid: false, msg: '🔑 Kamu belum mengaktifkan key!\nGunakan: /key<ID_KEY>\n\nContoh: /keyID-A1B2C3D4' };
    if (user.banned) return { valid: false, msg: '⛔ Akunmu telah diblokir oleh Admin.' };
    if (user.expired && user.expired !== 4102444800) {
        if (Math.floor(Date.now() / 1000) > user.expired) {
            return { valid: false, msg: '⏳ Key kamu sudah expired!\nHubungi Admin untuk perpanjang.' };
        }
    }
    return { valid: true, user };
}

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session_wa');
    const sock = makeWASocket({ printQRInTerminal: true, auth: state, logger: pino({ level: 'silent' }) });
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) { console.log('\n📱 SCAN QR CODE:'); qrcode.generate(qr, { small: true }); }
        if (connection === 'close') {
            if (lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut) startBot();
        } else if (connection === 'open') { console.log('✅ Bot WhatsApp BERHASIL TERHUBUNG!'); }
    });

    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;
        
        const from = msg.key.remoteJid;
        const body = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
        const text = body.trim().toLowerCase();
        const sender = msg.key.participant || msg.key.remoteJid;
        const isGroup = from.endsWith('@g.us');

        // 1. HANDLE /KEY
        if (text.startsWith('/key') || text.startsWith('.key')) {
            let keyInput = body.replace(/^\/key|^\.key/i, '').trim().toUpperCase();
            if (!keyInput) return await sock.sendMessage(from, { 
                text: '🔑 Masukkan key kamu!\nFormat: /key<ID_KEY>\n\nContoh: /keyID-A1B2C3D4' 
            });

            const db = getDB();
            const user = db.users.find(u => u.id === keyInput);
            if (!user) return await sock.sendMessage(from, { text: `🚫 Key *${keyInput}* tidak ditemukan!\nPastikan key yang kamu masukkan benar.` });
            if (user.banned) return await sock.sendMessage(from, { text: '⛔ Key ini telah diblokir oleh Admin.' });

            if (user.whatsapp && user.whatsapp !== sender) {
                return await sock.sendMessage(from, { text: '🔒 Key ini sudah terdaftar di akun lain!\nHubungi Admin jika ada masalah.' });
            }

            if (user.whatsapp && user.whatsapp === sender) {
                const expiredText = user.expired === 4102444800 ? 'Selamanya' : new Date(user.expired * 1000).toLocaleDateString('id-ID');
                return await sock.sendMessage(from, { 
                    text: `✅ Key kamu masih aktif!\n\n🆔 ID: ${user.id}\n👤 Role: ${user.role.toUpperCase()}\n📅 Expired: ${expiredText}\n\nKetik .menu untuk melihat fitur.` 
                });
            }

            user.whatsapp = sender;
            user.lastActive = new Date().toISOString();
            saveDB(db);

            const expiredText = user.expired === 4102444800 ? 'Selamanya' : new Date(user.expired * 1000).toLocaleDateString('id-ID');
            return await sock.sendMessage(from, { 
                text: `🎉 Selamat! Key berhasil diaktifkan!\n\n🆔 ID: ${user.id}\n👤 Role: ${user.role.toUpperCase()}\n📅 Expired: ${expiredText}\n\nKetik .menu untuk melihat fitur yang tersedia.` 
            });
        }

        // 2. GATEKEEPER
        if (text.startsWith('.') || text.startsWith('/')) {
            const validation = validateUser(sender);
            if (!validation.valid) return await sock.sendMessage(from, { text: validation.msg });

            // MENU
            if (text === '.menu' || text === '/menu') {
                const menuText = `───「 *Fann bot* 」
│ ◦ _Nama_: \`Fann bot\`
│ ◦ _Versi_: \`BETA\`
│ ◦ _Prefix_: \`. \`
│ ◦ _pembuat_: \`Fann\`
│ ◦ _Total Fitur_: \`17\`
│ ◦ _Total Kategori_: \`1\`
│ ◦ _Library_: \`Baileys\`
╰──────────────

FITUR ADMIN 🛡️
• .setname
• .setdesc
• .antilink on/off
• .kick @tag/nomor
• .promote @tag/nomor
• .demote @tag/nomor
• .antitagstatus on/off
• .tagall
• .hidetag
• .open
• .close
• .gcinfo
• .linkgb
• .resetlinkgb
• .welcome on/off
• .goodbye on/off`;
                return await sock.sendMessage(from, { text: menuText });
            }

            // SETNAME
            if (text.startsWith('.setname ') || text.startsWith('/setname ')) {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const newName = body.substring(body.indexOf(' ') + 1).trim();
                if (!newName) return await sock.sendMessage(from, { text: '❌ Gunakan: .setname <nama>' });
                try {
                    await sock.groupUpdateSubject(from, newName);
                    await sock.sendMessage(from, { text: `✅ Nama grup diubah ke: *${newName}*` });
                } catch { await sock.sendMessage(from, { text: '❌ Gagal. Pastikan bot admin grup!' }); }
            }

            // SETDESC
            if (text.startsWith('.setdesc ') || text.startsWith('/setdesc ')) {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const newDesc = body.substring(body.indexOf(' ') + 1).trim();
                if (!newDesc) return await sock.sendMessage(from, { text: '❌ Gunakan: .setdesc <deskripsi>' });
                try {
                    await sock.groupUpdateDescription(from, newDesc);
                    await sock.sendMessage(from, { text: `✅ Deskripsi grup berhasil diubah.` });
                } catch { await sock.sendMessage(from, { text: '❌ Gagal. Pastikan bot admin grup!' }); }
            }

            // ANTILINK ON/OFF
            if (text === '.antilink on' || text === '/antilink on') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const db = getDB();
                if (!db.settings[from]) db.settings[from] = {};
                db.settings[from].antilink = true;
                saveDB(db);
                return await sock.sendMessage(from, { text: '🛡️ Anti Link diaktifkan!\nSemua pesan mengandung link akan otomatis dihapus.' });
            }

            if (text === '.antilink off' || text === '/antilink off') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const db = getDB();
                if (!db.settings[from]) db.settings[from] = {};
                db.settings[from].antilink = false;
                saveDB(db);
                return await sock.sendMessage(from, { text: '🔓 Anti Link dimatikan.' });
            }

            // ANTITAGSTATUS ON/OFF
            if (text === '.antitagstatus on' || text === '/antitagstatus on') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const groupMetadata = await sock.groupMetadata(from);
                const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                const db = getDB();
                if (!db.settings[from]) db.settings[from] = {};
                db.settings[from].antitagstatus = true;
                saveDB(db);
                return await sock.sendMessage(from, { text: '✅ Anti tag status WA telah *diaktifkan*!' });
            }

            if (text === '.antitagstatus off' || text === '/antitagstatus off') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const groupMetadata = await sock.groupMetadata(from);
                const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                const db = getDB();
                if (!db.settings[from]) db.settings[from] = {};
                db.settings[from].antitagstatus = false;
                saveDB(db);
                return await sock.sendMessage(from, { text: '✅ Anti tag status WA telah *dinonaktifkan*!' });
            }
            // WELCOME ON/OFF
            if (text === '.welcome on' || text === '/welcome on') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const groupMetadata = await sock.groupMetadata(from);
                const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                const db = getDB();
                if (!db.settings[from]) db.settings[from] = {};
                db.settings[from].welcome = true;
                saveDB(db);
                return await sock.sendMessage(from, { text: '✅ Pesan sambutan *diaktifkan*!' });
            }

            if (text === '.welcome off' || text === '/welcome off') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const groupMetadata = await sock.groupMetadata(from);
                const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                const db = getDB();
                if (!db.settings[from]) db.settings[from] = {};
                db.settings[from].welcome = false;
                saveDB(db);
                return await sock.sendMessage(from, { text: '✅ Pesan sambutan *dinonaktifkan*!' });
            }

            // GOODBYE ON/OFF
            if (text === '.goodbye on' || text === '/goodbye on') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const groupMetadata = await sock.groupMetadata(from);
                const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                const db = getDB();
                if (!db.settings[from]) db.settings[from] = {};
                db.settings[from].goodbye = true;
                saveDB(db);
                return await sock.sendMessage(from, { text: '✅ Pesan perpisahan *diaktifkan*!' });
            }

            if (text === '.goodbye off' || text === '/goodbye off') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                const groupMetadata = await sock.groupMetadata(from);
                const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                const db = getDB();
                if (!db.settings[from]) db.settings[from] = {};
                db.settings[from].goodbye = false;
                saveDB(db);
                return await sock.sendMessage(from, { text: '✅ Pesan perpisahan *dinonaktifkan*!' });
            }

            // KICK
            if (text.startsWith('.kick ') || text.startsWith('/kick ')) {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });

                    let targetNumber;
                    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
                    if (mentioned && mentioned.length > 0) {
                        targetNumber = mentioned[0];
                    } else {
                        let rawInput = body.substring(body.indexOf(' ') + 1).trim();
                        let searchQuery = rawInput.replace(/@/g, '').trim().toLowerCase();
                        if (!searchQuery) return await sock.sendMessage(from, { text: '❌ Tag orangnya atau tulis nomornya!\nContoh: .kick @nama' });
                        const found = groupMetadata.participants.find(p =>
                            p.id.includes(searchQuery) ||
                            (p.notify && p.notify.toLowerCase().includes(searchQuery)) ||
                            (p.name && p.name.toLowerCase().includes(searchQuery))
                        );
                        if (!found) return await sock.sendMessage(from, { text: '❌ Tidak menemukan di grup ini.' });
                        targetNumber = found.id;
                    }

                    const targetParticipant = groupMetadata.participants.find(p => p.id === targetNumber);
                    if (!targetParticipant) return await sock.sendMessage(from, { text: '❌ Orang tersebut tidak ada di grup ini.' });
                    if (targetNumber === sock.user.id) return await sock.sendMessage(from, { text: '❌ Tidak bisa kick bot sendiri!' });
                    if (targetNumber === sender) return await sock.sendMessage(from, { text: '❌ Tidak bisa kick diri sendiri!' });
                    if (targetParticipant.admin === 'superadmin') return await sock.sendMessage(from, { text: '❌ Tidak bisa kick Owner grup!' });
                    if (targetParticipant.admin === 'admin') return await sock.sendMessage(from, { text: '❌ Tidak bisa kick sesama admin!' });

                    await sock.sendMessage(from, {
                        text: `✅ *@${targetNumber.split('@')[0]}* telah dikeluarkan dari grup! 👢`,
                        mentions: [targetNumber]
                    });
                    await sock.groupParticipantsUpdate(from, [targetNumber], 'remove');
                } catch (err) {
                    console.error('Error kick:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal kick. Pastikan bot adalah Super Admin grup!' });
                }
            }

            // PROMOTE
            if (text.startsWith('.promote ') || text.startsWith('/promote ')) {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });

                    let targetNumber;
                    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
                    if (mentioned && mentioned.length > 0) {
                        targetNumber = mentioned[0];
                    } else {
                        let rawInput = body.substring(body.indexOf(' ') + 1).trim();
                        let searchQuery = rawInput.replace(/@/g, '').trim().toLowerCase();
                        if (!searchQuery) return await sock.sendMessage(from, { text: '❌ Tag orangnya atau tulis nomornya!\nContoh: .promote @nama' });
                        const found = groupMetadata.participants.find(p =>
                            p.id.includes(searchQuery) ||
                            (p.notify && p.notify.toLowerCase().includes(searchQuery)) ||
                            (p.name && p.name.toLowerCase().includes(searchQuery))
                        );
                        if (!found) return await sock.sendMessage(from, { text: '❌ Tidak menemukan di grup ini.' });
                        targetNumber = found.id;
                    }

                    const targetParticipant = groupMetadata.participants.find(p => p.id === targetNumber);
                    if (!targetParticipant) return await sock.sendMessage(from, { text: '❌ Orang tersebut tidak ada di grup ini.' });
                    if (targetNumber === sock.user.id) return await sock.sendMessage(from, { text: '❌ Tidak bisa promote bot sendiri!' });
                    if (targetNumber === sender) return await sock.sendMessage(from, { text: '❌ Tidak bisa promote diri sendiri!' });
                    if (targetParticipant.admin === 'admin' || targetParticipant.admin === 'superadmin') return await sock.sendMessage(from, { text: '⚠️ Orang tersebut sudah admin.' });

                    await sock.groupParticipantsUpdate(from, [targetNumber], 'promote');
                    await sock.sendMessage(from, {
                        text: `✅ *@${targetNumber.split('@')[0]}* berhasil dijadikan Admin Grup! 👑`,
                        mentions: [targetNumber]
                    });
                } catch (err) {
                    console.error('Error promote:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal promote. Pastikan bot adalah Super Admin!' });
                }
            }

            // DEMOTE
            if (text.startsWith('.demote ') || text.startsWith('/demote ')) {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });

                    let targetNumber;
                    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
                    if (mentioned && mentioned.length > 0) {
                        targetNumber = mentioned[0];
                    } else {
                        let rawInput = body.substring(body.indexOf(' ') + 1).trim();
                        let searchQuery = rawInput.replace(/@/g, '').trim().toLowerCase();
                        if (!searchQuery) return await sock.sendMessage(from, { text: '❌ Tag orangnya atau tulis nomornya!\nContoh: .demote @nama' });
                        const found = groupMetadata.participants.find(p =>
                            p.id.includes(searchQuery) ||
                            (p.notify && p.notify.toLowerCase().includes(searchQuery)) ||
                            (p.name && p.name.toLowerCase().includes(searchQuery))
                        );
                        if (!found) return await sock.sendMessage(from, { text: '❌ Tidak menemukan di grup ini.' });
                        targetNumber = found.id;
                    }

                    const targetParticipant = groupMetadata.participants.find(p => p.id === targetNumber);
                    if (!targetParticipant) return await sock.sendMessage(from, { text: '❌ Orang tersebut tidak ada di grup ini.' });
                    if (targetNumber === sock.user.id) return await sock.sendMessage(from, { text: '❌ Tidak bisa demote bot sendiri!' });
                    if (targetNumber === sender) return await sock.sendMessage(from, { text: '❌ Tidak bisa demote diri sendiri!' });
                    if (targetParticipant.admin === 'superadmin') return await sock.sendMessage(from, { text: '❌ Tidak bisa demote Owner grup!' });
                    if (!targetParticipant.admin) return await sock.sendMessage(from, { text: '⚠️ Orang tersebut bukan admin.' });

                    await sock.groupParticipantsUpdate(from, [targetNumber], 'demote');
                    await sock.sendMessage(from, {
                        text: `✅ *@${targetNumber.split('@')[0]}* berhasil diturunkan jabatannya.`,
                        mentions: [targetNumber]
                    });
                } catch (err) {
                    console.error('Error demote:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal demote. Pastikan bot adalah Super Admin!' });
                }
            }

            // TAGALL
            if (text.startsWith('.tagall') || text.startsWith('/tagall')) {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });

                    const members = groupMetadata.participants.map(p => p.id);
                    let customMsg = body.substring(body.indexOf(' ') + 1).trim();
                    if (!customMsg || customMsg === '.tagall' || customMsg === '/tagall') {
                        customMsg = '📢 Perhatian semua anggota grup!';
                    }

                    let tagText = customMsg + '\n\n';
                    members.forEach(m => { tagText += `@${m.split('@')[0]}\n`; });

                    await sock.sendMessage(from, { text: tagText, mentions: members });
                } catch (err) {
                    console.error('Error tagall:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal tagall!' });
                }
            }
// HIDETAG
            if (text.startsWith('.hidetag') || text.startsWith('/hidetag')) {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });

                    const members = groupMetadata.participants.map(p => p.id);
                    let customMsg = body.substring(body.indexOf(' ') + 1).trim();
                    if (!customMsg || customMsg === '.hidetag' || customMsg === '/hidetag') {
                        customMsg = '📢 Perhatian semua anggota grup!';
                    }

                    await sock.sendMessage(from, { text: customMsg, mentions: members });
                } catch (err) {
                    console.error('Error hidetag:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal hidetag!' });
                }
            }

            // OPEN
            if (text === '.open' || text === '/open') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                    await sock.groupSettingUpdate(from, 'not_announcement');
                    await sock.sendMessage(from, { text: '🔓 Grup telah *dibuka*! Semua anggota bisa mengirim pesan.' });
                } catch (err) {
                    console.error('Error open:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal membuka grup!' });
                }
            }

            // CLOSE
            if (text === '.close' || text === '/close') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                    await sock.groupSettingUpdate(from, 'announcement');
                    await sock.sendMessage(from, { text: '🔒 Grup telah *ditutup*! Hanya admin yang bisa mengirim pesan.' });
                } catch (err) {
                    console.error('Error close:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal menutup grup!' });
                }
            }

            // GCINFO
            if (text === '.gcinfo' || text === '/gcinfo') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const totalMember = groupMetadata.participants.length;
                    const totalAdmin = groupMetadata.participants.filter(p => p.admin).length;
                    const createdAt = new Date(groupMetadata.creation * 1000).toLocaleDateString('id-ID');
                    const infoText = `📋 *Info Grup*\n\n` +
                        `📌 Nama: ${groupMetadata.subject}\n` +
                        `📝 Deskripsi: ${groupMetadata.desc || 'Tidak ada'}\n` +
                        `👥 Total Member: ${totalMember}\n` +
                        `👮 Total Admin: ${totalAdmin}\n` +
                        `📅 Dibuat: ${createdAt}`;
                    await sock.sendMessage(from, { text: infoText });
                } catch (err) {
                    console.error('Error gcinfo:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal mengambil info grup!' });
                }
            }

            // LINKGB
            if (text === '.linkgb' || text === '/linkgb') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                    const code = await sock.groupInviteCode(from);
                    await sock.sendMessage(from, { text: `🔗 Link Grup:\nhttps://chat.whatsapp.com/${code}` });
                } catch (err) {
                    console.error('Error linkgb:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal mengambil link grup!' });
                }
            }

            // RESETLINKGB
            if (text === '.resetlinkgb' || text === '/resetlinkgb') {
                if (!isGroup) return await sock.sendMessage(from, { text: '❌ Hanya bisa di grup!' });
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (!senderParticipant?.admin) return await sock.sendMessage(from, { text: '❌ Kamu bukan admin grup!' });
                    await sock.groupRevokeInvite(from);
                    const newCode = await sock.groupInviteCode(from);
                    await sock.sendMessage(from, { 
                        text: `✅ Link grup berhasil direset!\n\n🔗 Link Baru:\nhttps://chat.whatsapp.com/${newCode}` 
                    });
                } catch (err) {
                    console.error('Error resetlinkgb:', err);
                    await sock.sendMessage(from, { text: '❌ Gagal reset link grup!' });
                }
            }

        } // END GATEKEEPER

        // ===== LISTENER ANTI LINK =====
        if (isGroup) {
            const db = getDB();
            const isAntilinkOn = db.settings?.[from]?.antilink === true;
            if (isAntilinkOn && LINK_REGEX.test(body)) {
                try {
                    const groupMetadata = await sock.groupMetadata(from);
                    const botParticipant = groupMetadata.participants.find(p => p.id === sock.user.id);
                    const senderParticipant = groupMetadata.participants.find(p => p.id === sender);
                    if (senderParticipant?.admin) return;
                    if (!botParticipant?.admin) return;
                    await sock.sendMessage(from, {
                        delete: {
                            remoteJid: from,
                            fromMe: false,
                            id: msg.key.id,
                            participant: msg.key.participant
                        }
                    });
                    await sock.sendMessage(from, {
                        text: `⚠️ *@${sender.split('@')[0]}* dilarang mengirim link di grup ini!`,
                        mentions: [sender]
                    });
                } catch (err) {
                    console.error('Error anti link:', err);
                }
            }
        }

        // ===== LISTENER ANTI TAG STATUS =====
        if (isGroup) {
            const db = getDB();
            const isAntiTagStatusOn = db.settings?.[from]?.antitagstatus === true;
            if (isAntiTagStatusOn) {
                const isStatusTag =
                    msg.message?.extendedTextMessage?.contextInfo?.remoteJid === 'status@broadcast' ||
                    msg.message?.imageMessage?.contextInfo?.remoteJid === 'status@broadcast' ||
                    msg.message?.videoMessage?.contextInfo?.remoteJid === 'status@broadcast' ||
                    msg.message?.stickerMessage?.contextInfo?.remoteJid === 'status@broadcast';
                if (isStatusTag) {
                    try {
                        const groupMetadata = await sock.groupMetadata(from);
                        const botParticipant = groupMetadata.participants.find(p => p.id === sock.user.id);
                        if (!botParticipant?.admin) return;
                        await sock.sendMessage(from, {
                            delete: {
                                remoteJid: from,
                                fromMe: false,
                                id: msg.key.id,
                                participant: msg.key.participant
                            }
                        });
                        await sock.sendMessage(from, {
                            text: `⚠️ *@${sender.split('@')[0]}* dilarang tag status WA di grup ini!`,
                            mentions: [sender]
                        });
                    } catch (err) {
                        console.error('Error anti tag status:', err);
                    }
                }
            }
        }

    }); // END messages.upsert

    // ===== LISTENER WELCOME & GOODBYE =====
    sock.ev.on('group-participants.update', async (update) => {
        const { id, participants, action } = update;
        const db = getDB();

        if (action === 'add') {
            if (db.settings?.[id]?.welcome !== true) return;
            for (const participant of participants) {
                await sock.sendMessage(id, {
                    text: `👋 Selamat datang *@${participant.split('@')[0]}* di grup ini!\nSemoga betah ya 😊`,
                    mentions: [participant]
                });
            }
        }

        if (action === 'remove') {
            if (db.settings?.[id]?.goodbye !== true) return;
            for (const participant of participants) {
                await sock.sendMessage(id, {
                    text: `👋 Sampai jumpa *@${participant.split('@')[0]}*!\nSemoga sukses selalu 🙏`,
                    mentions: [participant]
                });
            }
        }
    });

} // END startBot

startBot();
