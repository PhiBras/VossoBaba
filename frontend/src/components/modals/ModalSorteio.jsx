import { useEffect, useState } from 'react';
import Modal from '../ui/Modal.jsx';

export default function ModalSorteio({ open, match, onClose }) {
  const [teams,setTeams]=useState({verde:[],preto:[]});
  useEffect(()=>{if(match) sort();},[match]);
  const sort=()=>{const players=match?.players?.filter((p)=>p.paid)||[]; const verde=[],preto=[]; players.forEach((player,index)=>((index%2===0)?verde:preto).push(player)); setTeams({verde,preto});};
  const team=(players,label,color)=><div><p className={`font-display text-xs ${color}`}>{label}</p><div className="mt-2 space-y-1">{players.map((player)=><div key={player.name} className="bg-paperdim rounded-lg px-3 py-2 text-xs">{player.name}</div>)}</div></div>;
  return <Modal open={open} onClose={onClose} eyebrow="SORTEIO AUTOMÁTICO" title="Times equilibrados"><div className="p-6"><div className="grid grid-cols-2 gap-3">{team(teams.verde,'TIME VERDE','text-pitch')}{team(teams.preto,'TIME PRETO','text-inksoft')}</div><button onClick={sort} className="mt-5 w-full bg-pitch text-mist font-display text-sm py-3 rounded-xl">SORTEAR NOVAMENTE</button></div></Modal>;
}
