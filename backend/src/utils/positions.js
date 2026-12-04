export const positionsByModality = Object.freeze({
  futsal: Object.freeze(['Goleiro', 'Fixo', 'Ala', 'Pivô']),
  society: Object.freeze(['Goleiro', 'Zagueiro', 'Lateral', 'Meia', 'Atacante']),
  campo: Object.freeze(['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meia', 'Ponta', 'Atacante'])
});

export const legacyPositions = Object.freeze([
  'Meia-Atacante',
  'Zagueiro / Fixo',
  'Atacante / Pivô'
]);

export const allPositions = Object.freeze([
  ...new Set([...Object.values(positionsByModality).flat(), ...legacyPositions])
]);

export function positionsForModality(modality) {
  return positionsByModality[modality] || [];
}

export function isValidPosition(position) {
  return allPositions.includes(position);
}

export function isPositionForModality(position, modality) {
  return positionsForModality(modality).includes(position) || legacyPositions.includes(position);
}
