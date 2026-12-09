import { useEffect, useState } from 'react';
import { BadgeCheck, CalendarDays, LogOut, ShieldCheck, Star, Trash2, Trophy, Upload } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { deleteMe, getMyStats } from '../services/users.js';
import { legacyPositions, modalityLabels, positionsByModality } from '../utils/positions.js';

const badgeLabels = { vip_pro: 'VIP PRO', fair_play: 'Fair Play', assiduo: 'Assíduo' };

export default function Perfil() {
  const { user, logout, isUserLoading, updateProfile, updateAvatar } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [name, setName] = useState(user?.name || '');
  const [position, setPosition] = useState(user?.preferred_position || 'Meia-Atacante');
  const [level, setLevel] = useState('Intermediário');
  const [pix, setPix] = useState('');
  const [notifications, setNotifications] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    setName(user.name || '');
    setPosition(user.preferred_position || 'Meia-Atacante');
    setLevel(user.skill_level || 'Intermediário');
    setPix(user.pix_key || '');
    setNotifications(user.notifications_enabled);
    setLoading(true);
    getMyStats()
      .then(setStats)
      .catch((error) => showToast(error.message))
      .finally(() => setLoading(false));
  }, [user, isUserLoading, showToast]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name,
        preferred_position: position,
        skill_level: level,
        pix_key: pix || null,
        notifications_enabled: notifications
      });
      showToast('Perfil atualizado com sucesso.');
    } catch (error) {
      showToast(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await updateAvatar(file);
      showToast('Foto de perfil atualizada.');
    } catch (error) {
      showToast(error.message);
    } finally {
      event.target.value = '';
    }
  };

  const handleDelete = async (event) => {
    event.preventDefault();
    if (!deletePassword && deleteConfirmation !== 'EXCLUIR') {
      showToast('Informe sua senha ou digite EXCLUIR.');
      return;
    }
    setDeleting(true);
    try {
      await deleteMe(deletePassword ? { password: deletePassword } : { confirmation: deleteConfirmation });
      logout();
    } catch (error) {
      showToast(error.message);
    } finally {
      setDeleting(false);
    }
  };

  const displayName = user?.name || name || 'Jogador';
  const avatarUrl = user?.avatar_url && user.avatar_url !== failedAvatarUrl ? user.avatar_url : null;
  return <AppLayout>
    <section className="relative overflow-hidden bg-[#030806] text-white">
      <img src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1600&q=80" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45"/>
      <div className="absolute inset-0 bg-gradient-to-r from-[#030806]/95 via-[#030806]/75 to-pitch/45"/>
      <div className="absolute inset-0 turf-dots opacity-25"/>
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="flex flex-col sm:flex-row gap-5 sm:gap-7 items-start">
          <div className="relative w-20 h-20 shrink-0">
            {avatarUrl ? <img src={avatarUrl} alt="Foto do perfil" onError={() => setFailedAvatarUrl(avatarUrl)} className="w-20 h-20 rounded-full object-cover ring-2 ring-white/30"/> : <div className="w-20 h-20 rounded-full bg-pitch text-white flex items-center justify-center font-display text-xl">{displayName.split(' ').slice(0,2).map((word)=>word[0]).join('').toUpperCase()}</div>}
            <label className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-surface text-pitch flex items-center justify-center cursor-pointer ring-2 ring-[#030806]" title="Enviar foto">
              <Upload className="w-4 h-4"/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatar} className="sr-only"/>
            </label>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-xs tracking-widest text-lime mb-1">SEU PERFIL</p>
            <h1 className="font-display text-3xl sm:text-4xl tracking-wide">{displayName}</h1>
            <p className="text-sm text-white/70 mt-1">{position}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-5 max-w-xl">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-white/60"><Star className="h-3 w-3 text-amber"/>Fair Play</p><p className="mt-1 font-display text-2xl tabular-nums">{stats?.fair_play_avg?.toFixed(1) ?? '—'}</p></div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-white/60"><ShieldCheck className="h-3 w-3 text-pitchlight"/>Assiduidade</p><p className="mt-1 font-display text-2xl tabular-nums">{stats ? `${(stats.attendance_score * 20).toFixed(0)}%` : '—'}</p></div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-white/60"><CalendarDays className="h-3 w-3 text-lime"/>Partidas</p><p className="mt-1 font-display text-2xl tabular-nums">{stats?.games_played ?? '—'}</p></div>
            </div>
            <div className="flex flex-wrap gap-2 mt-4 text-[11px]">
              {user?.cpf && <span className="bg-white/10 px-2.5 py-1.5 rounded-full flex items-center gap-1.5"><BadgeCheck className="w-3.5 h-3.5 text-pitchlight"/>CPF {user.cpf}</span>}
              {user?.phone_verified && <span className="bg-white/10 px-2.5 py-1.5 rounded-full flex items-center gap-1.5"><BadgeCheck className="w-3.5 h-3.5 text-pitchlight"/>Telefone verificado</span>}
              {stats?.vip_pro && !stats?.badges?.some((badge) => badge.code === 'vip_pro') && <span className="bg-lime text-[#04130A] px-2.5 py-1.5 rounded-full font-semibold flex items-center gap-1"><Trophy className="h-3.5 w-3.5"/>VIP PRO</span>}
              {(stats?.badges || []).map((badge) => <span key={badge.code} className={`px-2.5 py-1.5 rounded-full font-semibold flex items-center gap-1 ${badge.code === 'vip_pro' ? 'bg-lime text-[#04130A]' : 'bg-pitch/20 text-pitchlight'}`}><Trophy className="h-3.5 w-3.5"/>{badgeLabels[badge.code] || badge.code}</span>)}
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-6">
      <form onSubmit={submit} className="bg-surface border border-line rounded-2xl p-5 lg:p-6 card space-y-5">
        <p className="font-display text-sm tracking-widest text-ink">EDITAR PERFIL</p>
        {loading || isUserLoading ? <p className="text-sm text-inksoft">Carregando perfil…</p> : <>
          <div className="grid lg:grid-cols-2 gap-6 lg:gap-8">
            <label className="text-xs text-inksoft">Nome<input required value={name} onChange={(e)=>setName(e.target.value)} className="mt-1.5 w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30"/></label>
            <label className="text-xs text-inksoft">Posição<select value={position} onChange={(e)=>setPosition(e.target.value)} className="mt-1.5 w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30">{Object.entries(positionsByModality).map(([modality, options])=><optgroup key={modality} label={modalityLabels[modality]}>{options.map((option)=><option key={`${modality}-${option}`}>{option}</option>)}</optgroup>)}<optgroup label="Posições de cadastros anteriores">{legacyPositions.map((option)=><option key={option}>{option}</option>)}</optgroup></select></label>
            <label className="text-xs text-inksoft">Chave Pix<input value={pix} onChange={(e)=>setPix(e.target.value)} className="mt-1.5 w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30"/></label>
            <label className="text-xs text-inksoft">Nível<select value={level} onChange={(e)=>setLevel(e.target.value)} className="mt-1.5 w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30"><option>Intermediário</option><option>Avançado</option><option>Iniciante</option></select></label>
          </div>
          <button disabled={saving} className="min-h-11 bg-pitch text-white font-display text-xs px-6 py-3 rounded-xl disabled:opacity-50">{saving?'SALVANDO…':'SALVAR ALTERAÇÕES'}</button>
        </>}
      </form>
      <div className="bg-surface border border-line rounded-2xl p-5 lg:p-6 card space-y-5">
        <p className="font-display text-sm tracking-widest text-ink">CONTA E SEGURANÇA</p>
        <label className="flex min-h-11 justify-between items-center text-sm"><span>Notificações por e-mail e push</span><input type="checkbox" checked={notifications} onChange={(e)=>setNotifications(e.target.checked)} className="h-5 w-5 accent-pitch"/></label>
        <p className="text-xs text-inksoft">A preferência será salva junto com as alterações do perfil.</p>
        <div className="flex gap-3 border-t border-line pt-5">
          <button onClick={logout} className="flex-1 min-h-11 bg-paperdim py-3 rounded-xl text-xs font-display flex justify-center items-center gap-2"><LogOut className="w-4 h-4"/>SAIR</button>
          <button onClick={()=>setDeleting((value)=>!value)} className="flex-1 min-h-11 bg-rusttint text-rust py-3 rounded-xl text-xs font-display flex justify-center items-center gap-2"><Trash2 className="w-4 h-4"/>EXCLUIR CONTA</button>
        </div>
        {deleting && <form onSubmit={handleDelete} className="border-t border-line pt-5 space-y-3">
          <p className="text-sm text-rust">A exclusão desativa sua conta e anonimiza seus dados.</p>
          <label className="block text-xs text-inksoft">Senha (se cadastrada)<input type="password" value={deletePassword} onChange={(e)=>setDeletePassword(e.target.value)} className="mt-1.5 w-full bg-paperdim rounded-xl px-3 py-2.5 text-base text-ink"/></label>
          <label className="block text-xs text-inksoft">Ou digite EXCLUIR<input value={deleteConfirmation} onChange={(e)=>setDeleteConfirmation(e.target.value)} className="mt-1.5 w-full bg-paperdim rounded-xl px-3 py-2.5 text-base text-ink"/></label>
          <button disabled={deleting} className="w-full bg-rust text-mist py-3 rounded-xl text-xs font-display disabled:opacity-50">{deleting?'EXCLUINDO…':'CONFIRMAR EXCLUSÃO'}</button>
        </form>}
      </div>
      {stats?.recent_matches?.length > 0 && <div className="bg-surface border border-line rounded-2xl p-5 lg:p-6 card space-y-3">
        <p className="font-display text-sm tracking-widest">ÚLTIMAS PARTIDAS</p>
        {stats.recent_matches.map((match)=><div key={`${match.id}-${match.attendance_status}`} className="flex justify-between gap-3 border-b border-line pb-2 text-xs">
          <span>{match.title} · {match.venue?.name || 'Local indisponível'}</span>
          <span className="text-inksoft">{new Date(match.starts_at).toLocaleDateString('pt-BR', { timeZone: 'America/Bahia' })}</span>
        </div>)}
      </div>}
    </section>
  </AppLayout>;
}
