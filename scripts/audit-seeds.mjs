import {THEMES,CONDITIONS} from '../src/content/themes.js';
import {generateDungeon} from '../src/core/generator.js';
const count=Number(process.argv[2])||2000,started=performance.now(),themes=Object.keys(THEMES),states=Object.keys(CONDITIONS),sizes=[5,10,15,20,30,40,60];
let worst=0;
for(let i=0;i<count;i++){
  const before=performance.now(),d=generateDungeon({seed:`audit-${i}`,theme:themes[i%themes.length],condition:states[Math.floor(i/themes.length)%states.length],rooms:sizes[(i+Math.floor(i/themes.length))%sizes.length],levels:1+Math.floor(i/themes.length)%3,entrances:1+Math.floor(i/7)%3,complexity:['simple','branching','labyrinth'][Math.floor(i/3)%3]});
  if(!d.validation.valid){console.error(`FAILED seed audit-${i}`,d.settings,d.validation);process.exit(1);}
  worst=Math.max(worst,performance.now()-before);
  if((i+1)%250===0)console.log(`${i+1}/${count} seeds passed`);
}
console.log(`All ${count} seeds passed in ${((performance.now()-started)/1000).toFixed(2)}s. Slowest generation: ${worst.toFixed(1)}ms.`);
