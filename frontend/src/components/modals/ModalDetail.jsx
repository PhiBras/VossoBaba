import { MapPin, Phone, Star } from 'lucide-react';
import { useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { formatBRL } from '../../utils/money.js';

export default function ModalDetail({ open, venue, onClose, onReserve }) {
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [failedPhotoUrls, setFailedPhotoUrls] = useState(() => new Set());
  if (!venue) return null;
  const photos = venue.photos || [];
  const activePhoto = photos.find((photo) => photo.id === selectedPhoto) || photos[0];
  const formatPrice = (slot) => slot.priceCents === 0 ? 'Consultar' : formatBRL(slot.priceCents);
  const mapUrl = venue.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue.name} ${venue.address}`)}`;
  const badge = venue.category === 'cedido'
    ? 'Privado cedido'
    : venue.slots?.some((slot) => slot.kind === 'ocioso') ? 'Desconto ocioso' : null;
  return <Modal open={open} onClose={onClose} maxWidth="max-w-2xl" title={undefined}>
    <div className="relative">{activePhoto?.url && !failedPhotoUrls.has(activePhoto.url) ? <img src={activePhoto.url} alt={venue.name} onError={() => setFailedPhotoUrls((current) => new Set(current).add(activePhoto.url))} className="w-full h-64 sm:h-80 object-cover rounded-t-2xl"/> : <div role="img" aria-label={`Foto indisponível: ${venue.name}`} className="w-full h-64 sm:h-80 bg-gradient-to-br from-pitchtint to-paperdim rounded-t-2xl flex items-center justify-center font-display text-5xl text-pitch">{venue.name?.[0] || 'V'}</div>}{badge && <span className={`absolute top-4 left-4 ${venue.category === 'cedido' ? 'bg-blue-500' : 'bg-pitch'} text-white text-[10px] font-bold px-3 py-1.5 rounded-full`}>{badge}</span>}<button onClick={onClose} aria-label="Fechar detalhes" className="absolute top-4 right-4 bg-void/70 text-mist w-10 h-10 rounded-full hover:bg-void transition">×</button></div>
    {photos.length > 1 && <div className="flex gap-2 px-6 pt-4 overflow-x-auto">{photos.map((photo,index)=><button key={photo.id || photo.url} onClick={()=>setSelectedPhoto(photo.id)} aria-label={`Ver foto ${index+1}`} className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${activePhoto?.id===photo.id?'border-pitch':'border-transparent'}`}>{photo.url && !failedPhotoUrls.has(photo.url) ? <img src={photo.url} alt={`${venue.name} ${index+1}`} onError={() => setFailedPhotoUrls((current) => new Set(current).add(photo.url))} className="h-full w-full object-cover"/> : <span aria-hidden="true" className="flex h-full w-full items-center justify-center bg-gradient-to-br from-pitchtint to-paperdim font-display text-pitch">{venue.name?.[0] || 'V'}</span>}</button>)}</div>}
    <div className="p-6 sm:p-7 space-y-7"><div className="flex min-w-0 justify-between gap-4"><div className="min-w-0 flex-1"><h2 className="break-words font-display text-2xl sm:text-3xl tracking-wide">{venue.name}</h2>{venue.description && <p className="break-words text-sm text-inksoft mt-1">{venue.description}</p>}<p className="break-words text-xs text-inksoft mt-3 flex items-center gap-1"><MapPin className="w-3 h-3 shrink-0"/>{venue.address} · {venue.neighborhood}</p>{venue.phone && <p className="text-xs text-inksoft mt-1 flex items-center gap-1"><Phone className="w-3 h-3 shrink-0"/>{venue.phone}</p>}<a href={mapUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-pitch underline mt-2">Ver no mapa</a></div>{Number(venue.rating) > 0 && <span className="text-sm text-amber flex items-center gap-1 shrink-0"><Star className="w-4 h-4 fill-amber"/>{venue.rating}</span>}</div>
      {venue.amenities?.length > 0 && <div><p className="font-display text-xs tracking-widest text-ink mb-3">COMODIDADES</p><div className="flex flex-wrap gap-2">{venue.amenities.map((amenity)=><span key={amenity} className="text-xs bg-paperdim text-inksoft rounded-full px-3 py-1.5">{({iluminacao:'Iluminação',vestiario:'Vestiário',churrasqueira:'Churrasqueira',estacionamento:'Estacionamento'})[amenity] || amenity}</span>)}</div></div>}
      <div><p className="font-display text-xs tracking-widest mb-2">HORÁRIOS E PREÇOS</p><div className="divide-y divide-line border-y border-line">{venue.slots?.length ? venue.slots.map((slot) => <div key={slot.id || slot.label} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="min-w-0 break-words">{slot.label}</span><span className={`min-w-0 text-xs ${slot.kind === 'pico' ? 'text-amber' : slot.kind === 'ocioso' ? 'text-pitch' : 'text-inksoft'}`}>{slot.kind === 'pico' ? 'Horário de pico' : slot.kind === 'ocioso' ? 'Horário econômico' : 'Horário normal'}</span><span className="shrink-0 font-display tabular-nums">{formatPrice(slot)}</span></div>) : <p className="py-3 text-xs text-inksoft">Horários sob consulta.</p>}</div></div>
      <div className="bg-ambertint rounded-xl p-4 text-xs text-inksoft space-y-1"><p><b className="text-ink">Política de cancelamento</b></p><p>Mais de 24h antes: reembolso de 100%.</p><p>Entre 24h e 2h antes: reembolso de 50%.</p><p>Menos de 2h ou falta: sem reembolso e impacto na assiduidade.</p></div>
      <button onClick={onReserve} className="w-full min-h-11 bg-pitch hover:bg-pitchlight text-white font-display tracking-widest text-sm py-3.5 rounded-xl transition">RESERVAR E DIVIDIR</button>
    </div>
  </Modal>;
}
