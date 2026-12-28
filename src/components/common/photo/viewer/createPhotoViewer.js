import PhotoSwipe from "photoswipe";
import "photoswipe/style.css";
import s from "./PhotoViewer.module.css";
import {getFullPhoto} from "../photoSources.js";

// The same movement as opening a post, see App.css
const DURATION = 350;
const EASING = "cubic-bezier(.32, .72, 0, 1)";

/** The date and the time of a photo as its camera recorded them, wherever the visitor is. */
function formatTakenAt(takenAt, isEnglish) {
    // It has no time zone, so it's read and written as if it was UTC, which keeps it from shifting
    const date = new Date(`${takenAt}Z`);
    const format = options => date.toLocaleString(isEnglish ? "en-US" : "uk-UA", {timeZone: "UTC", ...options});
    return [format({dateStyle: "long"}), format({timeStyle: "short"})];
}

function createCameraDetails({camera, lens, focalLength35, focalLength, aperture, shutter, iso, takenAt}, isEnglish) {
    // Phones repeat their own name there, e.g. "iPhone 12 back dual wide camera 4.2mm f/1.6"
    const isBuiltInLens = lens?.startsWith(camera);
    const lines = [
        [camera, !isBuiltInLens && lens],
        [shutter, aperture, iso && `ISO ${iso}`, focalLength35 ?? focalLength],
        takenAt ? formatTakenAt(takenAt, isEnglish) : [],
    ];
    return lines.map(line => {
        const element = document.createElement("p");
        element.append(...line.filter(Boolean).map(text => {
            const item = document.createElement("span");
            item.textContent = text;
            return item;
        }));
        return element;
    });
}

/** Adds the "i" button, which shows the camera details and the capture time of the current photo. */
function addCameraDetails(viewer, isEnglish) {
    viewer.on("uiRegister", () => {
        let button;
        let panel;

        viewer.ui.registerElement({
            name: "details",
            className: s.details,
            appendTo: "wrapper",
            onInit: element => {
                panel = element;
                panel.id = "photo-details";
                panel.hidden = true;
            },
        });

        viewer.ui.registerElement({
            name: "detailsButton",
            className: s.details_button,
            isButton: true,
            appendTo: "wrapper",
            title: isEnglish ? "Camera details" : "Деталі зйомки",
            html: "i",
            onInit: element => {
                button = element;
                button.setAttribute("aria-controls", panel.id);
                button.setAttribute("aria-expanded", "false");

                viewer.on("change", () => {
                    const {camera} = viewer.currSlide.data;
                    // A hidden button would lose the keyboard focus
                    if (!camera && document.activeElement === button) viewer.element.focus();
                    button.hidden = !camera;
                    // An empty panel is hidden too, see the styles
                    panel.replaceChildren(...(camera ? createCameraDetails(camera, isEnglish) : []));
                });
            },
            onClick: () => {
                panel.hidden = !panel.hidden;
                button.setAttribute("aria-expanded", String(!panel.hidden));
            },
        });
    });
}

/**
 * Hides the photo on the page while its copy is in the viewer, so that it seems to be the same photo moving, and keeps
 * the page at the current photo, so that closing has somewhere to return to.
 */
function followOnPage(viewer, photos) {
    const opener = document.activeElement;
    let hidden;

    const show = () => hidden?.style.removeProperty("visibility");

    viewer.on("change", () => {
        const photo = photos[viewer.currIndex];
        photo.onShow?.();
        show();
        hidden = photo.getElement();
        if (!hidden) return;

        hidden.style.visibility = "hidden";
        const {top, bottom} = hidden.getBoundingClientRect();
        if (bottom <= 0 || top >= window.innerHeight) hidden.scrollIntoView({block: "center", behavior: "instant"});
    });
    viewer.on("destroy", () => {
        show();
        // The library would also scroll to the opener, which may be far from the current photo
        (hidden?.closest("button") ?? opener)?.focus({preventScroll: true});
    });
}

/**
 * A full-screen viewer for a set of photos: `path`, `alt`, `getElement` (its <img> on the page), and optionally
 * `onShow`, called when the viewer gets to the photo.
 */
export function createPhotoViewer({photos, index, language}) {
    const isEnglish = language === "en";
    const isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const viewer = new PhotoSwipe({
        dataSource: photos.map(({path, alt}) => ({...getFullPhoto(path), alt})),
        index,
        mainClass: s.viewer,
        bgOpacity: 1,
        showHideAnimationType: isReducedMotion ? "none" : "zoom",
        showAnimationDuration: DURATION,
        hideAnimationDuration: DURATION,
        zoomAnimationDuration: isReducedMotion ? 0 : DURATION,
        easing: EASING,
        returnFocus: false, // see followOnPage
        zoom: false, // the button; double-tap, pinch and click still zoom
        closeTitle: isEnglish ? "Close" : "Закрити",
        arrowPrevTitle: isEnglish ? "Previous" : "Попереднє",
        arrowNextTitle: isEnglish ? "Next" : "Наступне",
        errorMsg: isEnglish ? "The photo can't be loaded" : "Не вдалося завантажити фото",
    });

    viewer.addFilter("thumbEl", (_, data, photoIndex) => photos[photoIndex].getElement());
    viewer.addFilter("itemData", (data, photoIndex) => {
        const element = photos[photoIndex].getElement();
        if (!element) return data;
        return {
            ...data,
            // The version that's already on the page, shown until the larger one loads
            msrc: element.currentSrc || element.src,
            thumbCropped: getComputedStyle(element).objectFit === "cover",
        };
    });

    addCameraDetails(viewer, isEnglish);
    followOnPage(viewer, photos);
    return viewer;
}
