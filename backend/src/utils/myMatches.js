const activePlayerStatuses = ['pendente_pagamento', 'confirmado', 'lista_espera', 'presente', 'furo'];

export function filterMyMatchRows(rows, userId) {
  return rows
    .filter((match) => match.status !== 'cancelado')
    .map((match) => {
      const isOrganizer = match.organizer_id === userId;
      const player = (match.match_players || []).find((item) =>
        item.user_id === userId && activePlayerStatuses.includes(item.status));
      if (!isOrganizer && !player) return null;
      return { ...match, myStatus: isOrganizer ? 'organizador' : player.status };
    })
    .filter(Boolean);
}
