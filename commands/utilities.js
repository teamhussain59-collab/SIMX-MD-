import crypto from 'node:crypto';

function requireArgs(args, usage) { if (!String(args || '').trim()) throw new Error(`Usage: ${usage}`); return String(args).trim(); }
function safeNumber(args, usage) { const value = Number(requireArgs(args, usage)); if (!Number.isFinite(value)) throw new Error(`Usage: ${usage}`); return value; }
function titleCase(value) { return value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function slugify(value) { return value.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, ''); }
function factorial(value) { if (!Number.isInteger(value) || value < 0 || value > 170) throw new Error('Use an integer from 0 to 170.'); return String(Array.from({ length: value }, (_, i) => i + 1).reduce((a, b) => a * b, 1)); }
function isPrime(value) { if (!Number.isInteger(value) || value < 2) return false; for (let i = 2; i <= Math.sqrt(value); i += 1) if (value % i === 0) return false; return true; }

export function utilityCommand(name, args = '') {
  const text = String(args || '');
  switch (name) {
    case 'time': return `Server time: ${new Date().toISOString()}`;
    case 'date': return `Server date: ${new Date().toISOString().slice(0, 10)}`;
    case 'timestamp': return String(Date.now());
    case 'fromtimestamp': return new Date(safeNumber(args, '.fromtimestamp <milliseconds>')).toISOString();
    case 'uuid': return crypto.randomUUID();
    case 'random': return String(Math.floor(Math.random() * 1_000_000));
    case 'base64encode': return Buffer.from(text, 'utf8').toString('base64');
    case 'base64decode': return Buffer.from(requireArgs(args, '.base64decode <text>'), 'base64').toString('utf8');
    case 'urlencode': return encodeURIComponent(requireArgs(args, '.urlencode <text>'));
    case 'urldecode': return decodeURIComponent(requireArgs(args, '.urldecode <text>'));
    case 'jsonpretty': return JSON.stringify(JSON.parse(requireArgs(args, '.jsonpretty <json>')), null, 2);
    case 'jsonminify': return JSON.stringify(JSON.parse(requireArgs(args, '.jsonminify <json>')));
    case 'md5': return crypto.createHash('md5').update(text).digest('hex');
    case 'sha1': return crypto.createHash('sha1').update(text).digest('hex');
    case 'sha256': return crypto.createHash('sha256').update(text).digest('hex');
    case 'hexencode': return Buffer.from(text, 'utf8').toString('hex');
    case 'hexdecode': return Buffer.from(requireArgs(args, '.hexdecode <hex>'), 'hex').toString('utf8');
    case 'lowercase': return text.toLowerCase();
    case 'uppercase': return text.toUpperCase();
    case 'titlecase': return titleCase(requireArgs(args, '.titlecase <text>'));
    case 'slugify': return slugify(requireArgs(args, '.slugify <text>'));
    case 'trim': return text.trim();
    case 'reverse': return [...text].reverse().join('');
    case 'length': return `Length: ${[...text].length}`;
    case 'wordcount': return `Words: ${text.trim() ? text.trim().split(/\s+/).length : 0}`;
    case 'charcount': return `Characters: ${[...text].length}`;
    case 'factorial': return factorial(safeNumber(args, '.factorial <integer>'));
    case 'isprime': return isPrime(safeNumber(args, '.isprime <integer>')) ? 'Prime number' : 'Not a prime number';
    case 'square': return String(safeNumber(args, '.square <number>') ** 2);
    case 'cuberoot': return String(Math.cbrt(safeNumber(args, '.cuberoot <number>')));
    default: return null;
  }
}

export const utilityCommands = [
  ['time', 'Show UTC server time'], ['date', 'Show UTC server date'], ['timestamp', 'Show Unix milliseconds'], ['fromtimestamp <ms>', 'Convert milliseconds to ISO date'], ['uuid', 'Generate a UUID'], ['random', 'Generate a random number'],
  ['base64encode <text>', 'Encode as Base64'], ['base64decode <text>', 'Decode Base64'], ['urlencode <text>', 'URL encode text'], ['urldecode <text>', 'URL decode text'], ['jsonpretty <json>', 'Format JSON'], ['jsonminify <json>', 'Minify JSON'],
  ['md5 <text>', 'Create MD5 digest'], ['sha1 <text>', 'Create SHA-1 digest'], ['sha256 <text>', 'Create SHA-256 digest'], ['hexencode <text>', 'Encode as hexadecimal'], ['hexdecode <hex>', 'Decode hexadecimal'],
  ['lowercase <text>', 'Convert to lowercase'], ['uppercase <text>', 'Convert to uppercase'], ['titlecase <text>', 'Convert to title case'], ['slugify <text>', 'Create URL slug'], ['trim <text>', 'Trim whitespace'], ['reverse <text>', 'Reverse text'], ['length <text>', 'Count characters'], ['wordcount <text>', 'Count words'], ['charcount <text>', 'Count characters'], ['factorial <n>', 'Calculate factorial'], ['isprime <n>', 'Check prime number'], ['square <n>', 'Square a number'], ['cuberoot <n>', 'Calculate cube root']
];
