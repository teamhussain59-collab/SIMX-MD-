export const groupCommandNames = [
  'groupinfo', 'admins', 'members', 'tagall', 'hidetag', 'add', 'remove',
  'promote', 'demote', 'subject', 'setsubject', 'description', 'setdesc',
  'open', 'close', 'invite', 'revoke', 'leave'
];

export function normalizeTarget(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits ? `${digits}@s.whatsapp.net` : null;
}

export function groupHelp(prefix = '.') {
  return `GROUP COMMANDS\n${prefix}groupinfo — group details\n${prefix}admins — list admins\n${prefix}members — list members\n${prefix}tagall [text] — mention all members\n${prefix}hidetag [text] — mention without visible tags\n${prefix}add <number> — add a member\n${prefix}remove @user — remove a member\n${prefix}promote @user — promote a member\n${prefix}demote @user — demote an admin\n${prefix}subject <text> — change subject\n${prefix}setdesc <text> — change description\n${prefix}open — allow members to message\n${prefix}close — admins only messaging\n${prefix}invite — get invite link\n${prefix}revoke — revoke invite link\n${prefix}leave — bot leaves this group`;
}
