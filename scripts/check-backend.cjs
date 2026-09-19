const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '../apps/backend');
let count = 0;
function visit(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.name === 'node_modules') continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) visit(file);
    else if (file.endsWith('.js')) { execFileSync(process.execPath, ['--check', file], {stdio: 'inherit'}); count++; }
  }
}
visit(root);
console.log(count + ' arquivos JavaScript do backend verificados.');
