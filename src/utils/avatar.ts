// Rules for an elder profile photo (T-027, BR-46): which picked images are sent, and how the
// `avatar` part is described. Pure, so scripts/check-avatar.mjs can run it under Node.

/** The fields of an expo-image-picker asset used here. `file` is set on web only. */
export type PickedImage = {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
  file?: Blob;
};

/** A photo ready for the `avatar` part. `uri` also previews it before saving. */
export type AvatarFile = { uri: string; name: string; type: string; file?: Blob };

export const AVATAR_TYPE_ERROR = 'Chọn ảnh JPG, PNG hoặc WebP.';

// The types BR-46 accepts, with the extension the part's file name gets.
const ACCEPTED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function typeFromPath(path: string) {
  const extension = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(path)?.[1].toLowerCase();
  return extension ? BY_EXTENSION[extension] : undefined;
}

/** The picked image as an `avatar` part, or the message to show when its type is not accepted. */
export function avatarFile(image: PickedImage): AvatarFile | { error: string } {
  const reported = image.mimeType || image.file?.type || undefined;
  const type =
    (reported === 'image/jpg' ? 'image/jpeg' : reported) ??
    typeFromPath(image.fileName ?? '') ??
    typeFromPath(image.uri);
  if (!type || !ACCEPTED[type]) return { error: AVATAR_TYPE_ERROR };
  return { uri: image.uri, name: `avatar.${ACCEPTED[type]}`, type, file: image.file };
}
