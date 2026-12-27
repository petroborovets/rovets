import photos from "virtual:photos";

/** Sources for a photo from the photos/ folder, given its path as written in a post. */
export function getPhotoSources(path) {
    const {width, height, widths} = photos[path];
    const url = (size) => encodeURI(`${import.meta.env.BASE_URL}photos/${path}/${size}.webp`);

    return {
        width,
        height,
        thumbnail: url(widths[0]),
        src: url(widths[Math.min(1, widths.length - 1)]),
        srcSet: widths.map(size => `${url(size)} ${size}w`).join(", "),
    };
}
