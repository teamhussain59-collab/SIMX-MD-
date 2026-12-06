import 'dotenv/config';
import path from 'node:path';

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};

export const config = {
  port: Number(process.env.PORT || 3000),
  prefix: process.env.PREFIX || '.',
  pairingPagePassword: process.env.PAIRING_PAGE_PASSWORD || '',
  ownerNumber: process.env.OWNER_NUMBER || '',
  pairNumber: process.env.PAIR_NUMBER || '',
  sessionDir: path.resolve(process.env.SESSION_DIR || './sessions'),
  dataDir: path.resolve(process.env.DATA_DIR || './data'),
  logLevel: process.env.LOG_LEVEL || 'info',
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
  ollamaModel: process.env.OLLAMA_MODEL || 'llama3.2',
  autoReactEmoji: process.env.AUTO_REACT_EMOJI || '✨',
  nodeEnv: process.env.NODE_ENV || 'development'
};

export function validatePairingConfig() {
  required('PAIRING_PAGE_PASSWORD');
  required('PAIR_NUMBER');
  if (!/^\d{8,15}$/.test(config.pairNumber)) {
    throw new Error('PAIR_NUMBER must contain country code and digits only.');
  }
}
