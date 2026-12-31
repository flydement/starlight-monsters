import { SPECIES } from '../js/data/species.js';
import { monsterURL } from '../js/art/monsterArt.js';
const g = document.getElementById('g');
for (const s of Object.values(SPECIES)) { const i = document.createElement('img'); i.src = monsterURL(s.id); g.append(i); }
