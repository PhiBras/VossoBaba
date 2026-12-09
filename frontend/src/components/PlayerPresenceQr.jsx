import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Copy, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '../contexts/ToastContext.jsx';
import { getMyCheckin } from '../services/matches.js';
import { getPlayerCheckinState } from '../utils/playerCheckin.js';

function formatTime(value) {
  return new Date(value).toLocaleTimeString('pt-BR', { timeZone: 'America/Bahia', hour: '2-digit', minute: '2-digit' });
}

export default function PlayerPresenceQr({ match, collapsible = false, size = 200 }) {
  const { showToast } = useToast();
  const [checkin, setCheckin] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(Date.now());
  const state = getPlayerCheckinState(match, now);
  const showQr = state === 'qr';

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    if (!showQr || (collapsible && !expanded)) {
      setCheckin(null);
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    getMyCheckin(match.id)
      .then((result) => {
        if (active) setCheckin(result);
      })
      .catch((error) => {
        if (active) showToast(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [collapsible, expanded, match.id, showQr, showToast]);

  if (state === 'present') {
    return <p className="inline-flex min-h-11 items-center gap-2 rounded-full bg-pitchtint px-4 py-2 text-sm font-semibold text-pitch"><CheckCircle2 className="h-4 w-4"/>Presença confirmada</p>;
  }
  if (!showQr) return null;

  return <section className="mt-4 min-w-0 rounded-2xl border border-line bg-paperdim p-5 text-center text-ink">
    {collapsible ? <button type="button" onClick={() => setExpanded((value) => !value)}
      aria-expanded={expanded} className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-display text-sm tracking-wide">
      <span className="flex items-center gap-2"><QrCode className="h-4 w-4 text-pitch"/> {expanded ? 'Ocultar QR de presença' : 'Mostrar QR de presença'}</span>
      {expanded ? <ChevronUp className="h-4 w-4"/> : <ChevronDown className="h-4 w-4"/>}
    </button> : <p className="font-display text-sm tracking-wide">SEU QR DE PRESENÇA</p>}
    {(!collapsible || expanded) && <div className="mt-4">
      {loading && <p className="text-sm text-inksoft">Carregando seu QR…</p>}
      {!loading && checkin && <>
        <div className="mx-auto w-fit max-w-full rounded-xl bg-white p-3">
          <QRCodeSVG value={checkin.checkin_token} size={size} style={{ maxWidth: '100%', height: 'auto' }} />
        </div>
        <p className="mt-4 break-all font-mono text-xs">{checkin.checkin_token}</p>
        {collapsible && <button type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(checkin.checkin_token);
            showToast('Token de check-in copiado.');
          } catch (error) {
            showToast(`Não foi possível copiar o token: ${error.message}`);
          }
        }} className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm text-pitch"><Copy className="h-4 w-4"/>Copiar token</button>}
        <p className="mt-3 break-words text-sm text-inksoft">O check-in abre às {formatTime(checkin.opens_at)} e fecha às {formatTime(checkin.closes_at)}.</p>
      </>}
    </div>}
  </section>;
}
