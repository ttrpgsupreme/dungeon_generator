import {wilderness} from '../content/wilderness.js';
import {rng} from '../core/random.js';

// Tiny woodcut in the site picker. Use a dedicated seed so the silhouette
// stays recognisable while the underlying dungeon changes.
export function skyline(theme){
  const random=rng('skyline/'+theme);
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const dark='#132b28',mid='#35534a',light='#d5b67b';
  const mountain=(y,colour)=>`<path fill="${colour}" d="M0 96 ${repeat(38,i=>`L${i*8} ${y+Math.sin(i*.62)*8+random()*12} `)}V96Z"/>`;
  const tree=(x,h)=>`<path transform="translate(${x},96) scale(${h/40})" fill="${dark}" d="M0-40 -5-23 -3-25 -8-14 -4-16 -10-5 -6-7 -12 0H12L6-7 10-5 4-16 8-14 3-25 5-23Z"/>`;
  function tower(x,y,w,spire=true){
    const roof=spire?`M-2 0 ${w/2} -${w*1.4} ${w+2} 0Z`:`M0 0v-5h4v3h${w/2-6}v-3h4v3h${w/2-6}v-3h4v5Z`;
    return `<g transform="translate(${x},${y})"><path fill="${dark}" d="M0 0h${w}v72H0Z ${roof}"/>
      <path stroke="${light}" stroke-width=".65" d="M0 40V1h${w}M0-1l${w/2} -${spire?w*1.4:3}"/>
      ${repeat(3,i=>`<path stroke="${light}" stroke-width="1.55" d="M3 ${6+i*10}v4m4-4v4"/>`)}
      ${repeat(7,i=>`<path stroke="${mid}" d="M${w*.65} ${5+i*4}h${w*.29}"/>`)}</g>`;
  }
  const cave=wilderness[theme]||['caves','cavern','mine','hideout','fortress','sewer'].includes(theme);
  const high=['tower','temple','library','monastery','palace','cult'].includes(theme);
  const built=cave?`<path fill="${dark}" d="M115 96 165 64 181 61 185 40 200 47 219 18 233 39 240 36 267 63 291 41V96Z"/>
    <path stroke="${light}" fill="none" d="M156 72 181 61 185 40 199 48 219 18 214 44 207 49 204 64M226 39l14 16 12 7M194 47l-6 15-10 4M199 66l-9 12M213 51l4-8 4-3"/>
    <path fill="${mid}" stroke="${light}" d="M202 93V70l17-15 16 15v23Z"/><path fill="${dark}" d="M208 96V73l11-11 10 11v23Z"/>`:
    `${tower(189,high?54:63,16,high)}${tower(206,high?33:48,high?18:23,high)}
    ${tower(228,51,15,theme!=='watch')}${tower(244,62,15,high)}
    ${tower(197,70,38,false)}<path fill="${mid}" d="M209 96V82a6 6 0 0 1 12 0V96Z"/>`;
  return `<svg viewBox="0 0 290 96" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <rect width="290" height="96" fill="#587467"/><circle cx="219" cy="49" r="38" fill="#e2c28c"/>
    ${repeat(17,i=>`<path stroke="#ddcfaa" stroke-width=".6" opacity=".56" d="M${145+random()*145} ${5+i*3}h-${random()*40}"/>`)}
    ${mountain(40,'#80917a')}${mountain(52,mid)}${built}
    ${repeat(28,i=>tree(131+i*6,12+Math.abs(i-14)*random()*3.7))}
    <path d="M149 16q5 0 6 3 2-5 7-5M166 24q4 0 5 2 1-3 6-4M267 18q4-1 6 2 2-4 5-4" fill="none" stroke="${dark}" stroke-width="1.3"/>
  </svg>`;
}
