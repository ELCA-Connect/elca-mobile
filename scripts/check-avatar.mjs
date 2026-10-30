import assert from 'node:assert/strict';

import { AVATAR_TYPE_ERROR, avatarFile } from '../src/utils/avatar.ts';

// The picker's mimeType wins, and the part gets a stable name with a matching extension.
assert.deepEqual(avatarFile({ uri: 'file:///a/IMG_1.JPG', mimeType: 'image/jpeg' }), {
  uri: 'file:///a/IMG_1.JPG',
  name: 'avatar.jpg',
  type: 'image/jpeg',
  file: undefined,
});
assert.equal(avatarFile({ uri: 'file:///a/b', mimeType: 'image/png' }).type, 'image/png');
assert.equal(avatarFile({ uri: 'file:///a/b', mimeType: 'image/webp' }).name, 'avatar.webp');
// Some Android galleries report the non-standard image/jpg.
assert.equal(avatarFile({ uri: 'file:///a/b', mimeType: 'image/jpg' }).type, 'image/jpeg');

// Without a mimeType, the extension of fileName, then of the uri, decides.
assert.equal(avatarFile({ uri: 'file:///a/b', fileName: 'x.PNG' }).type, 'image/png');
assert.equal(avatarFile({ uri: 'file:///a/photo.jpeg?v=1' }).type, 'image/jpeg');

// The web File carries its own type and is passed through for FormData.
const file = new Blob([], { type: 'image/webp' });
const web = avatarFile({ uri: 'blob:http://localhost:8081/1', file });
assert.equal(web.type, 'image/webp');
assert.equal(web.file, file);

// Anything else is refused before it reaches the backend.
assert.deepEqual(avatarFile({ uri: 'file:///a/b.heic', mimeType: 'image/heic' }), {
  error: AVATAR_TYPE_ERROR,
});
assert.deepEqual(avatarFile({ uri: 'file:///a/b.gif' }), { error: AVATAR_TYPE_ERROR });
assert.deepEqual(avatarFile({ uri: 'file:///a/b' }), { error: AVATAR_TYPE_ERROR });

console.log('avatar ok');
