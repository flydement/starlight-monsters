// 校验所有幻兽 SVG 是否为合法 XML（开发用）
import { monsterSVG } from '../js/art/monsterArt.js';
import { SPECIES } from '../js/data/species.js';
import fs from 'fs';
fs.mkdirSync('.svgcheck', { recursive: true });
for (const id of Object.keys(SPECIES)) { fs.writeFileSync(`.svgcheck/${id}.svg`, monsterSVG(+id)); fs.writeFileSync(`.svgcheck/${id}s.svg`, monsterSVG(+id, true)); }
