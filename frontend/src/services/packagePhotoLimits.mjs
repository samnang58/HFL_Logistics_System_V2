// Client-side convenience checks only; Laravel remains authoritative.
export const MAX_PACKAGE_PHOTOS = 10;
export const MAX_PACKAGE_PHOTO_BYTES = 5 * 1024 * 1024;

export function packagePhotoSelectionError(files, existingCount) {
  if (files.length > MAX_PACKAGE_PHOTOS || existingCount + files.length > MAX_PACKAGE_PHOTOS) {
    return 'A package can have at most 10 uploaded photos.';
  }
  if (files.some((file) => file.size > MAX_PACKAGE_PHOTO_BYTES)) {
    return 'Each photo must be 5 MB or smaller.';
  }
  return null;
}
