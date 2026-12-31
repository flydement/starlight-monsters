// 极简打包器：把 ES 模块合并为一个普通脚本（便于 file:// 直接打开或离线测试）
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const entry = process.argv[2] || 'js/main.js';
const out = process.argv[3] || 'dist/game.bundle.js';
const mods = new Map();
function load(rel) {
  if (mods.has(rel)) return;
  mods.set(rel, null);
  let src = fs.readFileSync(path.join(root, rel), 'utf8');
  const exportsList = [];
  src = src.replace(/^import\s*\{([^}]*)\}\s*from\s*['"](.+?)['"];?/gm, (m, names, p) => {
    const dep = path.posix.normalize(path.posix.join(path.posix.dirname(rel), p));
    load(dep);
    const n = names.split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/\s+as\s+/, ': ')).join(', ');
    return `const { ${n} } = __req(${JSON.stringify(dep)});`;
  });
  src = src.replace(/^import\s*\*\s*as\s+(\w+)\s+from\s*['"](.+?)['"];?/gm, (m, name, p) => {
    const dep = path.posix.normalize(path.posix.join(path.posix.dirname(rel), p));
    load(dep);
    return `const ${name} = __req(${JSON.stringify(dep)});`;
  });
  src = src.replace(/^export\s+(async\s+function|function|const|let|class)\s+(\w+)/gm, (m, kw, name) => { exportsList.push(name); return `${kw} ${name}`; });
  src = src.replace(/^export\s*\{([^}]*)\};?/gm, (m, names) => { names.split(',').map(s => s.trim()).filter(Boolean).forEach(n => { const m2 = n.split(/\s+as\s+/); exportsList.push(m2.length > 1 ? `${m2[1]}: ${m2[0]}` : n); }); return ''; });
  mods.set(rel, `__defs[${JSON.stringify(rel)}] = function () {\n${src}\nreturn { ${exportsList.join(', ')} };\n};\n`);
}
load(entry);
const body = `(function(){\nconst __defs = {}, __cache = {};\nfunction __req(p){ if(!(p in __cache)) { __cache[p] = __defs[p](); } return __cache[p]; }\n${[...mods.values()].join('\n')}\n__req(${JSON.stringify(entry)});\n})();\n`;
fs.mkdirSync(path.dirname(path.join(root, out)), { recursive: true });
fs.writeFileSync(path.join(root, out), body);
console.log('bundled', mods.size, 'modules ->', out, (body.length / 1024).toFixed(1) + 'KB');
