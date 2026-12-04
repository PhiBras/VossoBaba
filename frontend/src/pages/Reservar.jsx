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
        <div className="absolute inset-0 turf-dots opacity-40" />
        <div className="relative max-w-6xl mx-auto px-5 py-12"><p className="font-display text-xs tracking-widest text-amber mb-2">RESERVE SUA JOGADA</p><h1 className="font-display text-3xl">Quadras perto de você</h1></div>
      </section>
      <section className="max-w-6xl mx-auto px-5 py-10">
        <div className="grid md:grid-cols-[1fr_180px_180px] gap-3 mb-4">
          <label className="relative"><Search className="absolute left-3 top-3 w-4 h-4 text-inksoft" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar nome ou bairro" className="w-full bg-surface border border-line rounded-xl pl-10 pr-3 py-2.5 text-sm" /></label>
          <select value={floor} onChange={(event) => setFloor(event.target.value)} className="bg-surface border border-line rounded-xl px-3 py-2.5 text-sm"><option value="todos">Todos pisos</option><option value="sintético">Sintético</option><option value="parquet">Parquet</option><option value="areia">Areia</option></select>
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="bg-surface border border-line rounded-xl px-3 py-2.5 text-sm"><option value="todas">Todas categorias</option><option value="pago">Pago</option><option value="cedido">Cedido</option></select>
        </div>
        <div className="flex gap-2 mb-6 flex-wrap items-center">{[['iluminacao','Iluminação'],['vestiario','Vestiário'],['churrasqueira','Churrasqueira'],['estacionamento','Estacionamento']].map(([value,label]) => <button key={value} onClick={() => toggleAmenity(value)} className={`px-3 py-1.5 rounded-full text-xs ${amenities.includes(value) ? 'bg-pitch text-mist' : 'bg-paperdim text-inksoft'}`}>{label}</button>)}<button onClick={clearFilters} className="text-xs text-pitch flex items-center gap-1"><RotateCcw className="w-3 h-3"/>Limpar filtros</button></div>
        <p className="text-xs text-inksoft mb-4">{loading ? 'Buscando locais…' : `${venues.length} locais encontrados`}</p>
        {loadError ? <div role="alert" className="border border-rust/40 bg-rusttint rounded-2xl p-6 text-sm text-rust">{loadError}<button onClick={() => setReloadCount((count) => count + 1)} className="ml-3 underline inline-flex items-center gap-1"><RefreshCw className="w-3 h-3"/>Tentar novamente</button></div> : loading ? <div className="grid grid-cols-1 md:grid-cols-3 gap-5">{[1,2,3].map((item)=><div key={item} className="animate-pulse bg-surface border border-line rounded-2xl h-64"/>)}</div> : venues.length ? <div className="grid grid-cols-1 md:grid-cols-3 gap-5">{venues.map((venue) => {
          const firstPrice = Math.min(...venue.slots.map((slot) => slot.priceCents));
          const price = venue.category === 'cedido' ? 'Grátis' : Number.isFinite(firstPrice) ? formatBRL(firstPrice) : 'Consultar';
          return <article key={venue.id} className="bg-surface border border-line rounded-2xl overflow-hidden card cursor-pointer" onClick={() => setSelected(venue)}>
            {venue.photos[0]?.url ? <img src={venue.photos[0].url} alt={venue.name} className="w-full h-40 object-cover" /> : <div className="w-full h-40 bg-paperdim flex items-center justify-center text-xs text-inksoft">Foto indisponível</div>}
            <div className="p-4 space-y-3"><div className="flex justify-between"><h2 className="font-display text-base">{venue.name}</h2><span className="text-xs text-amber flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-amber" />{venue.rating}</span></div><p className="text-xs text-inksoft">{venue.neighborhood} · {venue.description}</p><p className="text-xs text-inksoft flex items-center gap-1"><MapPin className="w-3 h-3" />{venue.address}</p><div className="flex justify-between items-end"><span className="font-display text-lg">{price}</span><button className="bg-paperdim text-xs px-3 py-2 rounded-lg">VER DETALHES</button></div></div>
          </article>;
        })}</div> : <div className="border border-dashed border-line rounded-2xl p-10 text-center text-sm text-inksoft">Nenhum local corresponde aos filtros.</div>}
      </section>
      <ModalDetail open={Boolean(selected)} venue={selected} onClose={() => setSelected(null)} onReserve={reserve} />
      <ModalSplit open={splitOpen} venue={splitVenue} onClose={() => { setSplitOpen(false); setSplitVenue(null); }} />
      <ModalAuthRequired open={authOpen} action="reservar um horário" onClose={() => setAuthOpen(false)} />
    </AppLayout>
  );
}
