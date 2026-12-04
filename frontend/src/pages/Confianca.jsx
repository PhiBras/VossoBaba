import { Activity, Fingerprint, QrCode, Vault } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import MatchCheckinPanel from '../components/MatchCheckinPanel.jsx';
import ModalPagamento from '../components/modals/ModalPagamento.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { listMyMatches } from '../services/matches.js';
import { getPayment } from '../services/payments.js';

export default function Confianca() {
  const { showToast } = useToast();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payment, setPayment] = useState(null);

  const reload = useCallback(async () => {
    try {
      setMatches(await listMyMatches());
    } catch (error) {
      showToast(error.message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { reload(); }, [reload]);

  const openPayment = async (paymentId) => {
    try {
      setPayment(await getPayment(paymentId));
    } catch (error) {
      showToast(error.message);
    }
  };

  return <AppLayout><section className="max-w-6xl mx-auto px-5 py-12 space-y-10"><div><p className="font-display text-xs tracking-widest text-pitch mb-2">CONFIANÇA</p><h1 className="font-display text-3xl">Sem calote, sem furo, sem climão.</h1><p className="text-sm text-inksoft mt-2">Três camadas de proteção para quem organiza e para quem entra na vaga.</p></div><div className="grid sm:grid-cols-3 gap-5">{[
    [Fingerprint,'IDENTIDADE VALIDADA','CPF, telefone e foto são conferidos antes do acesso.'],
    [Vault,'CUSTÓDIA PIX','A taxa fica retida até o check-in confirmado.'],
    [QrCode,'CHECK-IN POR QR CODE','A presença é validada na entrada do campo.']
  ].map(([Icon,title,text])=><article key={title} className="bg-surface border border-line rounded-2xl p-5 card"><div className="w-11 h-11 rounded-full bg-pitchtint flex items-center justify-center"><Icon className="w-5 h-5 text-pitch"/></div><p className="font-display mt-3">{title}</p><p className="text-xs text-inksoft mt-2">{text}</p></article>)}</div><div className="grid md:grid-cols-2 gap-6"><article className="bg-surface border border-line rounded-2xl p-6 card"><p className="font-display text-sm flex gap-2"><Activity className="w-4 h-4 text-pitch"/>SCORE DE ASSIDUIDADE</p><p className="text-xs text-inksoft mt-3">Toda partida gera uma nota de comparecimento e fair play. Furos derrubam o score.</p><div className="mt-4 space-y-2"><div className="flex justify-between text-xs bg-ambertint rounded-xl px-4 py-3"><span>1º furo</span><b className="text-amber">−1.0 no score</b></div><div className="flex justify-between text-xs bg-rusttint rounded-xl px-4 py-3"><span>3º furo em 30 dias</span><b className="text-rust">Bloqueio de 7 dias</b></div></div></article><article className="bg-pitch rounded-2xl p-6 text-mist relative overflow-hidden"><div className="absolute inset-0 turf-dots opacity-30"/><div className="relative"><p className="font-display text-sm flex gap-2"><QrCode className="w-4 h-4"/>CHECK-IN DE PARTIDAS</p>{loading ? <p className="text-xs mt-3">Carregando…</p> : matches.filter((match) => match.myStatus).length ? <div className="mt-4 space-y-3">{matches.filter((match) => match.myStatus).map((match) => <div key={match.id} className="rounded-xl bg-mist p-3 text-void"><p className="text-xs font-semibold">{match.title}</p><MatchCheckinPanel match={match} onPay={() => openPayment(match.myPayment?.id)} onRefresh={reload}/></div>)}</div> : <p className="text-xs text-mist/80 mt-3">Nenhum check-in disponível no momento.</p>}</div></article></div></section><ModalPagamento open={Boolean(payment)} payment={payment} onClose={() => setPayment(null)} onPaid={() => { showToast('Pagamento confirmado. Sua vaga está garantida.'); setPayment(null); reload(); }}/></AppLayout>;
}
