import { useEffect, useState } from 'react';
import { MapPin, Search, Star, RotateCcw, RefreshCw } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { listVenues } from '../services/venues.js';
import ModalDetail from '../components/modals/ModalDetail.jsx';
import ModalSplit from '../components/modals/ModalSplit.jsx';
import ModalAuthRequired from '../components/modals/ModalAuthRequired.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { formatBRL } from '../utils/money.js';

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
      <section className="relative bg-pitch overflow-hidden text-mist">
        <img src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-pitch mix-blend-multiply opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-b from-void/50 via-void/30 to-void/70" />
        <div className="absolute inset-0 turf-dots opacity-40" />
        <div className="relative max-w-6xl mx-auto px-5 pt-14 pb-12 sm:pt-16 sm:pb-14 grid md:grid-cols-3 items-end">
          <div className="md:col-span-2"><p className="font-display text-xs tracking-widest text-amber mb-2">RESERVE SUA JOGADA</p><h1 className="font-display text-4xl sm:text-5xl tracking-wide">Quadras perto de você</h1></div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-5 py-10 space-y-5">
        <div className="bg-surface border border-line rounded-2xl p-5 card">
          <div className="grid md:grid-cols-[1fr_180px_180px] gap-3">
            <label className="relative"><Search className="absolute left-3 top-3 w-4 h-4 text-inksoft" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar nome ou bairro" className="w-full bg-paperdim border border-line rounded-xl pl-10 pr-3 py-2.5 text-sm text-ink placeholder:text-inksoft" /></label>
            <select value={floor} onChange={(event) => setFloor(event.target.value)} className="bg-paperdim border border-line rounded-xl px-3 py-2.5 text-sm text-ink"><option value="todos">Todos pisos</option><option value="sintético">Sintético</option><option value="parquet">Parquet</option><option value="areia">Areia</option></select>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="bg-paperdim border border-line rounded-xl px-3 py-2.5 text-sm text-ink"><option value="todas">Todas categorias</option><option value="pago">Pago</option><option value="cedido">Cedido</option></select>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap items-center">{[['iluminacao','Iluminação'],['vestiario','Vestiário'],['churrasqueira','Churrasqueira'],['estacionamento','Estacionamento']].map(([value,label]) => <button key={value} onClick={() => toggleAmenity(value)} className={`px-4 py-2 rounded-full border text-xs transition ${amenities.includes(value) ? 'bg-pitch border-pitch text-mist' : 'bg-surface border-line text-inksoft hover:text-ink'}`}>{label}</button>)}<button onClick={clearFilters} className="text-xs text-pitch flex items-center gap-1 px-2 hover:underline"><RotateCcw className="w-3 h-3"/>Limpar filtros</button></div>
        <p className="text-xs text-inksoft">{loading ? 'Buscando locais…' : `${venues.length} locais encontrados`}</p>
        {loadError ? <div role="alert" className="border border-rust/40 bg-rusttint rounded-2xl p-6 text-sm text-rust">{loadError}<button onClick={() => setReloadCount((count) => count + 1)} className="ml-3 underline inline-flex items-center gap-1"><RefreshCw className="w-3 h-3"/>Tentar novamente</button></div> : loading ? <div className="grid grid-cols-1 md:grid-cols-3 gap-5">{[1,2,3].map((item)=><div key={item} className="animate-pulse bg-surface border border-line rounded-2xl h-64"/>)}</div> : venues.length ? <div className="grid grid-cols-1 md:grid-cols-3 gap-5">{venues.map((venue) => {
          const firstPrice = Math.min(...venue.slots.map((slot) => slot.priceCents));
          const price = venue.category === 'cedido' ? 'Grátis' : Number.isFinite(firstPrice) ? formatBRL(firstPrice) : 'Consultar';
          return <article key={venue.id} className="bg-surface border border-line rounded-2xl overflow-hidden card cursor-pointer" onClick={() => setSelected(venue)}>
            {venue.photos[0]?.url ? <img src={venue.photos[0].url} alt={venue.name} className="w-full h-48 object-cover" /> : <div className="w-full h-48 bg-paperdim flex items-center justify-center text-xs text-inksoft">Foto indisponível</div>}
            <div className="p-5 space-y-3"><div className="flex justify-between gap-3"><h2 className="font-display text-lg text-ink">{venue.name}</h2><span className="text-xs text-amber flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-amber" />{venue.rating}</span></div><p className="text-xs text-inksoft leading-relaxed">{venue.neighborhood} · {venue.description}</p><p className="text-xs text-inksoft flex items-center gap-1"><MapPin className="w-3 h-3 shrink-0" />{venue.address}</p><div className="flex justify-between items-end pt-2 border-t border-line"><span className="font-display text-xl">{price}</span><button className="bg-paperdim text-xs font-display tracking-wide px-4 py-2.5 rounded-full hover:bg-pitchtint transition">VER DETALHES</button></div></div>
          </article>;
        })}</div> : <div className="border border-dashed border-line rounded-2xl p-10 text-center text-sm text-inksoft">Nenhum local corresponde aos filtros.</div>}
      </section>
      <ModalDetail open={Boolean(selected)} venue={selected} onClose={() => setSelected(null)} onReserve={reserve} />
      <ModalSplit open={splitOpen} venue={splitVenue} onClose={() => { setSplitOpen(false); setSplitVenue(null); }} />
      <ModalAuthRequired open={authOpen} action="reservar um horário" onClose={() => setAuthOpen(false)} />
    </AppLayout>
  );
}
