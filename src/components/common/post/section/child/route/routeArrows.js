import {LngLat} from "maplibre-gl";

const SPACING = 90; // pixels between two arrows
const REACH = 14; // pixels before and after an arrow that decide where it points, so that small bends don't matter

/** Meters per pixel of the map. */
const getScale = (zoom, latitude) => 40_075_017 * Math.cos(latitude * Math.PI / 180) / (512 * 2 ** zoom);

/** Returns the length of a line in meters, and a function that finds the point at some distance from its beginning. */
function measure(line) {
    const points = line.map(point => LngLat.convert(point));
    const distances = [0];
    for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + points[i - 1].distanceTo(points[i]));
    const length = distances.at(-1);

    function getPoint(distance) {
        const target = Math.min(length, Math.max(0, distance));
        const i = Math.max(1, distances.findIndex(value => value >= target));
        const t = (target - distances[i - 1]) / (distances[i] - distances[i - 1] || 1);
        const [from, to] = [line[i - 1], line[i]];
        return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    }

    return {length, getPoint};
}

/** Clockwise degrees from east, which is where the arrow icon points. */
function getRotation(from, to) {
    const x = (to[0] - from[0]) * Math.cos(from[1] * Math.PI / 180);
    return -Math.atan2(to[1] - from[1], x) * 180 / Math.PI;
}

/** Arrows in the direction of travel, for each zoom level from `minZoom` to `maxZoom`: {point, rotation, zoom}. */
export function getArrows(lines, minZoom, maxZoom) {
    const arrows = [];
    for (const line of lines) {
        const {length, getPoint} = measure(line);
        for (let zoom = minZoom; zoom <= maxZoom; zoom++) {
            // They stay until the next level, so the spacing is right halfway there
            const scale = getScale(zoom + .5, line[0][1]);
            for (let distance = SPACING * scale / 2; distance < length; distance += SPACING * scale) {
                const rotation = getRotation(getPoint(distance - REACH * scale), getPoint(distance + REACH * scale));
                arrows.push({point: getPoint(distance), rotation, zoom});
            }
        }
    }
    return arrows;
}
