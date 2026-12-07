'use client';
import { useEffect, useMemo, useState } from 'react';
import { catalog } from '@/lib/catalog';
type Progress = { owned:boolean; crown:boolean; phase:boolean; battle:boolean };
type Store = Record<string,Progress>;
const id=(code:string,name:string)=>`${code}-${name}`;
const initial:Store=Object.fromEntries(catalog.map(s=>[id(s.code,s.name),{owned:s.initiallyOwned,crown:false,phase:false,battle:false}]));
const achievements=[{id:'crown',label:'👑 Nv. 5'},{id:'phase',label:'1️⃣ Fase'},{id:'battle',label:'🏆 Battle Royale'}] as const;
export default function Home(){
 const [progress,setProgress]=useState<Store>(initial),[ready,setReady]=useState(false),[query,setQuery]=useState(''),[filter,setFilter]=useState('all');
 useEffect(()=>{try{const saved=localStorage.getItem('sprite-collection-v1');if(saved)setProgress({...initial,...JSON.parse(saved)});}catch{}setReady(true);},[]);
 useEffect(()=>{if(ready)localStorage.setItem('sprite-collection-v1',JSON.stringify(progress));},[progress,ready]);
 const items=useMemo(()=>catalog.filter(s=>{const p=progress[id(s.code,s.name)];const match=`${s.code} ${s.name}`.toLowerCase().includes(query.toLowerCase());return match&&(filter==='all'||(filter==='owned'&&p.owned)||(filter==='missing'&&!p.owned)||(filter==='complete'&&p.crown&&p.phase&&p.battle));}),[query,filter,progress]);
 const owned=catalog.filter(s=>progress[id(s.code,s.name)].owned).length;
 const completed=catalog.filter(s=>{const p=progress[id(s.code,s.name)];return p.crown&&p.phase&&p.battle;}).length;
 const count=catalog.reduce((n,s)=>{const p=progress[id(s.code,s.name)];return n+Number(p.crown)+Number(p.phase)+Number(p.battle);},0);
 function update(code:string,name:string,field:keyof Progress,value:boolean){setProgress(prev=>({...prev,[id(code,name)]:{...prev[id(code,name)],[field]:value}}));}
 function reset(){if(confirm('Apagar todo o progresso salvo neste navegador?'))setProgress(initial);}
 return <main className="shell"><header className="topbar"><div className="brand"><div className="brandmark">✦</div><div><strong>SPRITE COLLECTION</strong><span>FORTNITE INFINITO · TEMPORADA 1</span></div></div><span className="local">● SALVO NESTE DISPOSITIVO</span></header>
 <section className="hero"><div><p className="eyebrow">SUA COLEÇÃO. SUA EVOLUÇÃO.</p><h1>Domine sua<br/><em>coleção.</em></h1><p className="intro">Registre suas variantes, acompanhe as três conquistas e veja seu progresso crescer.</p></div><div className="hero-symbol">✧</div></section>
 <section className="stats"><article><span>VARIANTES NO CATÁLOGO</span><b>{catalog.length}</b><small>12 códigos de Elementais</small></article><article><span>VARIANTES POSSUÍDAS</span><b>{owned}<i> / {catalog.length}</i></b><small>{Math.round(owned/catalog.length*100)}% da coleção</small></article><article><span>CONQUISTAS REGISTRADAS</span><b>{count}<i> / {catalog.length*3}</i></b><small>{completed} variantes com 3 conquistas</small></article></section>
 <section className="collection-head"><div><p className="eyebrow">CATÁLOGO</p><h2>Minha coleção</h2><p className="muted">Marque o que você possui e registre cada conquista.</p></div><button className="reset" onClick={reset}>Zerar progresso</button></section>
 <div className="toolbar"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por código ou nome..."/><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todas as variantes</option><option value="owned">Já possuo</option><option value="missing">Ainda não tenho</option><option value="complete">3 conquistas completas</option></select></div>
 <section className="list">{items.map(s=>{const p=progress[id(s.code,s.name)];return <article className={`sprite ${p.owned?'is-owned':''}`} key={id(s.code,s.name)}><div className="sprite-id">{s.code}</div><div className="sprite-name"><strong>{s.name}</strong><span>{p.owned?'VARIANTE POSSUÍDA':'AINDA NÃO POSSUÍDA'}</span></div><label className="own"><input type="checkbox" checked={p.owned} onChange={e=>update(s.code,s.name,'owned',e.target.checked)}/><span>Tenho</span></label><div className="achievements">{achievements.map(a=><label key={a.id} className={p[a.id]?'ach active':'ach'}><input type="checkbox" checked={p[a.id]} onChange={e=>update(s.code,s.name,a.id,e.target.checked)}/>{a.label}</label>)}</div>{p.crown&&p.phase&&p.battle&&<span className="complete">✓ COMPLETO</span>}</article>})}{items.length===0&&<div className="empty">Nenhuma variante encontrada.</div>}</section>
 <footer><div><strong>SPRITE COLLECTION</strong><p>Projeto comunitário independente, feito por fãs.</p></div><span>Seu progresso fica salvo neste navegador.</span></footer></main>;
}
