import {useState} from "react";
import s from "./Photo.module.css";
import {getPhotoSources} from "./photoSources.js";

// The version of each photo that has loaded since the site was opened, by path
const loadedPhotos = new Map();

/**
 * `sizes` tells the browser how wide the photo is shown, so that it downloads the smallest version that fits.
 *
 * Keep `loading="lazy"` even for photos at the top of a page: React holds page transitions for up to half a second
 * while other images load. `hasPlaceholder` shows a small version until then, the one from the card if it has loaded.
 *
 * `fadesIn` makes the photo appear softly, so give the element around it the photo's `color`. A photo that has already
 * been on a page appears at once: the opening animation of a post would otherwise move an empty frame on the way back.
 */
function Photo({path, sizes, alt, className = "", hasPlaceholder = false, fadesIn = false}) {
    const {src, srcSet, width, height} = getPhotoSources(path);
    const [isVisible, setIsVisible] = useState(() => !fadesIn || loadedPhotos.has(path));
    const [placeholder] = useState(() => hasPlaceholder && (loadedPhotos.get(path) ?? src));
    const style = placeholder ? {background: `url("${placeholder}") center / cover`} : undefined;

    function onLoad(event) {
        loadedPhotos.set(path, event.currentTarget.currentSrc);
        setIsVisible(true);
    }

    return <img className={`${className} ${fadesIn ? s.fading : ""} ${isVisible ? "" : s.loading}`} style={style}
                src={src} srcSet={srcSet} sizes={sizes} width={width} height={height}
                alt={alt} loading="lazy" decoding="async" onLoad={onLoad} onError={() => setIsVisible(true)}/>
}

export default Photo;
