import assert from 'node:assert/strict';
import test from 'node:test';
import { drawBalancedTeams } from './teamDraw.js';

const player = (id, position, fair_play_avg = 4, engagement_points = 0) => ({
  id, position, fair_play_avg, engagement_points
});

test('mantém o único goleiro no Verde e reserva o melhor zagueiro como goleiro de linha no Preto', () => {
  const result = drawBalancedTeams([
    player('gk', 'Goleiro'),
    player('best-defender', 'Zagueiro / Fixo', 5),
    player('other-defender', 'Zagueiro / Fixo', 3),
    player('mid', 'Meia-Atacante')
  ], 'one-goalkeeper');

  assert.equal(result.teams.verde.players.find((item) => item.id === 'gk')?.position, 'Goleiro');
  assert.equal(result.teams.preto.players.find((item) => item.id === 'best-defender')?.is_goalkeeper_line, true);
});

test('distribui jogadores sem goleiros entre os dois times', () => {
  const result = drawBalancedTeams([
    player('a', 'Meia'), player('b', 'Atacante'),
    player('c', 'Zagueiro'), player('d', 'Ponta')
  ], 'no-goalkeepers');

  assert.equal(result.teams.verde.players.length, 2);
  assert.equal(result.teams.preto.players.length, 2);
  assert.equal([...result.teams.verde.players, ...result.teams.preto.players].length, 4);
});

test('mantém diferença máxima de um jogador em partidas com número ímpar e respeita a seed', () => {
  const players = [
    player('a', 'Meia'), player('b', 'Atacante'), player('c', 'Zagueiro'),
    player('d', 'Ponta'), player('e', 'Lateral')
  ];
  const first = drawBalancedTeams(players, 'odd');
  const repeat = drawBalancedTeams(players, 'odd');

  assert.equal(Math.abs(first.teams.verde.players.length - first.teams.preto.players.length), 1);
  assert.deepEqual(first, repeat);
});
