import { HASH_FACTOR, INITIAL, MAX_VALUE } from '#constants/hash';

export const getHash = input =>
  [...input].reduce((hash, char) => (hash * HASH_FACTOR + char.charCodeAt(0)) % MAX_VALUE, INITIAL);
