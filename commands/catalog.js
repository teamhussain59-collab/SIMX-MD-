export const commandCatalog = [
  { category: 'General', commands: [
    ['menu', 'Show the stylish menu image'], ['help', 'Show help'], ['commands', 'Show this command catalog'], ['ping', 'Check bot response'], ['alive', 'Show online status'], ['runtime', 'Show uptime'], ['repo', 'Show source repository'], ['channel', 'Show official channel'], ['news', 'Show official channel'], ['time', 'Show UTC server time'], ['date', 'Show UTC server date'], ['uuid', 'Generate a UUID'], ['random', 'Generate a random number'], ['base64encode <text>', 'Encode text as Base64'], ['base64decode <text>', 'Decode Base64 text'], ['md5 <text>', 'Create an MD5 digest'], ['sha256 <text>', 'Create a SHA-256 digest'], ['lowercase <text>', 'Convert text to lowercase'], ['uppercase <text>', 'Convert text to uppercase'], ['reverse <text>', 'Reverse text'], ['length <text>', 'Count text characters']
  ]},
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
    ['groupinfo', 'Show group information'], ['tagall', 'Mention group members'], ['link', 'Get group invite link']
  ]}
];

export function renderCommandCatalog(prefix = '.') {
  return commandCatalog.map(({ category, commands }) => `\n${category}\n${commands.map(([name, description]) => `${prefix}${name} — ${description}`).join('\n')}`).join('\n');
}
