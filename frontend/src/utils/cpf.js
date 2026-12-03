export function normalizeCpf(value) {
  return String(value || '').replace(/\D/g, '');
}

export function maskCpfInput(value) {
  let cpf = normalizeCpf(value).slice(0, 11);
  if (cpf.length > 9) return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
  if (cpf.length > 6) return cpf.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
  if (cpf.length > 3) return cpf.replace(/(\d{3})(\d{1,3})/, '$1.$2');
  return cpf;
}

export function isValidCpf(value) {
  const cpf = normalizeCpf(value);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  for (let offset = 0; offset < 2; offset++) {
    let sum = 0;
    const digits = 9 + offset;
    for (let index = 0; index < digits; index++) sum += Number(cpf[index]) * (digits + 1 - index);
    const remainder = (sum * 10) % 11;
    const digit = remainder === 10 ? 0 : remainder;
    if (digit !== Number(cpf[digits])) return false;
  }
  return true;
}
