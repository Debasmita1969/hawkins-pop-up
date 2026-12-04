// Builds hawkins-pop-up.html: the whole book in one file that opens with a double-click.
//
// Browsers refuse to load JavaScript modules from separate files on disk, so index.html
// only works through a local server. This script folds the styles and every module under
// src/ into a single page instead. three.js, rough.js and the Caveat font still come from
// their CDNs, so the page needs an internet connection when it opens.
//
// Run it again after changing anything in src/, styles.css or index.html:
//   node build.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const ENTRY = 'src/main.js';
const OUT = 'hawkins-pop-up.html';

const read = (file) => readFileSync(join(root, file), 'utf8');
const idOf = (file) => `__${file.replace(/^src\//, '').replace(/\.js$/, '').replace(/\W/g, '_')}`;

const IMPORT = /^import\s+(\{[^}]*\}|\*\s+as\s+\w+|\w+)\s+from\s+'([^']+)';?[ \t]*$/gm;
const EXPORT_LIST = /^export\s+\{([^}]*)\};?[ \t]*$/gm;
const EXPORT_DECL = /^export\s+(?=(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+))/gm;

const modules = new Map(); // file → { code, exports, external }
const order = []; // files, dependencies first

function load(file) {
  if (modules.has(file)) return;
  modules.set(file, null);
  const exports = [];
  const external = [];
  let code = read(file);
  // An import from another file becomes a plain lookup on that module's bundle variable.
  code = code.replace(IMPORT, (whole, names, from) => {
    if (!from.startsWith('.')) {
      external.push(`import ${names.replace(/\s+/g, ' ')} from '${from}';`);
      return '';
    }
    if (/^\w+$/.test(names)) throw new Error(`${file}: a default import only works for a package, not for ${from}`);
    const dep = posix.normalize(posix.join(posix.dirname(file), from));
    load(dep);
    return `const ${names.replace(/\s+/g, ' ')} = ${idOf(dep)};`;
  });
  code = code.replace(EXPORT_LIST, (_, names) => {
    exports.push(...names.split(',').map((n) => n.trim()).filter(Boolean));
    return '';
  });
  code = code.replace(EXPORT_DECL, (_, name) => {
    exports.push(name);
    return '';
  });
  if (/^\s*(import|export)\s/m.test(code)) {
    throw new Error(`${file} has an import or export this script does not understand`);
  }
  modules.set(file, { code: code.trim(), exports, external });
  order.push(file);
}

load(ENTRY);

// Every module but the entry is wrapped in a function, so names in one cannot clash
// with names in another. The entry runs last, at the top level, where it may use await.
const externals = [...new Set(order.flatMap((file) => modules.get(file).external))];
const parts = order.map((file) => {
  const { code, exports } = modules.get(file);
  if (file === ENTRY) return `// ---- ${file}\n${code}\n`;
  return `// ---- ${file}\nconst ${idOf(file)} = (() => {\n${code}\nreturn { ${exports.join(', ')} };\n})();\n`;
});
const bundle = [...externals, '', ...parts].join('\n');

const swap = (html, pattern, replacement) => {
  if (!pattern.test(html)) throw new Error(`index.html no longer contains ${pattern}`);
  return html.replace(pattern, () => replacement);
};
let html = read('index.html');
html = swap(html, /<link rel="stylesheet" href="styles\.css" \/>/, `<style>\n${read('styles.css')}</style>`);
html = swap(html, /<script type="module" src="src\/main\.js"><\/script>/, `<script type="module">\n${bundle}</script>`);

writeFileSync(join(root, OUT), html);
console.log(`${OUT}: ${order.length} modules, ${Math.round(html.length / 1024)} KB`);
