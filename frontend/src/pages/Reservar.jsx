import { useEffect, useState } from 'react';
import { MapPin, Search, Star, RefreshCw, SlidersHorizontal, Lightbulb, Shirt, Flame, Car, Images, Check, Clock, X } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { listVenues } from '../services/venues.js';
import ModalDetail from '../components/modals/ModalDetail.jsx';
import ModalSplit from '../components/modals/ModalSplit.jsx';
import ModalAuthRequired from '../components/modals/ModalAuthRequired.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { formatBRL } from '../utils/money.js';

const amenityOptions = [
  ['iluminacao', 'Iluminação noturna', Lightbulb],
  ['vestiario', 'Vestiário', Shirt],
  ['churrasqueira', 'Churrasqueira', Flame],
  ['estacionamento', 'Estacionamento', Car]
];

const amenityDisplay = Object.fromEntries(amenityOptions.map(([value, label, Icon]) => [value, { label, Icon }]));

export default function Reservar() {
  const { isAuthenticated } = useAuth();
  const [search, setSearch] = useState('');
  const [floor, setFloor] = useState('todos');
  const [category, setCategory] = useState('todas');
  const [amenities, setAmenities] = useState([]);
  const [selected, setSelected] = useState(null);
  const [failedPhotoUrls, setFailedPhotoUrls] = useState(() => new Set());
  const [splitVenue, setSplitVenue] = useState(null);
  const [splitOpen, setSplitOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    listVenues({
      q: search.trim(),
      floorType: floor,
      category,
      amenities
    }, { signal: controller.signal })
      .then(setVenues)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [search, floor, category, amenities, reloadCount]);

  const clearFilters = () => {
    setSearch('');
    setFloor('todos');
    setCategory('todas');
    setAmenities([]);
  };

  const toggleAmenity = (amenity) => setAmenities((current) => current.includes(amenity) ? current.filter((item) => item !== amenity) : [...current, amenity]);
  const ratedVenues = venues.filter((venue) => Number(venue.rating) > 0);
  const averageRating = ratedVenues.length
    ? (ratedVenues.reduce((sum, venue) => sum + Number(venue.rating), 0) / ratedVenues.length).toFixed(1)
    : '—';
  const reserve = () => {
    if (!isAuthenticated) setAuthOpen(true);
    else {
      setSplitVenue(selected);
      setSelected(null);
      setSplitOpen(true);
    }
  };

  return (
    <AppLayout>
      <section className="relative overflow-hidden">
        <img src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-pitch mix-blend-multiply opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-r from-void/70 via-void/35 to-void/10" />
        <div className="absolute inset-0 turf-dots" />
        <div className="relative max-w-6xl mx-auto px-5 pt-20 pb-32 md:pb-36 lg:pt-24 lg:pb-40">
          <div className="md:col-span-2 text-mist">
            <p className="font-display text-xs tracking-widest text-amber mb-2 flex items-center gap-2"><MapPin className="w-3.5 h-3.5" />FUTEBOL AMADOR EM SALVADOR</p>
            <h1 className="font-display text-4xl sm:text-5xl leading-[1.05]">Ache a quadra. Complete o time. Jogue.</h1>
            <p className="text-sm text-mist/80 mt-3 max-w-md">Pague por Pix em custódia e confirme sua presença com QR Code.</p>
          </div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-5 pb-10 -mt-10 relative z-10">
        <form onSubmit={(event) => event.preventDefault()} className="bg-surface rounded-2xl border border-line p-3 sm:p-4 shadow-xl grid grid-cols-1 sm:grid-cols-[1fr_180px_190px_auto] gap-2 sm:gap-0">
          <label className="min-h-[56px] min-w-0 px-3 py-2 sm:border-r border-line flex flex-col justify-center">
            <span className="block text-xs font-semibold tracking-wide text-inksoft">ONDE</span>
            <span className="flex items-center gap-2"><Search className="w-4 h-4 text-pitch shrink-0" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome ou bairro" className="w-full min-w-0 min-h-8 bg-transparent text-base text-ink outline-none placeholder:text-inksoft/70" /></span>
          </label>
          <label className="min-h-[56px] px-3 py-2 sm:border-r border-line flex flex-col justify-center">
            <span className="block text-xs font-semibold tracking-wide text-inksoft">PISO</span>
            <select value={floor} onChange={(event) => setFloor(event.target.value)} className="w-full min-h-8 bg-transparent py-1 text-base text-ink outline-none">
              <option value="todos">Qualquer piso</option><option value="sintético">Sintético</option><option value="parquet">Parquet (futsal)</option><option value="areia">Areia / futevôlei</option>
            </select>
          </label>
          <label className="min-h-[56px] px-3 py-2 flex flex-col justify-center">
            <span className="block text-xs font-semibold tracking-wide text-inksoft">CATEGORIA</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="w-full min-h-8 bg-transparent py-1 text-base text-ink outline-none">
              <option value="todas">Pagos e cedidos</option><option value="pago">Somente pagos</option><option value="cedido">Somente cedidos (grátis)</option>
            </select>
          </label>
          <button type="submit" className="min-h-14 bg-pitch hover:bg-pitchlight text-white font-display tracking-wide text-sm px-6 rounded-xl transition">BUSCAR</button>
        </form>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {amenityOptions.map(([value, label, Icon]) => <button key={value} type="button" onClick={() => toggleAmenity(value)}
              className={`amenity-chip min-h-11 text-sm px-4 py-1.5 rounded-full transition flex items-center gap-1.5 ${amenities.includes(value) ? 'bg-pitch text-white' : 'bg-surface border border-line text-inksoft hover:text-ink'}`}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>)}
          </div>
          <div className="ml-auto flex min-h-11 items-center gap-4 whitespace-nowrap">
            <button type="button" onClick={clearFilters} className="min-h-11 text-sm text-inksoft hover:text-ink underline underline-offset-2 px-2">Limpar filtros</button>
            <p className="text-sm text-inksoft">{loading ? 'Buscando locais…' : `${venues.length} locais encontrados`}</p>
          </div>
        </div>
        {loadError ? <div role="alert" className="mt-6 border border-rust/40 bg-rusttint rounded-2xl p-5 lg:p-6 text-sm text-rust">{loadError}<button onClick={() => setReloadCount((count) => count + 1)} className="ml-3 underline inline-flex items-center gap-1"><RefreshCw className="w-3 h-3"/>Tentar novamente</button></div> : loading ? <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">{[1,2,3].map((item)=><div key={item} className="animate-pulse bg-surface border border-line rounded-2xl aspect-[16/10]"/>)}</div> : venues.length ? <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">{venues.map((venue) => {
          const firstPrice = Math.min(...venue.slots.map((slot) => slot.priceCents));
          const price = venue.category === 'cedido' ? 'Grátis' : Number.isFinite(firstPrice) ? formatBRL(firstPrice) : 'Consultar';
          const displayPrice = price.endsWith(',00') ? price.slice(0, -3) : price;
          const badge = venue.category === 'cedido'
            ? <span className="bg-blue-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">Privado cedido</span>
            : venue.slots.some((slot) => slot.kind === 'ocioso')
              ? <span className="bg-pitch text-mist text-[10px] font-bold px-2.5 py-1 rounded-full">Desconto ocioso</span>
              : null;
          return <article key={venue.id} className="bg-surface rounded-2xl border border-line overflow-hidden card flex flex-col cursor-pointer" onClick={() => setSelected(venue)}>
            <div className="relative aspect-[16/10]">
              {venue.photos[0]?.url && !failedPhotoUrls.has(venue.photos[0].url)
                ? <img src={venue.photos[0].url} alt={venue.name} onError={() => setFailedPhotoUrls((current) => new Set(current).add(venue.photos[0].url))} className="w-full h-full object-cover" />
                : <div role="img" aria-label={`Foto indisponível: ${venue.name}`} className="w-full h-full bg-gradient-to-br from-pitchtint to-paperdim flex items-center justify-center font-display text-4xl text-pitch">{venue.name?.[0] || 'V'}</div>}
              {badge && <div className="absolute top-3 right-3">{badge}</div>}
            </div>
            <div className="p-5 lg:p-6 space-y-4 flex-grow flex flex-col">
              <div>
                <div className="flex justify-between items-start gap-2">
                  <h3 className="min-w-0 break-words font-display text-base text-ink leading-tight">{venue.name}</h3>
                  {Number(venue.rating) > 0 && <span className="text-xs text-amber font-semibold flex items-center gap-0.5 flex-shrink-0"><Star className="w-3.5 h-3.5 fill-amber" />{venue.rating}</span>}
                </div>
                <p className="text-xs text-inksoft mt-0.5">{venue.neighborhood}</p>
                <p className="break-words text-[11px] text-inksoft mt-1 flex items-center gap-1"><MapPin className="w-3 h-3 flex-shrink-0" />{venue.address}</p>
              </div>
              <div className="flex gap-1.5 flex-wrap">{(venue.amenities || []).slice(0, 3).map((amenity) => {
                const item = amenityDisplay[amenity];
                if (!item) return null;
                const Icon = item.Icon;
                return <span key={amenity} className="text-[10px] text-inksoft bg-paperdim px-2 py-1 rounded-full flex items-center gap-1"><Icon className="w-3 h-3" />{item.label}</span>;
              })}</div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-display text-lg text-ink tabular-nums">{displayPrice}{venue.category === 'cedido' ? '' : ' / hora'}</span>
              </div>
              <div className="mt-auto pt-1 flex gap-2">
                <button type="button" onClick={(event) => { event.stopPropagation(); setSelected(venue); }} className="flex-1 min-h-11 bg-pitch hover:bg-pitchlight text-white font-display text-xs tracking-wide rounded-xl transition flex justify-center items-center gap-2"><Images className="w-4 h-4" />RESERVAR</button>
              </div>
            </div>
          </article>;
        })}</div> : <div className="mt-6 border border-dashed border-line rounded-2xl p-8 sm:p-10 text-center text-sm text-inksoft">Nenhum local corresponde aos filtros.</div>}
        <div className="mt-8 bg-surface rounded-2xl border border-line p-5 lg:p-6 grid sm:grid-cols-3 gap-6 lg:gap-8 card">
          <div className="flex gap-3">
            <div className="w-9 h-9 rounded-full bg-pitchtint flex items-center justify-center flex-shrink-0"><Check className="w-4 h-4 text-pitch" /></div>
            <div><p className="font-display text-ink text-sm tracking-wide mb-1">CANCELAMENTO LIVRE</p><p className="text-xs text-inksoft">Até 24h antes: reembolso de 100% da sua cota.</p></div>
          </div>
          <div className="flex gap-3">
            <div className="w-9 h-9 rounded-full bg-ambertint flex items-center justify-center flex-shrink-0"><Clock className="w-4 h-4 text-amber" /></div>
            <div><p className="font-display text-ink text-sm tracking-wide mb-1">CANCELAMENTO TARDIO</p><p className="text-xs text-inksoft">Entre 24h e 2h antes: reembolso de 50%.</p></div>
          </div>
          <div className="flex gap-3">
            <div className="w-9 h-9 rounded-full bg-rusttint flex items-center justify-center flex-shrink-0"><X className="w-4 h-4 text-rust" /></div>
            <div><p className="font-display text-ink text-sm tracking-wide mb-1">SEM AVISO</p><p className="text-xs text-inksoft">Menos de 2h ou falta: sem reembolso e impacto na assiduidade.</p></div>
          </div>
        </div>
      </section>
      <ModalDetail open={Boolean(selected)} venue={selected} onClose={() => setSelected(null)} onReserve={reserve} />
      <ModalSplit open={splitOpen} venue={splitVenue} onClose={() => { setSplitOpen(false); setSplitVenue(null); }} />
      <ModalAuthRequired open={authOpen} action="reservar um horário" onClose={() => setAuthOpen(false)} />
    </AppLayout>
  );
}
