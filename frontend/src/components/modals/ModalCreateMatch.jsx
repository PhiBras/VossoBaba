import { useEffect, useMemo, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { listVenues } from '../../services/venues.js';
import { createMatch } from '../../services/matches.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { formatBRL, maskBRLInput, parseBRLToCents } from '../../utils/money.js';
import { modalityLabels, positionsByModality } from '../../utils/positions.js';

const privacyOptions = [
  ['aberto', 'Aberto', 'Qualquer jogador pode se inscrever.'],
  ['nota_minima', 'Nota mínima', 'Exige uma nota Fair Play mínima.'],
  ['misto_feminino', 'Misto com mulheres', 'Aviso de composição mista; sem validação de gênero.'],
  ['somente_feminino', 'Somente feminino', 'Aviso para o grupo; sem validação de gênero.'],
  ['convidados', 'Somente convidados', 'A inscrição exige o código de convite.'],
  ['regras_proprias', 'Regras próprias', 'O jogador deve ler e aceitar suas regras.']
];

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateLimits() {
  const today = new Date();
  const nextYear = new Date(today);
  nextYear.setFullYear(today.getFullYear() + 1);
  return { min: localDateString(today), max: localDateString(nextYear) };
}

export default function ModalCreateMatch({ open, onClose, onCreate }) {
  const { showToast } = useToast();
  const [venues, setVenues] = useState([]);
  const [saving, setSaving] = useState(false);
  const [createdMatch, setCreatedMatch] = useState(null);
  const [form, setForm] = useState({
    title: '',
    venueId: '',
    modality: 'society',
    date: localDateString(new Date()),
    slotId: '',
    startsTime: '',
    endsTime: '',
    totalCost: '0,00',
    maxPlayers: 12,
    positions: {},
    privacy: 'aberto',
    minFairPlay: '4.5',
    customRules: '',
    isRecurring: false,
    goalkeeperFree: false
  });
  const positionOptions = positionsByModality[form.modality];
  const selectedVenue = venues.find((venue) => venue.id === form.venueId);
  const slots = selectedVenue?.slots || [];
  const selectedSlot = slots.find((slot) => slot.id === form.slotId);
  const totalCostCents = parseBRLToCents(form.totalCost);
  const priceCents = Math.ceil(totalCostCents / Math.max(Number(form.maxPlayers) - (form.goalkeeperFree ? 1 : 0), 1));
  const distributed = Object.values(form.positions).reduce((sum, count) => sum + Number(count || 0), 0);
  const { min: minDate, max: maxDate } = useMemo(dateLimits, []);

  useEffect(() => {
    if (!open) return;
    setCreatedMatch(null);
    setForm((current) => ({ ...current, date: localDateString(new Date()) }));
    listVenues().then(setVenues).catch((error) => showToast(error.message));
  }, [open, showToast]);

  const changeModality = (modality) => setForm((current) => ({
    ...current,
    modality,
    positions: {}
  }));

  const changeVenue = (venueId) => setForm((current) => ({
    ...current,
    venueId,
    slotId: '',
    startsTime: '',
    endsTime: '',
    totalCost: '0,00'
  }));

  const changeSlot = (slotId) => {
    if (slotId === 'outro' || !slotId) {
      setForm((current) => ({ ...current, slotId, startsTime: '', endsTime: '' }));
      return;
    }
    const slot = slots.find((item) => item.id === slotId);
    setForm((current) => ({
      ...current,
      slotId,
      startsTime: slot?.startTime?.slice(0, 5) || '',
      endsTime: slot?.endTime?.slice(0, 5) || '',
      totalCost: maskBRLInput(slot?.priceCents || 0)
    }));
  };

  const adjustPosition = (position, delta) => setForm((current) => {
    const currentCount = Number(current.positions[position] || 0);
    const nextCount = Math.max(0, Math.min(currentCount + delta, Number(current.maxPlayers)));
    return { ...current, positions: { ...current.positions, [position]: nextCount } };
  });

  const submit = async (event) => {
    event.preventDefault();
    const maxPlayers = Number(form.maxPlayers);
    const currentYear = new Date().getFullYear();
    const selectedYear = Number(form.date.slice(0, 4));
    if (!form.date || selectedYear < currentYear || selectedYear > currentYear + 1 ||
      form.date < minDate || form.date > maxDate) {
      showToast('Escolha uma data entre hoje e o próximo ano.');
      return;
    }
    if (!form.startsTime || !form.endsTime) {
      showToast('Informe o horário de início e fim.');
      return;
    }
    if (distributed > maxPlayers) {
      showToast('As vagas por posição não podem exceder o total de jogadores.');
      return;
    }
    if (form.privacy === 'regras_proprias' && !form.customRules.trim()) {
      showToast('Informe as regras próprias da partida.');
      return;
    }
    const startDate = new Date(`${form.date}T${form.startsTime}:00`);
    const endDate = new Date(`${form.date}T${form.endsTime}:00`);
    if (endDate <= startDate) endDate.setDate(endDate.getDate() + 1);
    setSaving(true);
    try {
      const match = await createMatch({
        venue_id: form.venueId || null,
        slot_id: selectedSlot?.id || null,
        title: form.title,
        starts_at: startDate.toISOString(),
        ends_at: endDate.toISOString(),
        level: 'Intermediário',
        modality: form.modality,
        max_players: maxPlayers,
        total_cost_cents: totalCostCents,
        goalkeeper_free: form.goalkeeperFree,
        needed_positions: Object.fromEntries(
          Object.entries(form.positions).filter(([, count]) => Number(count) > 0).map(([position, count]) => [position, Number(count)])
        ),
        privacy: form.privacy,
        min_fair_play: form.privacy === 'nota_minima' ? Number(form.minFairPlay) : 4.5,
        custom_rules: form.privacy === 'regras_proprias' ? form.customRules.trim() : undefined,
        is_recurring: form.isRecurring
      });
      onCreate(match);
      if (match.inviteCode) {
        setCreatedMatch(match);
        showToast('Baba publicado. Copie o código de convite para compartilhar.');
      } else {
        onClose();
      }
    } catch (error) {
      showToast(error.message);
    } finally {
      setSaving(false);
    }
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(createdMatch.inviteCode);
      showToast('Código copiado.');
    } catch {
      showToast(`Código do convite: ${createdMatch.inviteCode}`);
    }
  };

  return <Modal open={open} onClose={onClose} title="Criar baba" maxWidth="max-w-2xl">
    {createdMatch?.inviteCode ? <div className="p-6 sm:p-7 space-y-4"><p className="text-sm">Compartilhe este código com os convidados:</p><code className="block break-all rounded-xl bg-paperdim p-4 text-center text-lg font-bold tracking-widest">{createdMatch.inviteCode}</code><button onClick={copyInvite} className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3 rounded-xl transition">COPIAR CÓDIGO</button><button onClick={onClose} className="w-full bg-paperdim text-ink font-display text-sm py-3 rounded-xl">FECHAR</button></div>     : <form onSubmit={submit} className="min-w-0 p-5 sm:p-6 space-y-8 text-sm [&_input]:text-base [&_select]:text-base [&_textarea]:text-base [&_label>span:first-child]:text-sm [&_label>span:first-child]:text-ink [&_h3]:text-sm [&_h3]:text-ink">
         <label className="block"><span className="font-display text-sm text-ink tracking-wide">(1) Local e modalidade</span><p className="mt-1 text-[11px] text-inksoft">Escolha onde e qual tipo de jogo será organizado.</p><input required minLength="3" maxLength="120" placeholder="Nome do baba" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-2 w-full bg-paperdim rounded-xl px-3 py-2.5"/><div className="grid sm:grid-cols-2 gap-3 mt-2"><select value={form.venueId} onChange={(event) => changeVenue(event.target.value)} className="w-full bg-paperdim rounded-xl px-3 py-2.5"><option value="">Local a combinar</option>{venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name}</option>)}</select><select value={form.modality} onChange={(event) => changeModality(event.target.value)} className="w-full bg-paperdim rounded-xl px-3 py-2.5">{Object.entries(modalityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div></label>

      <label className="block border-t border-line pt-5"><span className="font-display text-sm text-ink tracking-wide">(2) Quando</span><p className="mt-1 text-[11px] text-inksoft">A data deve estar entre hoje e o próximo ano; escolha um horário cadastrado ou informe outro.</p><div className="grid sm:grid-cols-2 gap-3 mt-2"><input type="date" min={minDate} max={maxDate} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} required className="w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"/><select value={form.slotId} onChange={(event) => changeSlot(event.target.value)} className="w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"><option value="">Escolher horário</option>{slots.map((slot) => <option key={slot.id} value={slot.id}>{slot.label}</option>)}<option value="outro">Outro horário</option></select></div>{form.slotId === 'outro' && <div className="grid sm:grid-cols-2 gap-3 mt-3"><label className="text-xs text-inksoft">Início<input type="time" value={form.startsTime} onChange={(event) => setForm({ ...form, startsTime: event.target.value })} required className="mt-1 w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"/></label><label className="text-xs text-inksoft">Fim<input type="time" value={form.endsTime} onChange={(event) => setForm({ ...form, endsTime: event.target.value })} required className="mt-1 w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"/></label></div>}{selectedSlot && <p className="mt-2 text-xs text-pitch">Início {form.startsTime} · Fim {form.endsTime} · Valor sugerido {formatBRL(selectedSlot.priceCents)}</p>}</label>

      <section className="border-t border-line pt-5"><h3 className="font-display text-sm text-ink tracking-wide">(3) Jogadores</h3><p className="mt-1 text-[11px] text-inksoft">Defina o total e distribua as posições; vagas restantes aceitam qualquer posição.</p><label className="block mt-2 text-xs text-inksoft">Total de jogadores (2 a 30)<input type="number" min="2" max="30" step="1" value={form.maxPlayers} onChange={(event) => setForm({ ...form, maxPlayers: Number(event.target.value) })} required className="mt-1 w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"/></label><div className="mt-3 space-y-2">{positionOptions.map((position) => <div key={position} className="flex items-center justify-between bg-paperdim rounded-xl px-3 py-2"><span className="text-xs">{position}</span><div className="flex items-center gap-3"><button type="button" onClick={() => adjustPosition(position, -1)} aria-label={`Diminuir vagas para ${position}`} className="w-10 h-10 rounded-full bg-surface hover:bg-pitchtint transition">−</button><span className="w-5 text-center">{form.positions[position] || 0}</span><button type="button" onClick={() => adjustPosition(position, 1)} disabled={distributed >= Number(form.maxPlayers)} aria-label={`Aumentar vagas para ${position}`} className="w-10 h-10 rounded-full bg-surface hover:bg-pitchtint disabled:opacity-40 transition">+</button></div></div>)}</div><p className={`mt-2 text-xs ${distributed > Number(form.maxPlayers) ? 'text-rust' : 'text-inksoft'}`}>{distributed} de {form.maxPlayers} vagas distribuídas · {Math.max(0, Number(form.maxPlayers) - distributed)} para qualquer posição</p></section>

      <section className="border-t border-line pt-5"><h3 className="font-display text-sm text-ink tracking-wide">(4) Valores</h3><p className="mt-1 text-[11px] text-inksoft">Informe o custo total da quadra; a divisão é calculada em centavos.</p><label className="block mt-2 text-xs text-inksoft">Custo total da quadra<div className="mt-1 flex items-center bg-paperdim rounded-xl px-3"><span className="text-inksoft">R$</span><input inputMode="decimal" value={form.totalCost} onChange={(event) => setForm({ ...form, totalCost: maskBRLInput(event.target.value) })} className="w-full bg-transparent px-2 py-2.5 text-ink outline-none" /></div></label><p className="mt-2 text-xs text-pitch">Valor por jogador: {formatBRL(priceCents)}</p><label className="flex items-center gap-2 mt-3 text-xs"><input type="checkbox" checked={form.goalkeeperFree} onChange={(event) => setForm({ ...form, goalkeeperFree: event.target.checked })}/>Goleiro isento; redistribuir o custo</label></section>

      <section className="border-t border-line pt-5"><h3 className="font-display text-sm text-ink tracking-wide">(5) Privacidade</h3><p className="mt-1 text-[11px] text-inksoft">Escolha como os jogadores poderão participar.</p><div className="grid sm:grid-cols-2 gap-2 mt-2">{privacyOptions.map(([value, title, description]) => <button key={value} type="button" onClick={() => setForm({ ...form, privacy: value })} className={`text-left border rounded-xl p-3 transition ${form.privacy === value ? 'border-pitch bg-pitchtint' : 'border-line bg-surface hover:border-inksoft'}`}><span className="block text-xs font-semibold">{title}</span><span className="block mt-1 text-[11px] text-inksoft">{description}</span></button>)}</div>{form.privacy === 'nota_minima' && <label className="block mt-3 text-xs text-inksoft">Nota Fair Play mínima<input type="number" min="0" max="5" step="0.1" value={form.minFairPlay} onChange={(event) => setForm({ ...form, minFairPlay: event.target.value })} className="mt-1 w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"/></label>}{form.privacy === 'regras_proprias' && <label className="block mt-3 text-xs text-inksoft">Regras próprias (até 500 caracteres)<textarea maxLength={500} required value={form.customRules} onChange={(event) => setForm({ ...form, customRules: event.target.value })} className="mt-1 w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"/></label>}</section>

      <label className="flex gap-2 bg-pitchtint rounded-xl p-3"><input type="checkbox" checked={form.isRecurring} onChange={(event) => setForm({ ...form, isRecurring: event.target.checked })}/><span className="text-xs"><b>Repetir toda semana</b><br/><span className="text-inksoft">A recorrência será registrada no baba.</span></span></label>
      <div className="sticky bottom-0 z-10 bg-surface/95 backdrop-blur border-t border-line pt-3 pb-2"><button disabled={saving || distributed > Number(form.maxPlayers)} type="submit" className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl disabled:opacity-50 transition">{saving ? 'PUBLICANDO…' : 'PUBLICAR BABA'}</button></div>
    </form>}
  </Modal>;
}
