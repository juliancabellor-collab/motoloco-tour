import { handlers } from '../lib/tabla.js';
import { store } from '../lib/blob.js';

export const { GET, POST } = handlers(store);
