import { SPECIES } from '../js/data/species.js';
import { monsterURL } from '../js/art/monsterArt.js';
for (const s of Object.values(SPECIES)) { const d = document.createElement('div'); d.innerHTML = `<img src="${monsterURL(s.id)}"><br>${s.id} ${s.name}`; document.body.append(d); }
const d = document.createElement('div'); d.innerHTML = `<img src="${monsterURL(1, true)}"><br>shiny`; document.body.append(d);
