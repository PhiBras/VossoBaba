export function normalizeCpf(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function isValidCpf(value) {
  const cpf = normalizeCpf(value);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;

  for (let offset = 0; offset < 2; offset++) {
    let sum = 0;
    const digitsToCheck = 9 + offset;
    for (let index = 0; index < digitsToCheck; index++) {
      sum += Number(cpf[index]) * (digitsToCheck + 1 - index);
    }
    const remainder = (sum * 10) % 11;
    const digit = remainder === 10 ? 0 : remainder;
    if (digit !== Number(cpf[digitsToCheck])) return false;
  }
  return true;
}

export function maskCpf(value) {
  const cpf = normalizeCpf(value);
  if (cpf.length !== 11) return '';
  return `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
}
