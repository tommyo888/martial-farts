// Leaderboard — tracks top 3 total wins and top 3 fastest KOs in localStorage

const STORAGE_KEY = 'martialfarts_leaderboard';

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { wins: [], fastKOs: [] };
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Record a win. fightDurationMs = time from fight start to KO.
export function recordWin(playerName, fightDurationMs) {
  const data = loadData();

  // --- Total Wins ---
  let entry = data.wins.find(e => e.name === playerName);
  if (entry) {
    entry.count++;
  } else {
    data.wins.push({ name: playerName, count: 1 });
  }
  // Sort descending by count, keep top 3
  data.wins.sort((a, b) => b.count - a.count);
  data.wins = data.wins.slice(0, 3);

  // --- Fastest KO ---
  const seconds = Math.round(fightDurationMs / 100) / 10; // one decimal
  data.fastKOs.push({ name: playerName, time: seconds });
  // Sort ascending by time, keep top 3
  data.fastKOs.sort((a, b) => a.time - b.time);
  data.fastKOs = data.fastKOs.slice(0, 3);

  saveData(data);
  return data;
}

export function getLeaderboard() {
  return loadData();
}

// Render the leaderboard as Phaser text objects in a scene
export function showLeaderboard(scene, x, y) {
  const data = loadData();
  const depth = 35;

  // Background panel
  const panel = scene.add.rectangle(x, y, 260, 140, 0x000000, 0.75)
    .setDepth(depth).setOrigin(0.5, 0);
  panel.setStrokeStyle(1, 0xf1c40f, 0.5);

  const title = scene.add.text(x, y + 8, 'LEADERBOARD', {
    fontSize: '12px', fontFamily: 'monospace', color: '#f1c40f', fontStyle: 'bold',
  }).setOrigin(0.5, 0).setDepth(depth + 1);

  // Left column: Top Wins
  const winsHeader = scene.add.text(x - 60, y + 28, 'TOP WINS', {
    fontSize: '9px', fontFamily: 'monospace', color: '#aaa',
  }).setOrigin(0.5, 0).setDepth(depth + 1);

  const winsTexts = [];
  for (let i = 0; i < 3; i++) {
    const e = data.wins[i];
    const txt = e ? `${i + 1}. ${e.name.slice(0, 8)} - ${e.count}` : `${i + 1}. ---`;
    const t = scene.add.text(x - 60, y + 44 + i * 16, txt, {
      fontSize: '9px', fontFamily: 'monospace',
      color: i === 0 ? '#f1c40f' : '#ccc',
    }).setOrigin(0.5, 0).setDepth(depth + 1);
    winsTexts.push(t);
  }

  // Right column: Fastest KOs
  const koHeader = scene.add.text(x + 60, y + 28, 'FASTEST KO', {
    fontSize: '9px', fontFamily: 'monospace', color: '#aaa',
  }).setOrigin(0.5, 0).setDepth(depth + 1);

  const koTexts = [];
  for (let i = 0; i < 3; i++) {
    const e = data.fastKOs[i];
    const txt = e ? `${i + 1}. ${e.name.slice(0, 8)} - ${e.time}s` : `${i + 1}. ---`;
    const t = scene.add.text(x + 60, y + 44 + i * 16, txt, {
      fontSize: '9px', fontFamily: 'monospace',
      color: i === 0 ? '#f1c40f' : '#ccc',
    }).setOrigin(0.5, 0).setDepth(depth + 1);
    koTexts.push(t);
  }

  // Return all created objects so they can be cleaned up
  return [panel, title, winsHeader, ...winsTexts, koHeader, ...koTexts];
}
