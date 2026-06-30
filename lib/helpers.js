const config = require('../config');

// Cek apakah JID adalah owner bot (berdasarkan config.ownerNumbers)
function isOwner(senderJid) {
  const number = senderJid.split('@')[0].split(':')[0];
  return config.ownerNumbers.includes(number);
}

// Cek apakah seseorang adalah admin di grup, berdasarkan groupMetadata
function isParticipantAdmin(groupMetadata, jid) {
  const participant = groupMetadata.participants.find((p) => p.id === jid);
  return !!participant && (participant.admin === 'admin' || participant.admin === 'superadmin');
}

// Ambil JID target dari mention (@user) atau dari pesan yang di-reply (quoted)
// Mengembalikan array JID (bisa lebih dari satu kalau mention banyak orang)
function getTargetJids(msg) {
  const contextInfo =
    msg.message?.extendedTextMessage?.contextInfo ||
    msg.message?.imageMessage?.contextInfo ||
    {};

  const mentioned = contextInfo.mentionedJid || [];
  if (mentioned.length > 0) return mentioned;

  if (contextInfo.participant) return [contextInfo.participant];

  return [];
}

// Mengubah nomor mentah jadi JID WhatsApp, contoh: "628123" -> "628123@s.whatsapp.net"
function numberToJid(number) {
  const clean = number.replace(/[^0-9]/g, '');
  return `${clean}@s.whatsapp.net`;
}

// Ambil teks pesan dari berbagai tipe message Baileys
function getMessageText(msg) {
  return (
    msg.message?.conversation ||
    msg.message?.extendedTextMessage?.text ||
    msg.message?.imageMessage?.caption ||
    msg.message?.videoMessage?.caption ||
    ''
  );
}

module.exports = {
  isOwner,
  isParticipantAdmin,
  getTargetJids,
  numberToJid,
  getMessageText,
};
