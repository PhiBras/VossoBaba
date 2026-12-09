import { Activity, Fingerprint, QrCode, Vault } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import PlayerPresenceQr from '../components/PlayerPresenceQr.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { listMyMatches } from '../services/matches.js';
import { getMyStats } from '../services/users.js';
import { getPlayerCheckinState } from '../utils/playerCheckin.js';

const badgeLabels = {
  vip_pro: 'VIP PRO',
  fair_play: 'Fair Play',
  assiduo: 'Assíduo'
};

export default function Confianca() {
  const { showToast } = useToast();
  const [matches, setMatches] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const [myMatches, myStats] = await Promise.all([listMyMatches(), getMyStats()]);
      setMatches(myMatches);
      setStats(myStats);
    } catch (error) {
      showToast(error.message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { reload(); }, [reload]);

  const badgeCodes = new Set((stats?.badges || []).map((badge) => badge.code));
  const nextPresenceMatch = matches
    .filter((match) => getPlayerCheckinState(match))
    .sort((left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime())[0];

  return <AppLayout>
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-6 lg:space-y-8">
      <div className="relative overflow-hidden rounded-2xl bg-pitch p-6 sm:p-8 lg:p-10 text-mist">
        <div className="absolute inset-0 turf-dots opacity-30"/>
        <div className="relative">
        <p className="font-display text-xs tracking-widest text-amber mb-2">CONFIANÇA</p>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide">Mais confiança em cada partida.</h1>
        <p className="text-sm text-mist/80 mt-3 max-w-2xl">Recursos de custódia, check-in e reputação para organizar e participar.</p>
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">{[
        [Fingerprint, 'CPF VALIDADO NO CADASTRO', 'O CPF é validado no cadastro.'],
        [Vault, 'PIX EM CUSTÓDIA', 'Os pagamentos ficam em custódia até a finalização da partida.'],
        [QrCode, 'CHECK-IN POR QR CODE', 'A presença é validada na entrada do campo.']
      ].map(([Icon, title, text]) => <article key={title} className="bg-surface border border-line rounded-2xl p-5 lg:p-6 card">
        <div className="w-11 h-11 rounded-full bg-pitchtint flex items-center justify-center"><Icon className="w-5 h-5 text-pitch"/></div>
        <p className="font-display tracking-wide mt-4">{title}</p><p className="text-xs text-inksoft mt-2 leading-relaxed">{text}</p>
      </article>)}</div>
      <div className="grid lg:grid-cols-2 gap-6 lg:gap-8">
        <article className="bg-surface border border-line rounded-2xl p-5 lg:p-6 card">
          <p className="font-display text-sm tracking-wide flex gap-2 mb-6"><Activity className="w-4 h-4 text-pitch"/>SUA REPUTAÇÃO</p>
          {loading ? <p className="text-xs text-inksoft mt-3">Carregando estatísticas…</p> : <>
            <div className="grid grid-cols-2 gap-4 lg:gap-6">
              <div className="bg-paperdim rounded-xl p-3"><p className="text-xs text-inksoft">Fair Play</p><p className="font-display text-xl">{stats?.fair_play_avg?.toFixed(1) || '0.0'}</p><p className="text-[10px] text-inksoft">{stats?.fair_play_count || 0} avaliações</p></div>
              <div className="bg-paperdim rounded-xl p-3"><p className="text-xs text-inksoft">Assiduidade</p><p className="font-display text-xl">{stats ? `${(stats.attendance_score * 20).toFixed(0)}%` : '—'}</p></div>
              <div className="bg-paperdim rounded-xl p-3"><p className="text-xs text-inksoft">Jogos realizados</p><p className="font-display text-xl">{stats?.games_played || 0}</p></div>
              <div className="bg-paperdim rounded-xl p-3"><p className="text-xs text-inksoft">Furos</p><p className="font-display text-xl">{stats?.strikes_total || 0}</p></div>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">{[...badgeCodes].map((code) => <span key={code} className="rounded-full bg-ambertint text-amber px-3 py-1 text-[10px] font-semibold">{badgeLabels[code] || code}</span>)}</div>
            <p className="text-xs text-inksoft mt-4">Cada furo reduz um ponto da assiduidade; três em 30 dias podem gerar bloqueio de sete dias.</p>
            {stats?.strike_history?.length > 0 && <div className="mt-4 border-t border-line pt-3">
              <p className="font-display text-xs mb-2">HISTÓRICO DE FUROS</p>
              {stats.strike_history.slice(0, 5).map((strike) => <p key={strike.id} className="flex justify-between gap-2 text-[11px] text-inksoft py-1">
                <span>{strike.match?.title || 'Partida'} · {strike.source === 'auto' ? 'automático' : strike.source}</span>
                <span>{new Date(strike.created_at).toLocaleDateString('pt-BR', { timeZone: 'America/Bahia' })}</span>
              </p>)}
            </div>}
          </>}
        </article>
        <article className="min-w-0 bg-surface border border-line rounded-2xl p-5 lg:p-6 text-ink card">
          <p className="font-display text-sm tracking-wide flex gap-2 mb-6"><QrCode className="w-4 h-4 text-pitch"/>SEU QR DE PRESENÇA</p>
          {loading ? <p className="text-sm text-inksoft">Carregando…</p> : nextPresenceMatch ? <div className="min-w-0">
            <h2 className="break-words font-display text-lg">{nextPresenceMatch.title}</h2>
            <p className="mt-1 break-words text-sm text-inksoft">{nextPresenceMatch.venue?.name || 'Local a combinar'} · {new Date(nextPresenceMatch.startsAt).toLocaleString('pt-BR', { timeZone: 'America/Bahia' })}</p>
            <PlayerPresenceQr match={nextPresenceMatch} size={264}/>
            <Link to="/meus-babas" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-pitch underline underline-offset-4">Ver todos em Meus babas</Link>
          </div> : <div>
            <p className="text-sm text-inksoft">Você não tem nenhum baba confirmado. Reserve uma vaga em Montar time.</p>
            <Link to="/montar-time" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-pitch px-5 py-3 text-sm font-display text-white">Montar time</Link>
          </div>}
        </article>
      </div>
    </section>
  </AppLayout>;
}
