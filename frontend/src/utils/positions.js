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

export const modalityLabels = {
  futsal: 'Futsal',
  society: 'Society',
  campo: 'Campo'
};
