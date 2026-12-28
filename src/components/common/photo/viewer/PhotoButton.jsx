import s from "./PhotoButton.module.css";
import {useLanguage} from "../../../../context/LanguageContext.jsx";
import {usePhotoViewer} from "./usePhotoViewer.js";

/** Opens the photo inside it full screen, together with the other PhotoButtons on the page. */
function PhotoButton({path, className, style, rise, children}) {
    const {language} = useLanguage();
    const openPhotoViewer = usePhotoViewer();

    function onClick(event) {
        // Without the photos of hidden albums, see PhotoAlbum.jsx
        const buttons = [...document.querySelectorAll("button[data-photo]:not([inert] *)")];
        const photos = buttons.map(button => {
            const image = button.querySelector("img");
            return {path: button.dataset.photo, alt: image.alt, getElement: () => image};
        });
        openPhotoViewer(photos, buttons.indexOf(event.currentTarget));
    }

    return (
        <button type="button" className={`${s.photo_button} ${className}`} style={style} onClick={onClick}
                data-photo={path} data-rise={rise}
                aria-label={language === "en" ? "Open photo full screen" : "Відкрити фото на весь екран"}>
            {children}
        </button>
    );
}

export default PhotoButton;
