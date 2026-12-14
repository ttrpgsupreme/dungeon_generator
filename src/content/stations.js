import {catalog} from './catalog.js';
export const stations=Object.fromEntries([...catalog.sites].map(([id,site])=>[
  id,Object.fromEntries(site.rooms.filter(r=>r.station).map(r=>[r.name,r.station]))
]));
