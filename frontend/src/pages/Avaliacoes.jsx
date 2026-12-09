import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Check, Clock3, Star } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { getMyRatings, listMyMatches } from '../services/matches.js';

export default function Avaliacoes() {
  const { showToast } = useToast();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadEvaluations = async () => {
      setLoading(true);
      setError('');
      try {
        const recentMatches = (await listMyMatches())
          .filter((match) => match.status === 'encerrado' && match.myStatus === 'presente')
          .slice(0, 10);
        const evaluations = await Promise.all(recentMatches.map(async (match) => ({
          match,
          evaluated: (await getMyRatings(match.id)).length > 0
        })));
        if (active) setMatches(evaluations);
      } catch (loadError) {
        if (active) {
          setError(loadError.message);
          showToast(loadError.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadEvaluations();
    return () => { active = false; };
  }, [showToast]);

  return <AppLayout>
    <section className="relative overflow-hidden bg-[#030806] text-white">
      <img src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45"/>
      <div className="absolute inset-0 bg-gradient-to-r from-[#030806]/95 via-[#030806]/70 to-pitch/45"/>
      <div className="absolute inset-0 turf-dots opacity-30"/>
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <p className="font-display text-xs tracking-widest text-lime mb-2">PÓS-JOGO</p>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide">Suas avaliações</h1>
        <p className="mt-2 max-w-xl text-sm text-white/75">Avalie quem esteve em campo e ajude a manter o respeito em cada baba.</p>
      </div>
    </section>
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-6">
      {loading ? [1, 2, 3].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl border border-line bg-surface"/>) :
        error ? <div role="alert" className="rounded-2xl border border-rust/30 bg-rusttint p-5 text-sm text-rust">{error}</div> :
          matches.length ? matches.map(({ match, evaluated }) => (
            <Link key={match.id} to={`/avaliar/${match.id}`} className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 lg:p-6 card transition hover:border-pitch">
              <div className="min-w-0">
                <p className="truncate font-display text-lg text-ink">{match.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-inksoft"><CalendarDays className="h-3.5 w-3.5"/>{new Date(match.startsAt).toLocaleDateString('pt-BR', { timeZone: 'America/Bahia' })} · {match.venue?.name || 'Local indisponível'}</p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold ${evaluated ? 'bg-pitchtint text-pitch' : 'bg-ambertint text-amber'}`}>
                {evaluated ? <><Check className="mr-1 inline h-3 w-3"/>Avaliado</> : <><Clock3 className="mr-1 inline h-3 w-3"/>Pendente</>}
              </span>
            </Link>
          )) : <div className="rounded-2xl border border-dashed border-line p-10 text-center">
            <Star className="mx-auto h-7 w-7 text-amber"/>
            <p className="mt-3 font-display text-lg text-ink">Nenhuma avaliação pendente</p>
            <p className="mt-1 text-sm text-inksoft">Partidas encerradas em que você esteve presente aparecerão aqui.</p>
          </div>}
    </section>
  </AppLayout>;
}
