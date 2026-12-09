# SIMX MD plugins

Add only tested, real commands here. A plugin must export a command name, a short description, and an async handler that receives `{ bot, message, jid, args }`.

Example shape:

```js
export const name = 'ping';
export const description = 'Check whether SIMX MD is responsive.';
export async function run({ bot, message, jid }) {
  return bot.reply(jid, 'Pong. SIMX MD is responsive.', message);
}
```

Plugins are kept separate from the core WhatsApp connection so each command can be tested before it is registered. Do not add duplicate aliases just to inflate the command count. Every published command must perform the action described in the menu and catalog.
