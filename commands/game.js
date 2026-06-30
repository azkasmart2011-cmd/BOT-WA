// Menyimpan game yang sedang berjalan per grup: { [groupId]: { answer, expireAt } }
const activeGames = new Map();

const TRIVIA_LIST = [
  { question: 'Ibu kota Indonesia?', answer: 'jakarta' },
  { question: 'Planet terdekat dengan matahari?', answer: 'merkurius' },
  { question: 'Hewan apa yang dijuluki raja hutan?', answer: 'singa' },
  { question: 'Berapa jumlah provinsi di Indonesia? (angka)', answer: '38' },
  { question: 'Bahasa pemrograman yang dipakai bot ini?', answer: 'javascript' },
];

function generateMathQuestion() {
  const a = Math.floor(Math.random() * 50) + 1;
  const b = Math.floor(Math.random() * 50) + 1;
  const ops = ['+', '-', '*'];
  const op = ops[Math.floor(Math.random() * ops.length)];

  let answer;
  if (op === '+') answer = a + b;
  else if (op === '-') answer = a - b;
  else answer = a * b;

  return { question: `${a} ${op} ${b} = ?`, answer: String(answer) };
}

module.exports = {
  math: async (sock, msg, args, ctx) => {
    const { groupId, reply } = ctx;

    if (activeGames.has(groupId)) {
      return reply('Masih ada game yang berjalan di grup ini. Jawab dulu atau tunggu waktunya habis.');
    }

    const { question, answer } = generateMathQuestion();
    activeGames.set(groupId, { answer, type: 'math', expireAt: Date.now() + 30000 });

    reply(`🧮 *Kuis Matematika*\n\n${question}\n\n⏱️ Waktu: 30 detik. Jawab langsung di chat (tanpa command).`);

    setTimeout(() => {
      const game = activeGames.get(groupId);
      if (game && game.answer === answer) {
        activeGames.delete(groupId);
        sock.sendMessage(groupId, { text: `⏰ Waktu habis! Jawaban yang benar: ${answer}` });
      }
    }, 30000);
  },

  quiz: async (sock, msg, args, ctx) => {
    const { groupId, reply } = ctx;

    if (activeGames.has(groupId)) {
      return reply('Masih ada game yang berjalan di grup ini. Jawab dulu atau tunggu waktunya habis.');
    }

    const trivia = TRIVIA_LIST[Math.floor(Math.random() * TRIVIA_LIST.length)];
    activeGames.set(groupId, { answer: trivia.answer, type: 'quiz', expireAt: Date.now() + 30000 });

    reply(`❓ *Tebak-tebakan*\n\n${trivia.question}\n\n⏱️ Waktu: 30 detik. Jawab langsung di chat.`);

    setTimeout(() => {
      const game = activeGames.get(groupId);
      if (game && game.answer === trivia.answer) {
        activeGames.delete(groupId);
        sock.sendMessage(groupId, { text: `⏰ Waktu habis! Jawaban yang benar: ${trivia.answer}` });
      }
    }, 30000);
  },

  // Dipanggil dari index.js setiap ada pesan baru (bukan command) untuk cek jawaban game
  checkAnswer: async (sock, groupId, senderName, text) => {
    const game = activeGames.get(groupId);
    if (!game) return false;

    const normalized = text.trim().toLowerCase();
    if (normalized === game.answer.toLowerCase()) {
      activeGames.delete(groupId);
      await sock.sendMessage(groupId, { text: `🎉 Benar! Selamat ${senderName}!` });
      return true;
    }
    return false;
  },
};
