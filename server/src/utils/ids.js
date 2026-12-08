import crypto from 'node:crypto';

// No 0/O or 1/I, so an ID is easy to read out at the venue.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

// 32^10 possibilities: unique in practice and not guessable.
export function createRegistrationId() {
  const bytes = crypto.randomBytes(10);
  return 'REG-' + Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('');
}

export const createShortId = () => crypto.randomBytes(6).toString('hex');
