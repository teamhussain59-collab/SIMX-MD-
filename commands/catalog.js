import { utilityCommands } from './utilities.js';
export const commandCatalog = [
  { category: 'General', commands: [
    ['menu', 'Show the stylish menu image'], ['help', 'Show help'], ['commands', 'Show this command catalog'], ['ping', 'Check bot response'], ['alive', 'Show online status'], ['runtime', 'Show uptime'], ['repo', 'Show source repository'], ['channel', 'Show official channel'], ['news', 'Show official channel'], ['time', 'Show UTC server time'], ['date', 'Show UTC server date'], ['uuid', 'Generate a UUID'], ['random', 'Generate a random number'], ['base64encode <text>', 'Encode text as Base64'], ['base64decode <text>', 'Decode Base64 text'], ['md5 <text>', 'Create an MD5 digest'], ['sha256 <text>', 'Create a SHA-256 digest'], ['lowercase <text>', 'Convert text to lowercase'], ['uppercase <text>', 'Convert text to uppercase'], ['reverse <text>', 'Reverse text'], ['length <text>', 'Count text characters']
  ]},
  { category: 'Local utilities', commands: utilityCommands },
  { category: 'Safe direct downloads', commands: [['download <https-url>', 'Download a direct file up to 25 MB'], ['downloadinfo <https-url>', 'Inspect direct file type and size'], ['downloadimage <https-url>', 'Download an image file'], ['downloadaudio <https-url>', 'Download an audio file'], ['downloadvideo <https-url>', 'Download a video file'], ['downloaddocument <https-url>', 'Download a document file']] },
  { category: 'Public APIs', commands: [
    ['weather <city>', 'Current weather'], ['wiki <topic>', 'Wikipedia summary'], ['country <name>', 'Country information'], ['prayer <city>, <country>', 'Prayer timings'], ['translate <lang> <text>', 'Translate text'], ['define <word>', 'Dictionary definition'], ['joke', 'Random joke'], ['quote', 'Random quote'], ['advice', 'Random advice'], ['github <username>', 'GitHub profile lookup'], ['shorturl <url>', 'Create a short link'], ['qr <text>', 'Create a QR image']
  ]},
  { category: 'AI and media', commands: [
    ['ai <prompt>', 'Ask local Ollama AI'], ['song <query>', 'Create a safe search link'], ['play <query>', 'Create a safe search link']
  ]},
  { category: 'Owner automation', commands: [
    ['autoreact on|off', 'Toggle rate-limited reactions'], ['autoread on|off', 'Toggle read receipts'], ['autostatus on|off', 'Toggle status seen'], ['alwaysonline on|off', 'Toggle online presence'], ['typing on|off', 'Toggle typing presence'], ['autos', 'Show automation settings']
  ]},
  { category: 'Group tools', commands: [
    ['groups', 'Show group command help'], ['groupinfo', 'Show group information'], ['admins', 'List group admins'], ['members', 'List group members'], ['tagall', 'Mention group members'], ['hidetag', 'Mention members without visible tags'], ['add <number>', 'Add a member'], ['remove @user', 'Remove a member'], ['promote @user', 'Promote a member'], ['demote @user', 'Demote an admin'], ['subject <text>', 'Change group subject'], ['setdesc <text>', 'Change group description'], ['open', 'Open group messaging'], ['close', 'Close group messaging'], ['invite', 'Get group invite link'], ['revoke', 'Revoke invite link'], ['leave', 'Leave the group']
  ]}
];

export function renderCommandCatalog(prefix = '.') {
  return commandCatalog.map(({ category, commands }) => `\n${category}\n${commands.map(([name, description]) => `${prefix}${name} — ${description}`).join('\n')}`).join('\n');
}
