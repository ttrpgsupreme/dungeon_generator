import {rng} from '../core/random.js';

// Painted in a 64-unit medallion. All fills and paths come from local palettes.
export function portrait(m){
  const {age=30,lineage=''}=m.dossier??{},role=m.role??'';
  const rand=rng('portrait/'+m.name+'/'+m.room);
  const elder=age>=57,young=age<18,elf=/Elv/i.test(lineage),dwarf=/Dwar/i.test(lineage);
  const green=/Goblin|Orc|Troll/i.test(lineage),dead=/Ghoul|Undead/i.test(lineage);
  const skin=green?'#91ad63':dead?'#9caba6':rand.pick(['#e5a270','#f3c08a','#b7754b','#99583b','#cf8551','#efb584']);
  const hair=elder?rand.pick(['#ded4be','#aba49b']):rand.pick(['#502e27','#312732','#ad4926','#d79643','#76402b','#412d21']);
  const coat=rand.pick(['#496b88','#477563','#985047','#684977','#a86b32','#37777c']);
  const backdrop=rand.pick(['#78544d','#435673','#48594a','#675472','#886133']);
  const guard=/guard|watch|soldier|scout|warden|captain/i.test(role);
  const farm=/grower|farm|herd|miller|gardener|stable/i.test(role);
  const holy=/priest|monk|abbot|cleric|acolyte|keeper|scribe/i.test(role);
  const cap=/trader|merchant|smith|miner|baker|apprentice|courier|artisan|cook/i.test(role);
  const long=elf||rand()<.36,beard=!young&&!elf&&(dwarf||!long&&rand()<.47);
  const ears=elf||green||/Halfling/i.test(lineage);
  const wild=/Wolf|Kobold/i.test(lineage);
  const fringe=rand.pick(['M14 28Q11 7 32 7Q51 7 50 31L38 18Q35 26 21 27L26 20Z',
    'M14 30Q8 22 15 17Q14 9 23 10Q30 2 37 9Q48 6 48 17Q56 23 49 31L43 23Q39 26 34 21Q28 26 23 22Z',
    'M14 30Q12 7 31 7Q51 5 50 31Q42 28 39 17Q30 24 16 25Z']);
  return `<svg viewBox="0 0 64 64" aria-hidden="true" class="df-face">
  <g stroke="#2b2023" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
  <circle cx="32" cy="32" r="31" fill="${backdrop}" stroke="none"/>
  <circle cx="30" cy="26" r="24" fill="#ffe7a7" opacity=".17" stroke="none"/>
  ${wild?`<path fill="${lineage==='Wolf'?'#a6a098':'#b16443'}" d="M11 8L26 17H38L53 8L49 31L54 41L32 58L10 41L15 30Z"/>
  <path fill="#f7d899" d="M17 28L28 33L25 36L19 34ZM47 28L36 33L39 36L45 34Z"/>
  <path fill="#f6dfb6" d="M20 44L32 35L44 44L32 56Z"/><path fill="#231d21" d="M26 43H38L32 49Z"/>`:`
  ${long?`<path fill="${hair}" d="M12 53L14 24Q14 7 32 7T50 24L53 53Z"/>`:''}
  <path fill="${coat}" d="M7 68Q8 51 24 48H40Q56 51 57 68Z"/>
  <path fill="#ffda94" d="M18 50L32 60L46 50L41 48L32 54L23 48Z"/>
  <path fill="${skin}" d="M26 42V50L32 55L38 50V42Z"/>
  <path fill="${skin}" d="${ears?'M20 31L4 21Q6 38 20 39H44Q58 38 60 21L44 31Z':'M19 30Q9 25 14 37L21 39H43L50 37Q55 25 45 30Z'}"/>
  <path fill="${skin}" d="M15 27Q15 9 32 9T49 27L47 39Q44 46 35 49H29Q19 45 17 39Z"/>
  <path fill="#682a28" opacity=".22" stroke="none" d="M44 20L40 39Q33 48 23 45L30 49H35L46 42L49 26Z"/>
  <path fill="${hair}" d="${fringe}"/>
  <path fill="none" stroke="${hair}" stroke-width="2.2" d="M21 29L27 28M37 28L43 29"/>
  ${[24,40].map(x=>`<ellipse cx="${x}" cy="33" rx="${young?2.5:1.7}" ry="${young?3:2.3}" fill="#241a1c" stroke="none"/><circle cx="${x-.5}" cy="32" r=".7" fill="white" stroke="none"/>`).join('')}
  <path fill="none" stroke="#824938" stroke-width="1.2" d="M32 34L30 37L33 38M28 41Q32 ${young?45:43} 36 41"/>
  ${elder?'<path fill="none" stroke="#854c3a" stroke-width="1" d="M21 36L25 37M43 36L39 37M27 25H37"/>':''}
  ${beard?`<path fill="${hair}" d="M16 32L24 40L32 38L40 40L48 32L46 47L39 54L32 57L23 53L18 46Z"/><path d="M28 42H36M26 46L28 50M38 46L36 50" stroke="#231a1e" opacity=".7"/>`:''}
  ${guard?'<path fill="#8798a1" d="M12 26Q13 6 32 6T52 26L47 34L45 25H19L17 34Z"/><path fill="#e7bc67" d="M29 6H35L34 24H30Z"/><path d="M13 23H51"/>':
  farm?'<path fill="#d6a451" d="M14 21L21 9H43L50 21L60 24Q32 28 4 24Z"/><path d="M16 19H48" stroke="#78412a" stroke-width="4"/>':
  holy?`<path fill="${coat}" d="M12 41L10 23Q11 7 32 3Q53 7 54 23L52 41L45 22L32 15L19 22Z"/><path fill="#f5cb74" d="M32 6L36 11L32 16L28 11Z"/>`:
  cap?`<path fill="${coat}" d="M13 23Q5 10 28 6Q45 2 52 17L48 23Q30 17 13 23Z"/><path d="M14 21Q28 16 48 21" stroke="#efbe70" stroke-width="2.5"/>`:''}
  <circle cx="32" cy="59" r="2.5" fill="#efc679"/>`}
  </g></svg>`;
}
