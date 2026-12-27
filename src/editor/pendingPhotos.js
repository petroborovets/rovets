// Photos that were added in the editor but not saved yet. They stay in the browser until then, so that changing your mind
// leaves no files behind. Until they get a real path, posts refer to them as "new:1".

const pending = new Map();

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function addPendingPhoto(file) {
    const path = `new:${pending.size + 1}`;
    pending.set(path, {file, url: URL.createObjectURL(file)});
    return path;
}

export const getPendingFile = (path) => pending.get(path)?.file;

export const getPhotoName = (path) => getPendingFile(path)?.name ?? path;

export function getPhotoUrl(path) {
    return pending.get(path)?.url ?? encodeURI(`${import.meta.env.BASE_URL}photos/${path}/320.webp`);
}
