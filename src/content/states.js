import {catalog} from './catalog.js';
export const effects=Object.fromEntries(Object.entries(catalog.conditions).map(([id,c])=>[id,c.summary]));
