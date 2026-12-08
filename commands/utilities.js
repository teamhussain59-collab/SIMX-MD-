import crypto from 'node:crypto';

function requireArgs(args, usage) { if (!String(args || '').trim()) throw new Error(`Usage: ${usage}`); return String(args).trim(); }
function safeNumber(args, usage) { const value = Number(requireArgs(args, usage)); if (!Number.isFinite(value)) throw new Error(`Usage: ${usage}`); return value; }
function titleCase(value) { return value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function slugify(value) { return value.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, ''); }
function factorial(value) { if (!Number.isInteger(value) || value < 0 || value > 170) throw new Error('Use an integer from 0 to 170.'); return String(Array.from({ length: value }, (_, i) => i + 1).reduce((a, b) => a * b, 1)); }
function isPrime(value) { if (!Number.isInteger(value) || value < 2) return false; for (let i = 2; i <= Math.sqrt(value); i += 1) if (value % i === 0) return false; return true; }
function nums(args, usage) { const values = requireArgs(args, usage).split(/[ ,]+/).map(Number); if (values.some((v) => !Number.isFinite(v))) throw new Error(`Usage: ${usage}`); return values; }
function gcd(a, b) { while (b) [a, b] = [b, a % b]; return Math.abs(a); }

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
    case 'sum': return String(nums(args, '.sum <numbers>').reduce((a, b) => a + b, 0));
    case 'average': { const values = nums(args, '.average <numbers>'); return String(values.reduce((a, b) => a + b, 0) / values.length); }
    case 'minimum': return String(Math.min(...nums(args, '.minimum <numbers>')));
    case 'maximum': return String(Math.max(...nums(args, '.maximum <numbers>')));
    case 'gcd': { const [a, b] = nums(args, '.gcd <a> <b>'); return String(gcd(a, b)); }
    case 'lcm': { const [a, b] = nums(args, '.lcm <a> <b>'); return String(Math.abs(a * b) / gcd(a, b)); }
    case 'percent': { const [value, total] = nums(args, '.percent <value> <total>'); return `${(value / total) * 100}%`; }
    case 'randint': { const [min, max] = nums(args, '.randint <min> <max>'); return String(Math.floor(Math.random() * (max - min + 1)) + min); }
    case 'celsius': return String((safeNumber(args, '.celsius <fahrenheit>') - 32) * 5 / 9);
    case 'fahrenheit': return String(safeNumber(args, '.fahrenheit <celsius>') * 9 / 5 + 32);
    case 'kmiles': return String(safeNumber(args, '.kmiles <km>') * 0.621371);
    case 'mileskm': return String(safeNumber(args, '.mileskm <miles>') / 0.621371);
    case 'kgtolb': return String(safeNumber(args, '.kgtolb <kg>') * 2.2046226218);
    case 'lbtokg': return String(safeNumber(args, '.lbtokg <lb>') / 2.2046226218);
    case 'binaryencode': return Number.parseInt(requireArgs(args, '.binaryencode <integer>'), 10).toString(2);
    case 'binarydecode': return String(Number.parseInt(requireArgs(args, '.binarydecode <binary>'), 2));
    case 'octalencode': return Number.parseInt(requireArgs(args, '.octalencode <integer>'), 10).toString(8);
    case 'octaldecode': return String(Number.parseInt(requireArgs(args, '.octaldecode <octal>'), 8));
    case 'palindrome': { const v = requireArgs(args, '.palindrome <text>').toLowerCase().replace(/[^a-z0-9]/g, ''); return v === [...v].reverse().join('') ? 'Palindrome' : 'Not a palindrome'; }
    case 'initials': return requireArgs(args, '.initials <name>').split(/\s+/).map((v) => v[0]).join('').toUpperCase();
    case 'sortwords': return requireArgs(args, '.sortwords <words>').split(/\s+/).sort((a, b) => a.localeCompare(b)).join(' ');
    case 'unique': return [...new Set(requireArgs(args, '.unique <words>').split(/\s+/))].join(' ');
    case 'linecount': return `Lines: ${text ? text.split(/\r?\n/).length : 0}`;
    case 'dedupe': return [...new Set(text.split(/\r?\n/))].join('\n');
    case 'countchar': { const [char, ...rest] = requireArgs(args, '.countchar <character> <text>').split(/\s+/); return `Count: ${rest.join(' ').split(char).length - 1}`; }
    case 'replace': { const [from, to, ...rest] = requireArgs(args, '.replace <from> <to> <text>').split(/\s+/); return rest.join(' ').split(from).join(to); }
    case 'padleft': { const [width, ...rest] = requireArgs(args, '.padleft <width> <text>').split(/\s+/); return rest.join(' ').padStart(Number(width)); }
    case 'padright': { const [width, ...rest] = requireArgs(args, '.padright <width> <text>').split(/\s+/); return rest.join(' ').padEnd(Number(width)); }
    case 'abs': return String(Math.abs(safeNumber(args, '.abs <number>')));
    case 'round': return String(Math.round(safeNumber(args, '.round <number>')));
    case 'floor': return String(Math.floor(safeNumber(args, '.floor <number>')));
    case 'ceil': return String(Math.ceil(safeNumber(args, '.ceil <number>')));
    case 'sqrt': return String(Math.sqrt(safeNumber(args, '.sqrt <number>')));
    case 'pow': { const [a, b] = nums(args, '.pow <base> <exponent>'); return String(a ** b); }
    case 'log': return String(Math.log(safeNumber(args, '.log <number>')));
    case 'sin': return String(Math.sin(safeNumber(args, '.sin <radians>')));
    case 'cos': return String(Math.cos(safeNumber(args, '.cos <radians>')));
    case 'tan': return String(Math.tan(safeNumber(args, '.tan <radians>')));
    case 'deg2rad': return String(safeNumber(args, '.deg2rad <degrees>') * Math.PI / 180);
    case 'rad2deg': return String(safeNumber(args, '.rad2deg <radians>') * 180 / Math.PI);
    case 'clamp': { const [value, min, max] = nums(args, '.clamp <value> <min> <max>'); return String(Math.min(Math.max(value, min), max)); }
    case 'ratio': { const [a, b] = nums(args, '.ratio <a> <b>'); return `${a / b}:1`; }
    case 'vowels': return `Vowels: ${(text.match(/[aeiou]/gi) || []).length}`;
    case 'consonants': return `Consonants: ${(text.match(/[bcdfghjklmnpqrstvwxyz]/gi) || []).length}`;
    case 'dedupechars': return [...new Set(text)].join('');
    case 'charcode': return requireArgs(args, '.charcode <character>')[0].charCodeAt(0).toString();
    case 'ascii': return [...text].map((character) => character.charCodeAt(0)).join(' ');
    case 'year': return String(new Date().getUTCFullYear());
    case 'month': return String(new Date().getUTCMonth() + 1);
    case 'day': return String(new Date().getUTCDate());
    case 'weekday': return new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
    case 'adddays': { const [iso, days] = requireArgs(args, '.adddays <ISO-date> <days>').split(/\s+/); const date = new Date(iso); if (Number.isNaN(date.valueOf())) throw new Error('Use a valid ISO date.'); date.setUTCDate(date.getUTCDate() + Number(days)); return date.toISOString(); }
    case 'datediff': { const [first, second] = requireArgs(args, '.datediff <ISO-date> <ISO-date>').split(/\s+/).map((value) => new Date(value)); if (first.toString() === 'Invalid Date' || second.toString() === 'Invalid Date') throw new Error('Use valid ISO dates.'); return String(Math.round((second - first) / 86400000)); }
    default: return null;
  }
}

export const utilityCommands = [
  ['time', 'Show UTC server time'], ['date', 'Show UTC server date'], ['timestamp', 'Show Unix milliseconds'], ['fromtimestamp <ms>', 'Convert milliseconds to ISO date'], ['uuid', 'Generate a UUID'], ['random', 'Generate a random number'],
  ['base64encode <text>', 'Encode as Base64'], ['base64decode <text>', 'Decode Base64'], ['urlencode <text>', 'URL encode text'], ['urldecode <text>', 'URL decode text'], ['jsonpretty <json>', 'Format JSON'], ['jsonminify <json>', 'Minify JSON'],
  ['md5 <text>', 'Create MD5 digest'], ['sha1 <text>', 'Create SHA-1 digest'], ['sha256 <text>', 'Create SHA-256 digest'], ['hexencode <text>', 'Encode as hexadecimal'], ['hexdecode <hex>', 'Decode hexadecimal'],
  ['lowercase <text>', 'Convert to lowercase'], ['uppercase <text>', 'Convert to uppercase'], ['titlecase <text>', 'Convert to title case'], ['slugify <text>', 'Create URL slug'], ['trim <text>', 'Trim whitespace'], ['reverse <text>', 'Reverse text'], ['length <text>', 'Count characters'], ['wordcount <text>', 'Count words'], ['charcount <text>', 'Count characters'], ['factorial <n>', 'Calculate factorial'], ['isprime <n>', 'Check prime number'], ['square <n>', 'Square a number'], ['cuberoot <n>', 'Calculate cube root'], ['sum <numbers>', 'Add numbers'], ['average <numbers>', 'Average numbers'], ['minimum <numbers>', 'Find minimum'], ['maximum <numbers>', 'Find maximum'], ['gcd <a> <b>', 'Greatest common divisor'], ['lcm <a> <b>', 'Least common multiple'], ['percent <value> <total>', 'Calculate percentage'], ['randint <min> <max>', 'Random integer'], ['celsius <fahrenheit>', 'Convert Fahrenheit to Celsius'], ['fahrenheit <celsius>', 'Convert Celsius to Fahrenheit'], ['kmiles <km>', 'Convert kilometres to miles'], ['mileskm <miles>', 'Convert miles to kilometres'], ['kgtolb <kg>', 'Convert kilograms to pounds'], ['lbtokg <lb>', 'Convert pounds to kilograms'], ['binaryencode <integer>', 'Encode binary'], ['binarydecode <binary>', 'Decode binary'], ['octalencode <integer>', 'Encode octal'], ['octaldecode <octal>', 'Decode octal'], ['palindrome <text>', 'Check palindrome'], ['initials <name>', 'Get initials'], ['sortwords <words>', 'Sort words'], ['unique <words>', 'Remove duplicate words'], ['linecount <text>', 'Count lines'], ['dedupe <lines>', 'Remove duplicate lines'], ['countchar <char> <text>', 'Count a character'], ['replace <from> <to> <text>', 'Replace text'], ['padleft <width> <text>', 'Pad text left'], ['padright <width> <text>', 'Pad text right'], ['abs <n>', 'Absolute value'], ['round <n>', 'Round number'], ['floor <n>', 'Floor number'], ['ceil <n>', 'Ceiling number'], ['sqrt <n>', 'Square root'], ['pow <a> <b>', 'Power calculation'], ['log <n>', 'Natural logarithm'], ['sin <radians>', 'Sine'], ['cos <radians>', 'Cosine'], ['tan <radians>', 'Tangent'], ['deg2rad <degrees>', 'Degrees to radians'], ['rad2deg <radians>', 'Radians to degrees'], ['clamp <v> <min> <max>', 'Clamp a value'], ['ratio <a> <b>', 'Calculate ratio'], ['vowels <text>', 'Count vowels'], ['consonants <text>', 'Count consonants'], ['dedupechars <text>', 'Remove duplicate characters'], ['charcode <character>', 'Get character code'], ['ascii <text>', 'Get ASCII codes'], ['year', 'Current UTC year'], ['month', 'Current UTC month'], ['day', 'Current UTC day'], ['weekday', 'Current UTC weekday'], ['adddays <ISO> <days>', 'Add days to date'], ['datediff <ISO> <ISO>', 'Difference between dates']
];
