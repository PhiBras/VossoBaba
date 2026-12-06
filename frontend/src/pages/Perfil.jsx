import { useEffect, useState } from 'react';
import { Check, LogOut, Trash2, Upload } from 'lucide-react';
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
  return <AppLayout>
    <section className="bg-pitch text-mist relative overflow-hidden">
      <div className="absolute inset-0 turf-dots opacity-30"/>
      <div className="relative max-w-6xl mx-auto px-5 py-10 flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
        <div className="relative w-16 h-16 shrink-0">
          {user?.avatar_url ? <img src={user.avatar_url} alt="Foto do perfil" className="w-16 h-16 rounded-full object-cover"/> : <div className="w-16 h-16 rounded-full bg-amber text-void flex items-center justify-center font-display">{displayName.split(' ').slice(0,2).map((word)=>word[0]).join('').toUpperCase()}</div>}
          <label className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-mist text-pitch flex items-center justify-center cursor-pointer" title="Enviar foto">
            <Upload className="w-3.5 h-3.5"/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatar} className="sr-only"/>
          </label>
        </div>
        <div>
          <h1 className="font-display text-3xl tracking-wide">{displayName}</h1>
          <p className="text-xs text-mist/80 mt-1">Posição preferida: {position}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs mt-3">
            <span>Fair Play <b>{stats?.fair_play_avg?.toFixed(1) ?? '—'}</b></span>
            <span>Assiduidade <b>{stats ? `${(stats.attendance_score * 20).toFixed(0)}%` : '—'}</b></span>
            <span>{stats?.games_played ?? '—'} babas</span>
          </div>
          <div className="flex gap-2 mt-4 text-[11px] flex-wrap">
            <span className="bg-mist/15 px-2.5 py-1 rounded-full flex gap-1"><Check className="w-3 h-3"/>{user?.cpf ? `CPF ${user.cpf}` : 'CPF não informado'}</span>
            <span className="bg-mist/15 px-2.5 py-1 rounded-full flex gap-1"><Check className="w-3 h-3"/>{user?.phone_verified ? 'Telefone verificado' : 'Telefone não verificado'}</span>
            {stats?.vip_pro && !stats?.badges?.some((badge) => badge.code === 'vip_pro') && <span className="bg-amber text-void px-2.5 py-1 rounded-full font-semibold">VIP PRO</span>}
            {(stats?.badges || []).map((badge) => <span key={badge.code} className="bg-amber text-void px-2.5 py-1 rounded-full font-semibold">{badgeLabels[badge.code] || badge.code}</span>)}
          </div>
        </div>
      </div>
    </section>
    <section className="max-w-2xl mx-auto px-5 py-10 space-y-6">
      <form onSubmit={submit} className="bg-surface border border-line rounded-2xl p-5 sm:p-7 card space-y-5">
        <p className="font-display text-sm tracking-widest">EDITAR PERFIL</p>
        {loading || isUserLoading ? <p className="text-sm text-inksoft">Carregando perfil…</p> : <>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="text-xs text-inksoft">Nome<input required value={name} onChange={(e)=>setName(e.target.value)} className="mt-1.5 w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30"/></label>
            <label className="text-xs text-inksoft">Posição<select value={position} onChange={(e)=>setPosition(e.target.value)} className="mt-1.5 w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30">{Object.entries(positionsByModality).map(([modality, options])=><optgroup key={modality} label={modalityLabels[modality]}>{options.map((option)=><option key={`${modality}-${option}`}>{option}</option>)}</optgroup>)}<optgroup label="Posições de cadastros anteriores">{legacyPositions.map((option)=><option key={option}>{option}</option>)}</optgroup></select></label>
            <label className="text-xs text-inksoft">Chave Pix<input value={pix} onChange={(e)=>setPix(e.target.value)} className="mt-1.5 w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30"/></label>
            <label className="text-xs text-inksoft">Nível<select value={level} onChange={(e)=>setLevel(e.target.value)} className="mt-1.5 w-full bg-paperdim border border-line rounded-xl px-3 py-2.5 text-ink focus:outline-none focus:ring-2 focus:ring-pitch/30"><option>Intermediário</option><option>Avançado</option><option>Iniciante</option></select></label>
          </div>
          <button disabled={saving} className="bg-pitch text-mist font-display text-xs px-6 py-3 rounded-xl disabled:opacity-50">{saving?'SALVANDO…':'SALVAR ALTERAÇÕES'}</button>
        </>}
      </form>
      <div className="bg-surface border border-line rounded-2xl p-7 card space-y-5">
        <p className="font-display text-sm tracking-widest">CONTA E SEGURANÇA</p>
        <label className="flex justify-between items-center text-sm"><span>Notificações por e-mail e push</span><input type="checkbox" checked={notifications} onChange={(e)=>setNotifications(e.target.checked)}/></label>
        <p className="text-xs text-inksoft">A preferência será salva junto com as alterações do perfil.</p>
        <div className="flex gap-3 border-t border-line pt-5">
          <button onClick={logout} className="flex-1 bg-paperdim py-3 rounded-xl text-xs font-display flex justify-center gap-2"><LogOut className="w-4 h-4"/>SAIR</button>
          <button onClick={()=>setDeleting((value)=>!value)} className="flex-1 bg-rusttint text-rust py-3 rounded-xl text-xs font-display flex justify-center gap-2"><Trash2 className="w-4 h-4"/>EXCLUIR CONTA</button>
        </div>
        {deleting && <form onSubmit={handleDelete} className="border-t border-line pt-5 space-y-3">
          <p className="text-sm text-rust">A exclusão desativa sua conta e anonimiza seus dados.</p>
          <label className="block text-xs text-inksoft">Senha (se cadastrada)<input type="password" value={deletePassword} onChange={(e)=>setDeletePassword(e.target.value)} className="mt-1.5 w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"/></label>
          <label className="block text-xs text-inksoft">Ou digite EXCLUIR<input value={deleteConfirmation} onChange={(e)=>setDeleteConfirmation(e.target.value)} className="mt-1.5 w-full bg-paperdim rounded-xl px-3 py-2.5 text-ink"/></label>
          <button disabled={deleting} className="w-full bg-rust text-mist py-3 rounded-xl text-xs font-display disabled:opacity-50">{deleting?'EXCLUINDO…':'CONFIRMAR EXCLUSÃO'}</button>
        </form>}
      </div>
      {stats?.recent_matches?.length > 0 && <div className="bg-surface border border-line rounded-2xl p-7 card space-y-3">
        <p className="font-display text-sm tracking-widest">ÚLTIMAS PARTIDAS</p>
        {stats.recent_matches.map((match)=><div key={`${match.id}-${match.attendance_status}`} className="flex justify-between gap-3 border-b border-line pb-2 text-xs">
          <span>{match.title} · {match.venue?.name || 'Local indisponível'}</span>
          <span className="text-inksoft">{new Date(match.starts_at).toLocaleDateString('pt-BR')}</span>
        </div>)}
      </div>}
    </section>
  </AppLayout>;
}
