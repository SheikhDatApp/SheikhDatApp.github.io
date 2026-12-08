// Build: concatenate src/*.jsx in name order -> compile JSX (classic runtime) -> drop into index.html's last <script>
// Usage (from this folder):  npm install  &&  node build.js            -> writes ../index.html
//                            node build.js path/to/index.html out.html -> custom paths
const fs = require('fs'), path = require('path'), babel = require('@babel/core');
const shell = process.argv[2] || path.join(__dirname, '..', 'index.html');
const dest = process.argv[3] || shell;
const files = fs.readdirSync(path.join(__dirname, 'src')).filter(f => f.endsWith('.jsx')).sort();
const jsx = files.map(f => '// ===== ' + f + ' =====\n' + fs.readFileSync(path.join(__dirname, 'src', f), 'utf8')).join('\n');
const out = babel.transformSync(jsx, { presets: [[require.resolve('@babel/preset-react'), { runtime: 'classic' }]], comments: false }).code;
const old = fs.readFileSync(shell, 'utf8');
const i = old.lastIndexOf('<script>'), j = old.lastIndexOf('</script>');
if (i < 0 || j < i) throw new Error('No <script> block found in ' + shell);
fs.writeFileSync(dest, old.slice(0, i) + '<script>\n' + out + '\n' + old.slice(j));
console.log('built', dest, 'from', files.length, 'files');
