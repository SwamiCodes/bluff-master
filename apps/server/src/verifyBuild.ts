import { createBluffServer } from './server.js';

if (typeof createBluffServer !== 'function') {
  throw new Error('createBluffServer export missing');
}

console.log('Bluff server runtime verified.');
