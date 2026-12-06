"use client";
import { useState } from "react";
const items = [
[1,"H","Hydrogen",1,1],[2,"He","Helium",1,18],[3,"Li","Lithium",2,1],[4,"Be","Beryllium",2,2],[5,"B","Boron",2,13],[6,"C","Carbon",2,14],[7,"N","Nitrogen",2,15],[8,"O","Oxygen",2,16],[9,"F","Fluorine",2,17],[10,"Ne","Neon",2,18],[11,"Na","Sodium",3,1],[12,"Mg","Magnesium",3,2],[13,"Al","Aluminium",3,13],[14,"Si","Silicon",3,14],[15,"P","Phosphorus",3,15],[16,"S","Sulfur",3,16],[17,"Cl","Chlorine",3,17],[18,"Ar","Argon",3,18],[19,"K","Potassium",4,1],[20,"Ca","Calcium",4,2]
] as const;
type El = { n:number; s:string; name:string; p:number; g:number };
const all:El[]=items.map(([n,s,name,p,g])=>({n,s,name,p,g}));
export default function PeriodicTablePuzzle(){
 const [placed,setPlaced]=useState<Record<string,El>>({});
 const [selected,setSelected]=useState<number|null>(null);
 const [moves,setMoves]=useState(0);
 const [message,setMessage]=useState("Tap an element tile, then tap its place on the table.");
 const remaining=all.filter(e=>!Object.values(placed).some(x=>x.n===e.n));
 function put(p:number,g:number,n=selected){
  if(n===null){setMessage("Choose an element tile first.");return;}
  const el=all.find(e=>e.n===n); if(!el)return;
  setMoves(m=>m+1);
  if(el.p!==p||el.g!==g){setMessage("Not quite—try another position.");return;}
  setPlaced(v=>({...v,[p+"-"+g]:el}));setSelected(null);setMessage("Correct placement. Nice!");
 }
 function reset(){setPlaced({});setSelected(null);setMoves(0);setMessage("Puzzle reset. Tap an element tile, then its place.");}
 return <section className="dashSection"><div className="sectionHeading"><div><span>03 / CHEMISTRY ARCADE</span><h2>Periodic Table Puzzle</h2></div><button className="dashGhost" onClick={reset}>Restart ↻</button></div>
 <div className="ptp"><header><div><strong>Build the table</strong><p>Pick an element, then tap its correct position. Drag tiles on a computer, too.</p></div><b>{Object.keys(placed).length}<small> / 20 placed</small></b></header>
 <div className="ptp-progress"><i style={{width:(Object.keys(placed).length*5)+"%"}}/></div>
 <div className="ptp-status" role="status">{Object.keys(placed).length===20?"Table complete! You placed all 20 elements.":message}<span>Moves: {moves}</span></div>
 <div className="ptp-board">{Array.from({length:4},(_,r)=>Array.from({length:18},(_,c)=>{const p=r+1,g=c+1,k=p+"-"+g,e=placed[k],target=all.find(x=>x.p===p&&x.g===g);return <button key={k} className={"ptp-cell "+(e?"filled":target?"target":"gap")} disabled={!target||!!e} onClick={()=>put(p,g)} aria-label={"Period "+p+", group "+g}>{e?<><small>{e.n}</small><b>{e.s}</b></>:target?<><small>{target.n}</small><b>＋</b></>:""}</button>}))}</div>
 <div className="ptp-label">ELEMENT TILES <span>{remaining.length} remaining</span></div><div className="ptp-tray">{remaining.map(e=><button key={e.n} draggable onDragStart={ev=>{ev.dataTransfer.setData("text/plain",String(e.n));setSelected(e.n);}} onClick={()=>setSelected(selected===e.n?null:e.n)} className={"ptp-tile "+(selected===e.n?"selected":"")}><small>{e.n}</small><b>{e.s}</b><span>{e.name}</span></button>)}</div>
 <p className="ptp-note">Starter table: elements 1–20. This game does not affect attendance records.</p></div>
 <style jsx>{`
 .ptp{background:linear-gradient(145deg,#0c1b32,#101f38);border:1px solid #29435f;border-radius:18px;padding:18px;color:#eaf2ff;overflow:hidden}
 .ptp header{display:flex;justify-content:space-between;gap:12px}.ptp header strong{font-size:18px}.ptp header p{font-size:12px;line-height:1.5;color:#9fb2cc;margin:5px 0 0}.ptp header>b{font-size:23px;color:#91c6ff;text-align:right;white-space:nowrap}.ptp header small{display:block;font-size:10px;color:#9fb2cc}
 .ptp-progress{height:5px;background:#263951;border-radius:8px;margin:15px 0 12px;overflow:hidden}.ptp-progress i{display:block;height:100%;background:#69baff;transition:width .2s}
 .ptp-status{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:#b9cce5;margin-bottom:12px}.ptp-status span{white-space:nowrap;color:#7f9ab9}
 .ptp-board{display:grid;grid-template-columns:repeat(18,minmax(0,1fr));gap:3px}.ptp-cell{aspect-ratio:1;border:1px solid #29435f;border-radius:4px;background:#132c48;color:#789ab9;padding:1px;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;cursor:pointer}.ptp-cell.gap{visibility:hidden}.ptp-cell.target{border-style:dashed;color:#597b9e}.ptp-cell.filled{background:#174d6a;border-color:#4faee4;color:#fff}.ptp-cell small{font-size:clamp(5px,.65vw,9px);align-self:flex-start}.ptp-cell b{font-size:clamp(8px,1.3vw,16px)}
 .ptp-label{display:flex;justify-content:space-between;font-size:10px;letter-spacing:.1em;color:#91a9c5;margin:15px 0 8px}.ptp-tray{display:flex;flex-wrap:wrap;gap:7px}.ptp-tile{display:flex;flex-direction:column;align-items:flex-start;background:#192f4b;border:1px solid #35516f;border-radius:9px;padding:7px 9px;color:#d9e9ff;min-width:56px;cursor:pointer;touch-action:manipulation}.ptp-tile small{font-size:9px;color:#8eaac8}.ptp-tile b{font-size:17px}.ptp-tile span{font-size:9px;color:#a9bfd9}.ptp-tile.selected{border-color:#7fc3ff;background:#214a72;box-shadow:0 0 0 2px #7fc3ff33}.ptp-note{font-size:11px;color:#7893b3;margin:13px 0 0}
 @media(max-width:640px){.ptp-board{grid-template-columns:repeat(18,24px);gap:3px}.ptp-cell small{font-size:7px}.ptp-cell b{font-size:12px}}
 `}</style></section>;
}
