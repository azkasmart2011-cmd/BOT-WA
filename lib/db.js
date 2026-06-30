const fs = require('fs-extra');
const path = require('path');

const DB_FILE = path.join(__dirname, '..', 'data', 'groups.json');

// Setting default untuk grup baru yang belum pernah diset
const DEFAULT_SETTINGS = {
  antilink: false,
  welcome: true,
  leave: true,
  welcomeText: 'Selamat datang @user di @group! 🎉\nBaca dulu peraturan grup ya.',
  leaveText: '@user telah keluar dari grup. 👋',
};

function loadDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.ensureFileSync(DB_FILE);
      fs.writeJsonSync(DB_FILE, {});
      return {};
    }
    return fs.readJsonSync(DB_FILE);
  } catch (err) {
    console.error('Gagal membaca database, membuat baru:', err.message);
    return {};
  }
}

function saveDB(data) {
  fs.writeJsonSync(DB_FILE, data, { spaces: 2 });
}

// Mengambil setting grup, otomatis isi default kalau belum ada
function getGroupSettings(groupId) {
  const db = loadDB();
  if (!db[groupId]) {
    db[groupId] = { ...DEFAULT_SETTINGS };
    saveDB(db);
  }
  // Gabungkan dengan default supaya field baru tetap ada walau db lama
  return { ...DEFAULT_SETTINGS, ...db[groupId] };
}

// Update sebagian setting grup (partial update)
function updateGroupSettings(groupId, partialSettings) {
  const db = loadDB();
  const current = db[groupId] || { ...DEFAULT_SETTINGS };
  db[groupId] = { ...current, ...partialSettings };
  saveDB(db);
  return db[groupId];
}

module.exports = { getGroupSettings, updateGroupSettings };
