import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShieldAlert, Sparkles, Star } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import {
  getMatch,
  getMyRatings,
  recordMatchStrike,
  submitMatchHighlight,
  submitMatchRatings,
  submitVenueReview
} from '../services/matches.js';

const ratingTags = ['Joga limpo', 'Respeitoso', 'Pontual', 'Boa comunicação'];
const highlightCategories = [
  ['craque', 'Craque da partida'],
  ['artilheiro', 'Artilheiro'],
  ['garcom', 'Garçom'],
  ['paredao', 'Paredão']
];

export default function Avaliar() {
  const { matchId } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [match, setMatch] = useState(null);
  const [existingRatings, setExistingRatings] = useState([]);
  const [ratings, setRatings] = useState({});
  const [highlights, setHighlights] = useState({});
  const [condition, setCondition] = useState('perfeita');
  const [strikeTarget, setStrikeTarget] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getMatch(matchId).then(async (result) => {
      if (!active) return;
      setMatch(result);
      if (result.players.some((player) => player.userId === user?.id && player.status === 'presente')) {
        try {
          const submitted = await getMyRatings(matchId);
          if (active) setExistingRatings(submitted);
        } catch (error) {
          if (active) showToast(error.message);
        }
      }
    }).catch((error) => {
      if (active) showToast(error.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [matchId, showToast, user?.id]);

  const presentPlayers = useMemo(() =>
    (match?.players || []).filter((player) => player.status === 'presente'), [match]);
  const playersToRate = presentPlayers.filter((player) => player.userId !== user?.id);
  const isOrganizer = match?.organizer?.id === user?.id;
  const hasSubmitted = existingRatings.length > 0;

  const updateRating = (userId, changes) => {
    setRatings((current) => ({
      ...current,
      [userId]: { stars: 5, tags: [], ...current[userId], ...changes }
    }));
  };

  const toggleTag = (playerId, tag) => {
    const currentTags = ratings[playerId]?.tags || [];
    updateRating(playerId, {
      tags: currentTags.includes(tag) ? currentTags.filter((item) => item !== tag) : [...currentTags, tag]
    });
  };

  const submit = async () => {
    if (saving || hasSubmitted) return;
    setSaving(true);
    try {
      const actions = [];
      if (playersToRate.length) {
        actions.push(submitMatchRatings(matchId, playersToRate.map((player) => ({
          rated_user_id: player.userId,
          stars: ratings[player.userId]?.stars || 5,
          tags: ratings[player.userId]?.tags || []
        }))));
      }
      if (match.venue?.id) actions.push(submitVenueReview(matchId, condition));
      for (const [category, nomineeId] of Object.entries(highlights)) {
        if (nomineeId) actions.push(submitMatchHighlight(matchId, category, nomineeId));
      }
      if (!actions.length) {
        showToast('Selecione uma avaliação para enviar.');
        return;
      }
      await Promise.all(actions);
      if (playersToRate.length) setExistingRatings([{ submitted: true }]);
      showToast('Avaliação da partida enviada.');
    } catch (error) {
      showToast(error.message);
    } finally {
      setSaving(false);
    }
  };

  const submitStrike = async () => {
    if (!strikeTarget) {
      showToast('Selecione o jogador que faltou.');
      return;
    }
    try {
      await recordMatchStrike(matchId, strikeTarget);
      setMatch(await getMatch(matchId));
      setStrikeTarget('');
      showToast('Furo registrado e assiduidade atualizada.');
    } catch (error) {
      showToast(error.message);
    }
  };

  return <AppLayout>
    <section className="max-w-xl mx-auto px-5 py-10 sm:py-12">
      <div className="bg-surface border border-line rounded-2xl p-5 sm:p-7 card space-y-7">
        <p className="font-display text-xs tracking-widest text-pitch">AVALIAÇÃO PÓS-JOGO</p>
        {loading ? <p className="text-sm text-inksoft">Carregando partida…</p> : !match ? (
          <p className="text-sm text-inksoft">Partida não encontrada.</p>
        ) : <>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl tracking-wide">{match.title}</h1>
            <p className="text-xs text-inksoft mt-1">{new Date(match.startsAt).toLocaleString('pt-BR')}</p>
          </div>
          {hasSubmitted ? <p className="rounded-xl bg-pitchtint p-4 text-sm text-pitch">Sua avaliação de jogadores já foi enviada. Obrigado por participar.</p> : (
            <div className="space-y-5">
              {playersToRate.length ? playersToRate.map((player) => {
                const playerRating = ratings[player.userId] || { stars: 5, tags: [] };
                return <article key={player.userId} className="bg-paperdim border border-line rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-sm">{player.name}</p>
                    <div className="flex gap-1">{[1, 2, 3, 4, 5].map((value) => (
                      <button key={value} onClick={() => updateRating(player.userId, { stars: value })}
                        aria-label={`${value} estrelas para ${player.name}`}>
                        <Star className={`w-5 h-5 ${value <= playerRating.stars ? 'fill-amber text-amber' : 'text-inksoft'}`}/>
                      </button>
                    ))}</div>
                  </div>
                  <div className="flex gap-2 flex-wrap">{ratingTags.map((tag) => (
                    <button key={tag} onClick={() => toggleTag(player.userId, tag)}
                      className={`text-xs px-3 py-1.5 rounded-full ${playerRating.tags.includes(tag) ? 'bg-pitch text-mist' : 'bg-paperdim text-ink'}`}>
                      {tag}
                    </button>
                  ))}</div>
                </article>;
              }) : <p className="text-sm text-inksoft">Não há outros jogadores presentes para avaliar.</p>}

              {match.venue?.id && <label className="block text-sm">Avaliar o local
                <select value={condition} onChange={(event) => setCondition(event.target.value)}
                  className="mt-2 w-full bg-paperdim text-ink border border-line rounded-xl px-3 py-2.5">
                  <option value="perfeita">Condição perfeita</option>
                  <option value="grama_desgastada">Grama desgastada</option>
                  <option value="iluminacao_fraca">Iluminação fraca</option>
                </select>
              </label>}

              <div>
                <p className="font-display text-sm tracking-wide flex gap-2"><Sparkles className="w-4 h-4 text-amber"/>DESTAQUES DA PARTIDA</p>
                <div className="grid sm:grid-cols-2 gap-3 mt-3">{highlightCategories.map(([category, label]) => (
                  <label key={category} className="text-xs text-inksoft">{label}
                    <select value={highlights[category] || ''} onChange={(event) => setHighlights((current) => ({
                      ...current, [category]: event.target.value
                    }))} className="mt-1 w-full bg-paperdim text-ink border border-line rounded-xl px-3 py-2">
                      <option value="">Não indicar</option>
                      {presentPlayers.filter((player) => player.userId !== user?.id).map((player) => (
                        <option key={player.userId} value={player.userId}>{player.name}</option>
                      ))}
                    </select>
                  </label>
                ))}</div>
              </div>
              <button onClick={submit} disabled={saving}
                className="w-full bg-pitch hover:bg-pitchlight text-mist font-display tracking-widest text-sm py-3.5 rounded-xl disabled:opacity-50 transition">
                {saving ? 'ENVIANDO…' : 'ENVIAR AVALIAÇÃO'}
              </button>
            </div>
          )}

          {isOrganizer && match.players.some((player) => player.status === 'confirmado') && (
            <div className="bg-rusttint rounded-xl p-4 space-y-3">
              <p className="font-display text-sm flex gap-2 text-rust"><ShieldAlert className="w-4 h-4"/>REGISTRAR FURO</p>
              <p className="text-xs text-inksoft">Marque apenas quem não compareceu. O registro reduz a assiduidade e pode gerar bloqueio temporário.</p>
              <div className="flex gap-2">
                <select value={strikeTarget} onChange={(event) => setStrikeTarget(event.target.value)}
                  className="flex-1 bg-surface text-ink border border-line rounded-xl px-3 py-2 text-sm">
                  <option value="">Selecionar jogador</option>
                  {match.players.filter((player) => player.status === 'confirmado').map((player) => (
                    <option key={player.userId} value={player.userId}>{player.name}</option>
                  ))}
                </select>
                <button onClick={submitStrike} className="bg-rust text-mist rounded-xl px-4 text-xs font-display">REGISTRAR</button>
              </div>
            </div>
          )}
        </>}
        <Link to="/meus-babas" className="block text-center text-xs text-pitch underline">Voltar aos meus babas</Link>
      </div>
    </section>
  </AppLayout>;
}
