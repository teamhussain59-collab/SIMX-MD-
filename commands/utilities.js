import crypto from 'node:crypto';

export function utilityCommand(name, args = '') {
  switch (name) {
    case 'time': return `Server time: ${new Date().toISOString()}`;
    case 'date': return `Server date: ${new Date().toISOString().slice(0, 10)}`;
    case 'uuid': return crypto.randomUUID();
    case 'random': return String(Math.floor(Math.random() * 1_000_000));
    case 'base64encode': return Buffer.from(args, 'utf8').toString('base64');
    case 'base64decode': return Buffer.from(args, 'base64').toString('utf8');
    case 'md5': return crypto.createHash('md5').update(args).digest('hex');
    case 'sha256': return crypto.createHash('sha256').update(args).digest('hex');
    case 'lowercase': return args.toLowerCase();
    case 'uppercase': return args.toUpperCase();
    case 'reverse': return [...args].reverse().join('');
    case 'length': return `Length: ${[...args].length}`;
    default: return null;
  }
}

export const utilityCommands = [
  ['time', 'Show UTC server time'], ['date', 'Show UTC server date'], ['uuid', 'Generate a UUID'],
  ['random', 'Generate a random number'], ['base64encode <text>', 'Encode text as Base64'],
  ['base64decode <text>', 'Decode Base64 text'], ['md5 <text>', 'Create an MD5 digest'],
  ['sha256 <text>', 'Create a SHA-256 digest'], ['lowercase <text>', 'Convert text to lowercase'],
  ['uppercase <text>', 'Convert text to uppercase'], ['reverse <text>', 'Reverse text'],
  ['length <text>', 'Count text characters']
];
