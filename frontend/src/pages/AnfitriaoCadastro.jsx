import { useEffect, useState } from 'react';
import { ImagePlus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import ModalAuthRequired from '../components/modals/ModalAuthRequired.jsx';
import { createVenue } from '../services/venues.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';

const initialForm = {
  name: '',
  neighborhood: '',
  address: '',
  phone: '',
  floorType: 'sintético',
  category: 'pago',
  description: '',
  mapsUrl: '',
  amenities: []
};

const availableAmenities = [
  ['iluminacao', 'Iluminação noturna'],
  ['vestiario', 'Vestiário'],
  ['churrasqueira', 'Churrasqueira'],
  ['estacionamento', 'Estacionamento']
];

export default function AnfitriaoCadastro() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [slots, setSlots] = useState([{ label: '', price: '', kind: 'normal' }]);
  const [photos, setPhotos] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [authOpen, setAuthOpen] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const urls = photos.map((photo) => URL.createObjectURL(photo));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [photos]);

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateSlot = (index, key, value) => setSlots((current) => current.map((slot, slotIndex) => (
    slotIndex === index ? { ...slot, [key]: value } : slot
  )));

  const choosePhotos = (event) => {
    const selected = Array.from(event.target.files || []);
    if (selected.length > 6) {
      setError('Envie no máximo 6 fotos.');
      event.target.value = '';
      return;
    }
    if (selected.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setError('As fotos devem estar em JPEG, PNG ou WebP.');
      event.target.value = '';
      return;
    }
    if (selected.some((file) => file.size > 8 * 1024 * 1024)) {
      setError('Cada foto deve ter no máximo 8 MB.');
      event.target.value = '';
      return;
    }
    setError('');
    setPhotos(selected);
  };

  const toggleAmenity = (amenity) => {
    setForm((current) => ({
      ...current,
      amenities: current.amenities.includes(amenity)
        ? current.amenities.filter((item) => item !== amenity)
        : [...current.amenities, amenity]
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!isAuthenticated) {
      setAuthOpen(true);
      return;
    }
    if (!event.currentTarget.reportValidity()) return;
    if (form.category === 'pago' && slots.length === 0) {
      setError('Adicione ao menos um horário com preço.');
      return;
    }
    if (form.category === 'pago' && slots.some((slot) => !slot.label.trim() || !Number.isFinite(Number(slot.price)) || Number(slot.price) < 0)) {
      setError('Preencha o horário e um preço válido para cada linha.');
      return;
    }

    const payload = new FormData();
    payload.append('name', form.name);
    payload.append('neighborhood', form.neighborhood);
    payload.append('address', form.address);
    payload.append('phone', form.phone);
    payload.append('floor_type', form.floorType);
    payload.append('category', form.category);
    payload.append('description', form.description);
    payload.append('maps_url', form.mapsUrl);
    payload.append('amenities', JSON.stringify(form.amenities));
    const normalizedSlots = form.category === 'pago'
      ? slots.map((slot) => ({
        label: slot.label.trim(),
        price_cents: Math.round(Number(String(slot.price).replace(',', '.')) * 100),
        kind: slot.kind
      }))
      : [];
    payload.append('slots', JSON.stringify(normalizedSlots));
    photos.forEach((photo) => payload.append('photos', photo));

    setSaving(true);
    try {
      await createVenue(payload);
      setForm(initialForm);
      setSlots([{ label: '', price: '', kind: 'normal' }]);
      setPhotos([]);
      showToast('Campo cadastrado com sucesso.');
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <section className="bg-pitch text-mist relative overflow-hidden">
        <div className="absolute inset-0 turf-dots opacity-40" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <p className="font-display text-xs tracking-widest text-amber mb-2">SEJA UM ANFITRIÃO</p>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide">Anuncie seu campo no VossoBaba</h1>
          <p className="text-sm text-mist/80 mt-2 max-w-lg">Cadastre seu espaço, horários, preços e comodidades.</p>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <form onSubmit={submit} noValidate className="bg-surface border border-line rounded-2xl p-5 lg:p-6 card space-y-6">
          <div>
            <p className="font-display text-sm tracking-widest text-ink mb-6">DADOS DO LOCAL</p>
            <div className="grid lg:grid-cols-2 gap-6 lg:gap-8 text-sm">
              <label className="block sm:col-span-2"><span className="block text-xs text-inksoft mb-1.5">Nome do campo</span><input required value={form.name} onChange={(event) => updateForm('name', event.target.value)} placeholder="Ex.: Arena do Zé" className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30" /></label>
              <label className="block"><span className="block text-xs text-inksoft mb-1.5">Bairro</span><input required value={form.neighborhood} onChange={(event) => updateForm('neighborhood', event.target.value)} className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30" /></label>
              <label className="block"><span className="block text-xs text-inksoft mb-1.5">Endereço</span><input required value={form.address} onChange={(event) => updateForm('address', event.target.value)} className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30" /></label>
              <label className="block"><span className="block text-xs text-inksoft mb-1.5">Telefone de contato</span><input value={form.phone} onChange={(event) => updateForm('phone', event.target.value)} placeholder="(71) 90000-0000" className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30" /></label>
              <label className="block"><span className="block text-xs text-inksoft mb-1.5">Tipo de piso</span><select value={form.floorType} onChange={(event) => updateForm('floorType', event.target.value)} className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30"><option value="sintético">Sintético</option><option value="parquet">Parquet (futsal)</option><option value="areia">Areia / futevôlei</option></select></label>
              <label className="block sm:col-span-2"><span className="block text-xs text-inksoft mb-1.5">Descrição (opcional)</span><textarea value={form.description} onChange={(event) => updateForm('description', event.target.value)} rows="2" className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30" /></label>
              <label className="block sm:col-span-2"><span className="block text-xs text-inksoft mb-1.5">Link do Google Maps (opcional)</span><input type="url" value={form.mapsUrl} onChange={(event) => updateForm('mapsUrl', event.target.value)} className="w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30" /></label>
            </div>
          </div>

          <fieldset>
            <legend className="font-display text-sm tracking-widest text-ink mb-6">MODELO DO ANÚNCIO</legend>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-sm">
              {[[ 'pago', 'Privado pago' ], [ 'cedido', 'Cedido / grátis' ]].map(([value, label]) => (
                <label key={value} className={`flex items-center gap-2 border rounded-xl p-3 cursor-pointer ${form.category === value ? 'border-pitch bg-pitchtint' : 'border-line'}`}>
                  <input type="radio" name="category" value={value} checked={form.category === value} onChange={() => updateForm('category', value)} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          {form.category === 'pago' && <div>
            <p className="font-display text-sm tracking-widest text-ink mb-6">HORÁRIOS E PREÇOS</p>
            <p className="text-xs text-inksoft mb-3">Informe o período e o valor por horário em reais.</p>
            <div className="space-y-2">
              {slots.map((slot, index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_75px_76px_40px] sm:grid-cols-[minmax(0,1fr)_100px_92px_40px] gap-2">
                <input required aria-label={`Horário ${index + 1}`} value={slot.label} onChange={(event) => updateSlot(index, 'label', event.target.value)} placeholder="19h – 21h" className="min-w-0 bg-paperdim border border-line text-ink rounded-xl px-3 py-2 text-base" />
                <input required type="number" min="0" step="0.01" aria-label={`Preço do horário ${index + 1} em reais`} value={slot.price} onChange={(event) => updateSlot(index, 'price', event.target.value)} placeholder="R$" className="min-w-0 bg-paperdim border border-line text-ink rounded-xl px-3 py-2 text-base" />
                <select aria-label={`Tipo do horário ${index + 1}`} value={slot.kind} onChange={(event) => updateSlot(index, 'kind', event.target.value)} className="min-w-0 bg-paperdim border border-line text-ink rounded-xl px-2 text-base"><option value="normal">Normal</option><option value="pico">Pico</option><option value="ocioso">Ocioso</option></select>
                <button type="button" aria-label={`Remover horário ${index + 1}`} onClick={() => setSlots((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="w-10 h-10 rounded-full bg-paperdim flex items-center justify-center"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>)}
            </div>
            <button type="button" onClick={() => setSlots((current) => [...current, { label: '', price: '', kind: 'normal' }])} className="mt-3 text-xs text-pitch flex gap-1 items-center"><Plus className="w-4 h-4" />ADICIONAR HORÁRIO</button>
          </div>}

          <fieldset>
            <legend className="font-display text-sm tracking-widest text-ink mb-3">COMODIDADES</legend>
            <div className="flex flex-wrap gap-2 text-xs">
              {availableAmenities.map(([value, label]) => <label key={value} className={`px-3 py-1.5 rounded-full cursor-pointer ${form.amenities.includes(value) ? 'bg-pitch text-mist' : 'bg-paperdim text-inksoft'}`}>
                <input type="checkbox" className="sr-only" checked={form.amenities.includes(value)} onChange={() => toggleAmenity(value)} />{label}
              </label>)}
            </div>
          </fieldset>

          <div>
            <p className="font-display text-sm tracking-widest text-ink mb-6">FOTOS DO CAMPO</p>
            <label className="border-2 border-dashed border-line rounded-xl p-6 flex flex-col items-center cursor-pointer">
              <ImagePlus className="w-6 h-6 text-inksoft" />
              <span className="text-xs text-inksoft mt-2">Envie até 6 fotos JPEG, PNG ou WebP (máx. 8 MB cada)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={choosePhotos} className="sr-only" />
            </label>
            {previews.length > 0 && <div className="flex flex-wrap gap-2 mt-3">{previews.map((url, index) => <img key={url} src={url} alt={`Prévia ${index + 1}`} className="w-20 h-20 object-cover rounded-lg border border-line" />)}</div>}
          </div>
          <div className="bg-ambertint rounded-xl p-3 text-[11px] text-inksoft flex gap-2"><ShieldCheck className="w-4 h-4 text-amber shrink-0" />Informe dados e fotos atualizados do espaço para publicar seu anúncio.</div>
          {error && <p role="alert" className="text-sm text-rust bg-rusttint rounded-xl px-3 py-2">{error}</p>}
          <button type="submit" disabled={saving} className="w-full bg-pitch disabled:opacity-60 text-mist font-display text-sm py-3.5 rounded-xl">{saving ? 'ENVIANDO…' : 'PUBLICAR CAMPO'}</button>
        </form>
      </section>
      <ModalAuthRequired open={authOpen} action="anunciar um campo" onClose={() => setAuthOpen(false)} />
    </AppLayout>
  );
}
