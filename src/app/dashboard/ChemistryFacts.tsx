'use client';
import { useEffect, useState } from 'react';
const facts = [
'Gallium can melt in your hand: its melting point is about 29.8 °C, just above a warm room temperature.',
'Pure water conducts electricity very poorly; the ions in ordinary water make it conduct much better.',
'Diamond and graphite are both made of carbon. Their different structures give them very different properties.',
'Helium was first identified in the Sun’s spectrum before it was found on Earth.',
'An iron nail can rust because iron reacts with oxygen and water to form hydrated iron oxides.',
'At room temperature, bromine is a liquid non-metal, while mercury is a liquid metal.',
'A teaspoon of water contains roughly 10²³ water molecules—an enormous number in a tiny volume.',
'Some transition-metal compounds are brightly coloured because of how their electrons interact with light.',
'An element’s atomic number is the number of protons in its nucleus; that number defines the element.',
'Soap helps remove grease because its molecules have a water-loving end and an oil-loving end.',
'Liquid nitrogen boils at about −196 °C at normal atmospheric pressure.',
'Stainless steel resists rust largely because chromium forms a thin protective oxide layer on its surface.'
];
export default function PeriodicTablePuzzle(){
 const [index,setIndex]=useState<number|null>(null);
 function next(){
  let previous=-1;
  try { previous=Number(window.localStorage.getItem('chm-fact-index') ?? -1); } catch {}
  let pick=Math.floor(Math.random()*facts.length);
  if(facts.length>1&&pick===previous) pick=(pick+1+Math.floor(Math.random()*(facts.length-1)))%facts.length;
  setIndex(pick);
  try { window.localStorage.setItem('chm-fact-index',String(pick)); } catch {}
 }
 useEffect(()=>{next();},[]);
 return <section className="dashSection"><div className="sectionHeading"><div><span>03 / CHEMISTRY CORNER</span><h2>Quick chemistry fact</h2></div><button className="dashGhost" onClick={next}>Another fact ↻</button></div>
 <article className="chemFactCard" aria-live="polite"><div className="chemFactIcon" aria-hidden="true">⚗</div><div className="chemFactCopy"><span>YOUR DAILY DOSE OF CHEMISTRY</span><p>{index===null?'Loading a chemistry fact…':facts[index]}</p><small>Refresh the page for a fresh fact.</small></div></article>
 <style jsx>{`.chemFactCard{display:flex;align-items:center;gap:20px;padding:clamp(20px,4vw,30px);border-radius:18px;border:1px solid rgba(113,169,235,.24);background:radial-gradient(ellipse at top right,rgba(63,139,224,.18),transparent 55%),linear-gradient(135deg,#101e33,#0b1729);color:#eaf2ff;min-height:150px}.chemFactIcon{flex:0 0 58px;width:58px;height:58px;display:grid;place-items:center;border-radius:17px;background:#1b3653;color:#8dcaff;font-size:31px}.chemFactCopy>span{font-size:10px;letter-spacing:.14em;color:#8fb6dc;font-weight:700}.chemFactCopy p{font-size:clamp(15px,2vw,19px);line-height:1.55;margin:9px 0 12px;font-weight:600}.chemFactCopy small{font-size:11px;color:#8ba3c0}@media(max-width:520px){.chemFactCard{align-items:flex-start;gap:13px;padding:18px}.chemFactIcon{width:44px;height:44px;flex-basis:44px;font-size:24px;border-radius:13px}}`}</style>
 </section>;
}