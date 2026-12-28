import photos from "virtual:photos";

const getUrl = (path, size) => encodeURI(`${import.meta.env.BASE_URL}photos/${path}/${size}.webp`);
const getSrcSet = (path) => photos[path].widths.map(size => `${getUrl(path, size)} ${size}w`).join(", ");

/** Sources for a photo from the photos/ folder, given its path as written in a post. */
export function getPhotoSources(path) {
    const {width, height, widths, color} = photos[path];

    return {
        width,
        height,
        color,
        thumbnail: getUrl(path, widths[0]),
        src: getUrl(path, widths.find(size => size >= 800) ?? widths.at(-1)),
        srcSet: getSrcSet(path),
    };
}

/** Whether an image came from a camera. Screenshots, maps and drawings have no camera details. */
export const isPhotograph = (path) => Boolean(photos[path].camera);

/** The largest published version of a photo and its camera details, for the full-screen viewer. */
export function getFullPhoto(path) {
    const {width, height, widths, camera} = photos[path];
    const fullWidth = widths.at(-1);

    return {
        src: getUrl(path, fullWidth),
        srcset: getSrcSet(path),
        width: fullWidth,
        height: Math.round(height * fullWidth / width),
        camera,
    };
}
