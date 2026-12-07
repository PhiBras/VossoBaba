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
        <div className="relative max-w-6xl mx-auto px-5 pt-16 pb-14 grid md:grid-cols-3 gap-8 items-end">
          <div className="md:col-span-2 text-mist">
            <p className="font-display text-xs tracking-widest text-amber mb-2 flex items-center gap-2"><MapPin className="w-3.5 h-3.5" />CAMPOS E QUADRAS PRIVADAS</p>
            <h1 className="font-display text-4xl sm:text-5xl leading-[1.05]">Marque a quadra.<br />Divida a conta.</h1>
            <p className="text-sm text-mist/80 mt-3 max-w-md">Preço varia por horário — pico custa mais, ocioso sai com desconto. O valor é rateado por Pix entre quem vai jogar.</p>
          </div>
          <div className="flex gap-4">
            <div className="bg-void/40 backdrop-blur border border-mist/20 rounded-2xl px-5 py-4 flex-1 text-mist">
              <p className="font-display text-2xl">{venues.length}</p>
              <p className="text-xs text-mist/70">locais em Salvador</p>
            </div>
            <div className="bg-void/40 backdrop-blur border border-mist/20 rounded-2xl px-5 py-4 flex-1 text-mist">
              <p className="font-display text-2xl">{averageRating}</p>
              <p className="text-xs text-mist/70">nota média</p>
            </div>
          </div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-5 py-10 space-y-8">
        <div className="bg-surface rounded-2xl border border-line p-5 space-y-4 card">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-sm tracking-widest text-ink flex items-center gap-2"><SlidersHorizontal className="w-4 h-4 text-pitch" />FILTRAR CAMPOS</h2>
            <button onClick={clearFilters} className="text-xs text-inksoft hover:text-ink underline underline-offset-2">Limpar filtros</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="relative">
              <Search className="w-4 h-4 text-inksoft absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome ou bairro"
                className="w-full bg-paperdim rounded-xl pl-9 pr-3 py-2.5 outline-none focus:ring-2 focus:ring-pitch/30 placeholder:text-inksoft/60 text-ink" />
            </div>
            <select value={floor} onChange={(event) => setFloor((event.target.value))} className="bg-paperdim rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-pitch/30 text-ink">
              <option value="todos">Qualquer piso</option><option value="sintético">Sintético</option><option value="parquet">Parquet (futsal)</option><option value="areia">Areia / futevôlei</option>
            </select>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="bg-paperdim rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-pitch/30 text-ink">
              <option value="todas">Pagos e cedidos</option><option value="pago">Somente pagos</option><option value="cedido">Somente cedidos (grátis)</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {amenityOptions.map(([value, label, Icon]) => <button key={value} onClick={() => toggleAmenity(value)}
              className={`amenity-chip text-xs px-3 py-1.5 rounded-full transition flex items-center gap-1.5 ${amenities.includes(value) ? 'bg-pitch text-mist' : 'bg-paperdim text-inksoft hover:text-ink'}`}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>)}
          </div>
          <p className="text-xs text-inksoft">{loading ? 'Buscando locais…' : `${venues.length} locais encontrados`}</p>
        </div>
        {loadError ? <div role="alert" className="border border-rust/40 bg-rusttint rounded-2xl p-6 text-sm text-rust">{loadError}<button onClick={() => setReloadCount((count) => count + 1)} className="ml-3 underline inline-flex items-center gap-1"><RefreshCw className="w-3 h-3"/>Tentar novamente</button></div> : loading ? <div className="grid grid-cols-1 md:grid-cols-3 gap-6">{[1,2,3].map((item)=><div key={item} className="animate-pulse bg-surface border border-line rounded-2xl h-64"/>)}</div> : venues.length ? <div className="grid grid-cols-1 md:grid-cols-3 gap-6">{venues.map((venue) => {
          const firstPrice = Math.min(...venue.slots.map((slot) => slot.priceCents));
          const price = venue.category === 'cedido' ? 'Grátis' : Number.isFinite(firstPrice) ? formatBRL(firstPrice) : 'Consultar';
          const displayPrice = price.endsWith(',00') ? price.slice(0, -3) : price;
          const badge = venue.category === 'cedido'
            ? <span className="bg-blue-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">Privado cedido</span>
            : venue.slots.some((slot) => slot.kind === 'ocioso')
              ? <span className="bg-pitch text-mist text-[10px] font-bold px-2.5 py-1 rounded-full">Desconto ocioso</span>
              : <span className="bg-rust text-white text-[10px] font-bold px-2.5 py-1 rounded-full">Alta demanda</span>;
          return <article key={venue.id} className="bg-surface rounded-2xl border border-line overflow-hidden card flex flex-col cursor-pointer" onClick={() => setSelected(venue)}>
            <div className="relative h-40">
              {venue.photos[0]?.url ? <img src={venue.photos[0].url} alt={venue.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-paperdim flex items-center justify-center text-xs text-inksoft">Foto indisponível</div>}
              <div className="absolute top-3 right-3">{badge}</div>
            </div>
            <div className="p-4 space-y-3 flex-grow flex flex-col">
              <div>
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-display text-base text-ink leading-tight">{venue.name}</h3>
                  <span className="text-xs text-amber font-semibold flex items-center gap-0.5 flex-shrink-0">{Number(venue.rating) > 0 ? <><Star className="w-3.5 h-3.5 fill-amber" />{venue.rating}</> : <span className="text-pitch">Novo</span>}</span>
                </div>
                <p className="text-xs text-inksoft mt-0.5">{venue.neighborhood} · {venue.description}</p>
                <p className="text-[11px] text-inksoft mt-1 flex items-center gap-1"><MapPin className="w-3 h-3 flex-shrink-0" />{venue.address}</p>
              </div>
              <div className="flex gap-1.5 flex-wrap">{(venue.amenities || []).map((amenity) => {
                const item = amenityDisplay[amenity];
                if (!item) return null;
                const Icon = item.Icon;
                return <span key={amenity} className="text-[10px] text-inksoft bg-paperdim px-2 py-1 rounded-full flex items-center gap-1"><Icon className="w-3 h-3" />{item.label}</span>;
              })}</div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-display text-lg text-ink">{displayPrice}</span>
                <span className="text-[11px] text-inksoft">{venue.category === 'cedido' ? '' : 'por horário'}</span>
              </div>
              <div className="mt-auto pt-1 flex gap-2">
                <button className="flex-1 bg-paperdim hover:bg-line/60 text-ink font-display text-xs tracking-wide py-2.5 rounded-xl transition flex justify-center items-center gap-2"><Images className="w-4 h-4" />VER DETALHES</button>
              </div>
            </div>
          </article>;
        })}</div> : <div className="border border-dashed border-line rounded-2xl p-10 text-center text-sm text-inksoft">Nenhum local corresponde aos filtros.</div>}
        <div className="bg-surface rounded-2xl border border-line p-6 grid sm:grid-cols-3 gap-6 card">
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
