function hashSeed(seed) {
  let hash = 2166136261;
  for (const character of String(seed)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed) {
  let state = hashSeed(seed);
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function comparePlayers(a, b) {
  return Number(b.fair_play_avg || 0) - Number(a.fair_play_avg || 0) ||
    Number(b.engagement_points || 0) - Number(a.engagement_points || 0) ||
    a.seedOrder - b.seedOrder ||
    String(a.id).localeCompare(String(b.id));
}

function score(players) {
  return Number(players.reduce((total, player) => total + Number(player.fair_play_avg || 0), 0).toFixed(2));
}

export function drawBalancedTeams(players, seed) {
  const random = seededRandom(seed);
  const orderedPlayers = players.map((player) => ({ ...player, seedOrder: random() }));
  const teams = { verde: [], preto: [] };
  let nextTeam = random() < 0.5 ? 'verde' : 'preto';

  const assignBalanced = (player, preferredTeam) => {
    const team = preferredTeam ||
      (teams.verde.length < teams.preto.length ? 'verde'
        : teams.preto.length < teams.verde.length ? 'preto'
          : nextTeam);
    teams[team].push(player);
    nextTeam = team === 'verde' ? 'preto' : 'verde';
  };

  const goalkeepers = orderedPlayers.filter((player) => player.position === 'Goleiro').sort(comparePlayers);
  let remaining = orderedPlayers.filter((player) => player.position !== 'Goleiro');
  if (goalkeepers.length === 1) {
    assignBalanced(goalkeepers[0], 'verde');
    const defenders = remaining.filter((player) =>
      ['Zagueiro / Fixo', 'Zagueiro', 'Fixo'].includes(player.position)).sort(comparePlayers);
    const lineKeeper = defenders[0];
    if (lineKeeper) {
      teams.preto.push({ ...lineKeeper, is_goalkeeper_line: true });
      remaining = remaining.filter((player) => player.id !== lineKeeper.id);
    }
  } else {
    for (const goalkeeper of goalkeepers) assignBalanced(goalkeeper);
  }

  const positions = [...new Set(remaining.map((player) => player.position))].sort();
  for (const position of positions) {
    const group = remaining.filter((player) => player.position === position).sort(comparePlayers);
    for (const player of group) assignBalanced(player);
  }

  return {
    seed: String(seed),
    teams: {
      verde: { players: teams.verde, fair_play_sum: score(teams.verde) },
      preto: { players: teams.preto, fair_play_sum: score(teams.preto) }
    }
  };
}
