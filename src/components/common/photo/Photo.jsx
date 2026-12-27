import {getPhotoSources} from "./photoSources.js";

/** `sizes` tells the browser how wide the photo is shown, so that it downloads the smallest version that fits. */
function Photo({path, sizes, alt, className, loading = "lazy"}) {
    const {src, srcSet, width, height} = getPhotoSources(path);

    return <img className={className} src={src} srcSet={srcSet} sizes={sizes} width={width} height={height}
                alt={alt} loading={loading} decoding="async"/>
}

export default Photo;
