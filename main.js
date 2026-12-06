/**
 * SIMX MD production entrypoint.
 * The application remains pairing-safe by default; the WhatsApp client only
 * starts when START_BOT=true is explicitly configured by the owner.
 */
process.on('unhandledRejection', (error) => {
  console.error('[SIMX MD] Unhandled rejection:', error?.message || error);
  process.exitCode = 1;
});

process.on('uncaughtException', (error) => {
  console.error('[SIMX MD] Uncaught exception:', error?.message || error);
  process.exit(1);
});

const shutdown = (signal) => {
  console.log(`[SIMX MD] ${signal} received; shutting down cleanly.`);
  process.exit(0);
};

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

const banner = `
███████╗██╗███╗   ███╗██╗  ██╗
██╔════╝██║████╗ ████║╚██╗██╔╝
███████╗██║██╔████╔██║ ╚███╔╝ 
╚════██║██║██║╚██╔╝██║ ██╔██╗ 
███████║██║██║ ╚═╝ ██║██╔╝ ██╗
╚══════╝╚═╝╚═╝     ╚═╝╚═╝  ╚═╝
             M D  •  PROFESSIONAL WHATSAPP BOT
`;

console.log(banner);
console.log('[SIMX MD] v1.0.0 • production launcher • English mode');
console.log('[SIMX MD] Starting secure pairing service…');
await import('./src/index.js');
