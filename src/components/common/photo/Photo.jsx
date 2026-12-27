import {getPhotoSources} from "./photoSources.js";

/**
 * `sizes` tells the browser how wide the photo is shown, so that it downloads the smallest version that fits.
 *
 * Keep `loading="lazy"` even for photos at the top of a page: React holds page transitions for up to half a second
 * while other images load. `hasPlaceholder` shows the small version, which a card has already loaded, until then.
 */
function Photo({path, sizes, alt, className, hasPlaceholder = false}) {
    const {src, srcSet, width, height} = getPhotoSources(path);
    const style = hasPlaceholder ? {background: `url("${src}") center / cover`} : undefined;

    return <img className={className} style={style} src={src} srcSet={srcSet} sizes={sizes} width={width} height={height}
                alt={alt} loading="lazy" decoding="async"/>
}

export default Photo;
