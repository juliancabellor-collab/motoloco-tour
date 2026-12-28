import { handlers } from '../lib/reto.js';
import { storeReto } from '../lib/blob.js';

export const { GET, POST } = handlers(storeReto);
