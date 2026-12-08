const activePlayerStatuses = ['pendente_pagamento', 'confirmado', 'lista_espera', 'presente', 'furo'];

export function filterMyMatchRows(rows, userId) {
  return rows
    .map((match) => {
      const isOrganizer = match.organizer_id === userId;
      const player = (match.match_players || []).find((item) =>
        item.user_id === userId && (
          activePlayerStatuses.includes(item.status) ||
          (match.status === 'cancelado' && item.status === 'cancelado')
        ));
      if (!isOrganizer && !player) return null;
      return { ...match, myStatus: isOrganizer ? 'organizador' : player.status };
    })
    .filter(Boolean);
}
