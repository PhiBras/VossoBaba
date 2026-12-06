import { MapPin, Phone, Star } from 'lucide-react';
import { useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { formatBRL } from '../../utils/money.js';

export default function ModalDetail({ open, venue, onClose, onReserve }) {
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  if (!venue) return null;
  const photos = venue.photos || [];
  const activePhoto = photos.find((photo) => photo.id === selectedPhoto) || photos[0];
  const formatPrice = (slot) => slot.priceCents === 0 ? 'Consultar' : formatBRL(slot.priceCents);
  return <Modal open={open} onClose={onClose} maxWidth="max-w-2xl" title={undefined}>
    <div className="relative"><img src={activePhoto?.url} alt={venue.name} className="w-full h-64 sm:h-80 object-cover rounded-t-2xl"/><button onClick={onClose} aria-label="Fechar detalhes" className="absolute top-4 right-4 bg-void/70 text-mist w-9 h-9 rounded-full hover:bg-void transition">×</button></div>
    {photos.length > 1 && <div className="flex gap-2 px-6 pt-4 overflow-x-auto">{photos.map((photo,index)=><button key={photo.id || photo.url} onClick={()=>setSelectedPhoto(photo.id)} aria-label={`Ver foto ${index+1}`} className={`flex-shrink-0 rounded-lg border-2 ${activePhoto?.id===photo.id?'border-pitch':'border-transparent'}`}><img src={photo.url} alt={`${venue.name} ${index+1}`} className="w-16 h-16 object-cover rounded-md"/></button>)}</div>}
    <div className="p-6 sm:p-7 space-y-7"><div className="flex justify-between gap-4"><div><h2 className="font-display text-2xl sm:text-3xl tracking-wide">{venue.name}</h2><p className="text-sm text-inksoft mt-1">{venue.description}</p><p className="text-xs text-inksoft mt-3 flex items-center gap-1"><MapPin className="w-3 h-3"/>{venue.address} · {venue.neighborhood}</p>{venue.phone && <p className="text-xs text-inksoft mt-1 flex items-center gap-1"><Phone className="w-3 h-3"/>{venue.phone}</p>}{venue.mapsUrl && <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-pitch underline mt-2">Ver no mapa</a>}</div><span className="text-sm text-amber flex items-center gap-1"><Star className="w-4 h-4 fill-amber"/>{venue.rating ? venue.rating : 'Novo'}</span></div>
      {venue.amenities?.length > 0 && <div><p className="font-display text-xs tracking-widest text-ink mb-3">COMODIDADES</p><div className="flex flex-wrap gap-2">{venue.amenities.map((amenity)=><span key={amenity} className="text-xs bg-paperdim text-inksoft rounded-full px-3 py-1.5">{({iluminacao:'Iluminação',vestiario:'Vestiário',churrasqueira:'Churrasqueira',estacionamento:'Estacionamento'})[amenity] || amenity}</span>)}</div></div>}
      <div><p className="font-display text-xs tracking-widest mb-2">HORÁRIOS E PREÇOS</p><div className="divide-y divide-line border-y border-line">{venue.slots?.length ? venue.slots.map((slot) => <div key={slot.id || slot.label} className="py-3 flex justify-between gap-2 text-sm"><span>{slot.label}</span><span className="text-xs text-inksoft">{slot.kind === 'pico' ? 'Pico' : slot.kind === 'ocioso' ? 'Ocioso' : 'Normal'}</span><span className="font-display">{formatPrice(slot)}</span></div>) : <p className="py-3 text-xs text-inksoft">Horários sob consulta.</p>}</div></div>
      <div className="bg-ambertint rounded-xl p-3 text-[11px] text-inksoft">Cancelamento livre até 24h antes; entre 24h e 6h reembolso de 50%; menos de 6h, sem reembolso.</div>
      <button onClick={onReserve} className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl transition">{venue.category === 'cedido' ? 'CONSULTAR DISPONIBILIDADE' : 'RESERVAR & DIVIDIR'}</button>
    </div>
  </Modal>;
}
