export const channelCommandNames = [
  'channelhelp', 'channelinfo', 'channelfollow', 'channelunfollow', 'channelmute',
  'channelunmute', 'channelsubscribers', 'channelreact', 'channelcreate'
];

export function channelHelp(prefix = '.') {
  return `CHANNEL COMMANDS\n${prefix}channelhelp — show channel help\n${prefix}channelinfo <channel link or jid> — show channel details\n${prefix}channelfollow <channel link or jid> — follow a channel\n${prefix}channelunfollow <channel link or jid> — unfollow a channel\n${prefix}channelmute <channel link or jid> — mute updates\n${prefix}channelunmute <channel link or jid> — unmute updates\n${prefix}channelsubscribers <channel link or jid> — show subscriber count\n${prefix}channelreact <jid> <server message id> <emoji> — react to a post\n${prefix}channelcreate <name> | <description> — create a channel (owner only)`;
}

export function channelKey(value) {
  const input = String(value || '').trim();
  if (/^\d+-\d+@newsletter$/.test(input)) return { type: 'jid', key: input };
  const invite = input.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i)?.[1] || input.match(/^([A-Za-z0-9_-]{8,})$/)?.[1];
  return invite ? { type: 'invite', key: invite } : null;
}

export function channelMetadataText(meta) {
  if (!meta) return 'Channel not found.';
  return `Channel: ${meta.name || 'Unknown'}\nJID: ${meta.id}\nDescription: ${meta.description || 'None'}\nSubscribers: ${meta.subscribers ?? 'Unknown'}\nVerification: ${meta.verification || 'Unknown'}\nInvite: ${meta.invite ? `https://whatsapp.com/channel/${meta.invite}` : 'Unavailable'}`;
}
