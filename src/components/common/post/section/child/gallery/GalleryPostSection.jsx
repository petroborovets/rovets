import {useMemo, useRef, useState} from "react";
import ImageGallery from "react-image-gallery";
import "react-image-gallery/styles/image-gallery.css";
import s from "./GalleryPostSection.module.css";
import useMediaQuery from "../../../../../../hooks/useMediaQuery.js";
import {getPhotoSources} from "../../../../photo/photoSources.js";
import {POST_WIDTH} from "../../../../photo/photoSizes.js";
import {usePhotoViewer} from "../../../../photo/viewer/usePhotoViewer.js";
import useLanguage from "../../../../../../hooks/useLanguage.js";

function GalleryPostSection({paths, alt}) {
    const isSmallScreen = useMediaQuery("(max-width: 768px)");
    const language = useLanguage();
    const openPhotoViewer = usePhotoViewer();
    const containerRef = useRef(null);
    const galleryRef = useRef(null);
    // Changing it moves the gallery without an animation
    const [startIndex, setStartIndex] = useState(0);

    // The gallery goes back to `startIndex` whenever it gets a new array
    const items = useMemo(() => paths.map(path => {
        const {src, srcSet, thumbnail, width, height} = getPhotoSources(path);
        return {
            original: src,
            originalAlt: alt,
            srcSet,
            sizes: POST_WIDTH,
            originalWidth: width,
            originalHeight: height,
            loading: "lazy",
            thumbnail,
            thumbnailLoading: "lazy",
        };
    }), [paths, alt]);

    function getImage(index) {
        // With several photos, the gallery puts a copy of the last one before the first
        const slides = containerRef.current?.querySelectorAll(".image-gallery-slide") ?? [];
        return slides[paths.length > 1 ? index + 1 : index]?.querySelector("img");
    }

    function openCurrentPhoto() {
        galleryRef.current.pause();
        openPhotoViewer(paths.map((path, index) => ({
            path,
            alt,
            getElement: () => getImage(index),
            onShow: () => setStartIndex(index),
        })), galleryRef.current.getCurrentIndex());
    }

    // Invisible until focused with the keyboard, see the styles
    const renderFullscreenButton = () => (
        <button type="button" className={`image-gallery-icon image-gallery-fullscreen-button ${s.open_button}`}
                onClick={openCurrentPhoto}
                aria-label={language === "en" ? "Open photo full screen" : "Відкрити фото на весь екран"}>
            <svg className="image-gallery-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                 strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
            </svg>
        </button>
    );

    return (
        <div ref={containerRef}>
            <ImageGallery ref={galleryRef} additionalClass={s.gallery_section_child} items={items}
                          startIndex={startIndex} onClick={openCurrentPhoto} renderFullscreenButton={renderFullscreenButton}
                          thumbnailPosition={isSmallScreen ? "bottom" : "left"}
                          useWindowKeyDown={false} // or arrow keys move every gallery, even behind the viewer
            />
        </div>
    );
}

export default GalleryPostSection;
