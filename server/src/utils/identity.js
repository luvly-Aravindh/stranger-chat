import { randomBytes, randomInt } from 'node:crypto';

const ANIMALS = [
  'Panda', 'Fox', 'Tiger', 'Owl', 'Otter', 'Koala', 'Falcon', 'Dolphin', 'Lynx', 'Raven',
  'Wolf', 'Penguin', 'Hedgehog', 'Badger', 'Heron', 'Gecko', 'Jaguar', 'Moose', 'Seal', 'Sparrow',
];

/** Internal-only temporary ID, e.g. "anonymous_8f32a1". Never sent to other users. */
export function generateAnonymousId(isTaken = () => false) {
  let id;
  do {
    id = `anonymous_${randomBytes(3).toString('hex')}`;
  } while (isTaken(id));
  return id;
}

/** Public, non-identifying display name, e.g. "Anonymous Fox". */
export function generateDisplayName() {
  return `Anonymous ${ANIMALS[randomInt(ANIMALS.length)]}`;
}
