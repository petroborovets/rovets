import {LngLat, LngLatBounds, Map as MapLibre, setWorkerUrl} from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import s from "./RouteMap.module.css";
import {getArrows} from "./routeArrows.js";
import {addRouteIcon} from "./routeIcons.js";
import {PADDING} from "./routeShape.js";

setWorkerUrl(workerUrl);

// The same movement as opening a photo, see createPhotoViewer.js. The map needs its easing as a function.
const DURATION = 350;
const EASING = "cubic-bezier(.32, .72, 0, 1)";
const ease = (t) => 1 - (1 - t) ** 4;

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
// Closer than that, the rounding of the route becomes visible
const MAX_ZOOM = 14;
// Farther than that, the arrows don't change anymore
const MIN_ARROW_ZOOM = 7;

const LABELS = {
    en: ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]],
    ukr: ["coalesce", ["get", "name:uk"], ["get", "name"]],
};

// The ready-made dark style is nearly empty, so this is the light one in other colors, by layer name. The first match wins.
const DARK_COLORS = [
    [/^background/, "#161618"],
    [/^(park|landcover_wood)/, "#1b241e"],
    [/^water/, "#23343f"],
    [/casing|^boundary/, "#3d3d42"],
    [/^(highway|tunnel|railway)/, "#2e2e33"],
    [/./, "#1d1d20"],
];

const darkMode = window.matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let loadedStyle;

function loadStyle() {
    loadedStyle ??= fetch(STYLE_URL).then(response => {
        if (!response.ok) throw new Error(`Map style: ${response.status}`);
        return response.json();
    }).catch(error => {
        loadedStyle = undefined; // to try again next time
        throw error;
    });
    return loadedStyle;
}

/** A layer of the light style in dark colors. */
function darken(layer, labelColor) {
    if (layer.type === "symbol") {
        return {...layer, paint: {...layer.paint, "text-color": labelColor, "text-halo-color": "rgba(0, 0, 0, .6)"}};
    }
    const [, color] = DARK_COLORS.find(([pattern]) => pattern.test(layer.id));
    const paint = {...layer.paint, [`${layer.type}-color`]: color};
    delete paint["fill-outline-color"];
    return {...layer, paint};
}

/** The route, its ends and its arrows. The real start and finish are not in it, see src/editor/route.js. */
function toGeoJson(lines) {
    const createFeature = (part, type, coordinates, properties) => (
        {type: "Feature", properties: {part, ...properties}, geometry: {type, coordinates}}
    );
    return {
        type: "FeatureCollection",
        features: [
            createFeature("line", "MultiLineString", lines),
            createFeature("start", "Point", lines[0][0]),
            createFeature("finish", "Point", lines.at(-1).at(-1)),
            ...getArrows(lines, MIN_ARROW_ZOOM, MAX_ZOOM).map(({point, ...arrow}) => createFeature("arrow", "Point", point, arrow)),
        ],
    };
}

function getBounds(lines) {
    const bounds = new LngLatBounds();
    for (const line of lines) {
        for (const point of line) bounds.extend(point);
    }
    return bounds;
}

/** Whether a route ends where it starts, so that the two markers would cover each other. They are shown side by side then. */
function areEndsClose(lines) {
    const [start, finish] = [lines[0][0], lines.at(-1).at(-1)].map(point => LngLat.convert(point));
    const bounds = getBounds(lines);
    return start.distanceTo(finish) < bounds.getSouthWest().distanceTo(bounds.getNorthEast()) * .04;
}

const ICON_ID = /^route-(arrow|start|finish)-/;

/** The map style for the current color scheme, with place names in one language and the route under them. */
async function createStyle({lines, language, element}) {
    const base = await loadStyle();
    const isDark = darkMode.matches;
    const getColor = (name) => getComputedStyle(element).getPropertyValue(name);
    const isPart = (part) => ["==", ["get", "part"], part];
    const line = {
        type: "line", source: "route", filter: isPart("line"), layout: {"line-cap": "round", "line-join": "round"},
    };
    // Every color scheme has its own icons
    const getIcon = (name) => `route-${name}-${isDark ? "dark" : "light"}`;
    const createEnd = (name, offset) => ({
        id: `route-${name}`, type: "symbol", source: "route", filter: isPart(name),
        layout: {"icon-image": getIcon(name), "icon-allow-overlap": true, "icon-offset": areEndsClose(lines) ? [offset, 0] : [0, 0]},
    });
    const layers = base.layers
        // Road signs are white pictures
        .filter(({id}) => !isDark || !id.includes("shield"))
        .map(layer => {
            const colored = isDark ? darken(layer, getColor("--text-secondary")) : layer;
            // Road numbers are labels too, but have no name
            if (!JSON.stringify(layer.layout?.["text-field"] ?? "").includes("name")) return colored;
            return {...colored, layout: {...layer.layout, "text-field": LABELS[language]}};
        });
    // Above all roads, but under the labels, which also take the place of arrows
    const position = layers.findLastIndex(({type}) => type !== "symbol") + 1;

    return {
        ...base,
        sources: {...base.sources, route: {type: "geojson", data: toGeoJson(lines)}},
        layers: layers.toSpliced(position, 0,
            {...line, id: "route-outline", paint: {"line-width": 7, "line-color": getColor("--background")}},
            {...line, id: "route", paint: {"line-width": 4, "line-color": getColor("--route")}},
            {
                id: "route-arrows", type: "symbol", source: "route",
                filter: ["all", isPart("arrow"), ["==", ["get", "zoom"], ["max", ["zoom"], MIN_ARROW_ZOOM]]],
                layout: {
                    "icon-image": getIcon("arrow"), "icon-rotate": ["get", "rotation"], "icon-rotation-alignment": "map",
                },
            },
        ).concat(createEnd("start", -12), createEnd("finish", 12)),
    };
}

/**
 * A map of a route that stands still in `frame` and can be moved around in `dialog`, which fills the screen. It is the
 * same map in both, so opening it only uncovers more of it.
 */
export async function createRouteMap({frame, dialog, lines, language, onReady}) {
    let bounds = getBounds(lines);
    let isOpen = false;
    let isClosing = false;
    let isDestroyed = false;

    const container = document.createElement("div");
    container.className = s.map;
    container.inert = true; // the button above it opens it

    const style = await createStyle({lines, language, element: frame});
    frame.append(container);

    const map = new MapLibre({
        container,
        style,
        bounds,
        fitBoundsOptions: {padding: PADDING},
        maxZoom: MAX_ZOOM,
        attributionControl: false, // RouteMap.jsx has its own, for both places
        dragRotate: false,
        touchPitch: false,
        pitchWithRotate: false,
    });
    map.setMissingStyleImageResolver(id => {
        const [, name] = id.match(ICON_ID) ?? [];
        const getColor = (color) => getComputedStyle(frame).getPropertyValue(color);
        if (name) addRouteIcon(map, id, name, {color: getColor("--route"), outline: getColor("--background")});
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.on("resize", () => {
        if (!isOpen) map.fitBounds(bounds, {padding: PADDING, animate: false});
    });
    // Not in the styles, where it would run again each time the map moves between the frame and the dialog
    container.animate({opacity: [0, 1]}, {duration: 300});
    map.once("load", onReady);

    async function refreshStyle() {
        try {
            const newStyle = await createStyle({lines, language, element: frame});
            if (!isDestroyed) map.setStyle(newStyle);
        } catch {
            // Offline: the map keeps its old look
        }
    }
    darkMode.addEventListener("change", refreshStyle);

    /** The camera that shows the full-screen map exactly as it is in the frame. */
    function getFrameCamera() {
        const rect = frame.getBoundingClientRect();
        const {width, height} = dialog.getBoundingClientRect();
        const x = (width - rect.width) / 2;
        const y = (height - rect.height) / 2;
        const camera = map.cameraForBounds(bounds, {
            padding: {left: x + PADDING, right: x + PADDING, top: y + PADDING, bottom: y + PADDING},
        });
        return {center: camera.center, zoom: camera.zoom, offset: [rect.left - x, rect.top - y]};
    }

    function getFrameClip() {
        const rect = frame.getBoundingClientRect();
        const {width, height} = dialog.getBoundingClientRect();
        const edges = [rect.top, width - rect.right, height - rect.bottom, rect.left].map(edge => `${edge}px`).join(" ");
        return `inset(${edges} round ${getComputedStyle(frame).borderRadius})`;
    }

    function moveTo(parent) {
        parent.append(container);
        container.inert = parent === frame;
        map.resize();
    }

    function settle() {
        if (!isOpen || isDestroyed) return;
        isOpen = false;
        isClosing = false;
        moveTo(frame);
        map.fitBounds(bounds, {padding: PADDING, animate: false});
        map.redraw(); // now, so that the frame is never empty
        dialog.close();
    }
    dialog.addEventListener("close", settle); // the browser can close it on its own

    return {
        update(changes) {
            if (changes.lines === lines && changes.language === language) return;
            const isNewLanguage = changes.language !== language;
            ({lines, language} = changes);
            bounds = getBounds(lines);
            map.getSource("route")?.setData(toGeoJson(lines));
            if (!isOpen) map.fitBounds(bounds, {padding: PADDING, animate: false});
            if (isNewLanguage) refreshStyle();
        },

        open() {
            if (isOpen) return;
            isOpen = true;
            dialog.showModal();
            const slot = dialog.firstElementChild;
            moveTo(slot);
            const duration = reducedMotion.matches ? 0 : DURATION;
            map.easeTo({...getFrameCamera(), animate: false});
            map.redraw();
            dialog.animate({clipPath: [getFrameClip(), "inset(0px round 0px)"]}, {duration, easing: EASING});
            map.fitBounds(bounds, {padding: PADDING * 1.5, duration, easing: ease});
        },

        close() {
            if (!isOpen || isClosing) return;
            isClosing = true;
            const duration = reducedMotion.matches ? 0 : DURATION;
            map.easeTo({...getFrameCamera(), duration, easing: ease});
            const animation = dialog.animate({clipPath: ["inset(0px round 0px)", getFrameClip()]},
                {duration, easing: EASING, fill: "forwards"});
            animation.finished.then(() => {
                settle();
                animation.cancel();
            }, () => {});
        },

        destroy() {
            isDestroyed = true;
            darkMode.removeEventListener("change", refreshStyle);
            dialog.removeEventListener("close", settle);
            if (dialog.open) dialog.close();
            map.remove();
            container.remove();
        },
    };
}
