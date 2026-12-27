// Turns an exported ride into the line that a map shows. Routes are public and rides usually start at home, so the start,
// the finish and everything except the line itself are removed here, before anything is saved. The editor, the dev server
// and the checks in scripts/ share this file.
//
// A route is a list of lines, and a line is a list of [longitude, latitude]. It has several lines if the middle of the
// ride came close to a hidden place.

/** Nothing closer than this to a hidden place gets published, in meters. */
export const MIN_HIDDEN = 500;
export const MAX_HIDDEN = 20_000;

// Each end is also cut by a random distance. Otherwise all ends would be equally far from home, which gives it away.
const EXTRA_CUT = [50, 350];
const DECIMALS = 4; // about 10 m
const TOLERANCE = 8; // meters that the simplified line may be off
const MIN_LINE = 300; // meters; shorter leftovers are dropped

const METERS_PER_DEGREE = 111_320;

/** Meters east and north of `origin`. Precise enough around one ride. */
function project([lng, lat], origin) {
    return [
        (lng - origin[0]) * METERS_PER_DEGREE * Math.cos(origin[1] * Math.PI / 180),
        (lat - origin[1]) * METERS_PER_DEGREE,
    ];
}

/** Meters from `point` to the closest part of the segment from `a` to `b`. */
function getSegmentDistance(point, a, b) {
    const [ax, ay] = project(a, point);
    const [bx, by] = project(b, point);
    const [dx, dy] = [bx - ax, by - ay];
    const length = dx * dx + dy * dy;
    const t = length ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / length)) : 0;
    return Math.hypot(ax + t * dx, ay + t * dy);
}

const getDistance = (a, b) => Math.hypot(...project(b, a));

const getLineLength = (line) => line.reduce((sum, point, i) => i ? sum + getDistance(line[i - 1], point) : 0, 0);

/** Length of a route in meters. */
export const getLength = (lines) => lines.reduce((sum, line) => sum + getLineLength(line), 0);

/** How close a route comes to a place, in meters. */
export function getDistanceTo(lines, place) {
    let closest = Infinity;
    for (const line of lines) {
        for (let i = 1; i < line.length; i++) closest = Math.min(closest, getSegmentDistance(place, line[i - 1], line[i]));
    }
    return closest;
}

/** The recorded points of a GPX file. Times, heart rate and everything else in it are ignored. */
export function parseGpx(text) {
    const points = [];
    for (const [tag] of text.matchAll(/<trkpt\b[^>]*>/g)) {
        const lat = Number(tag.match(/\slat=["']([^"']+)["']/)?.[1]);
        const lng = Number(tag.match(/\slon=["']([^"']+)["']/)?.[1]);
        // Devices write 0, 0 while they have no signal
        if (Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng)) points.push([lng, lat]);
    }
    return points;
}

/** Splits a line wherever it comes closer to one of the `areas` than their radius. */
function cutAreas(points, areas) {
    const isHidden = (a, b) => areas.some(({place, radius}) => getSegmentDistance(place, a, b) < radius);
    const lines = [];
    let line = [];
    for (const point of points) {
        const isPointHidden = isHidden(point, point);
        // A segment can cross an area with both its ends outside, where the recording has a gap
        if (isPointHidden || (line.length && isHidden(line.at(-1), point))) {
            if (line.length) lines.push(line);
            line = isPointHidden ? [] : [point];
        } else {
            line.push(point);
        }
    }
    if (line.length) lines.push(line);
    return lines;
}

function trimStart(line, distance) {
    let i = 0;
    while (i < line.length - 1 && distance > 0) {
        distance -= getDistance(line[i], line[i + 1]);
        i++;
    }
    return line.slice(i);
}

/** Douglas-Peucker: leaves out the points that the line passes within TOLERANCE anyway. */
function simplify(line) {
    const kept = new Set([0, line.length - 1]);
    const ranges = [[0, line.length - 1]];
    while (ranges.length) {
        const [first, last] = ranges.pop();
        let farthest = 0;
        let index = 0;
        for (let i = first + 1; i < last; i++) {
            const distance = getSegmentDistance(line[i], line[first], line[last]);
            if (distance > farthest) [farthest, index] = [distance, i];
        }
        if (farthest <= TOLERANCE) continue;
        kept.add(index);
        ranges.push([first, index], [index, last]);
    }
    return line.filter((_, i) => kept.has(i));
}

const round = (line) => line
    .map(point => point.map(value => Number(value.toFixed(DECIMALS))))
    .filter(([lng, lat], i, points) => !i || lng !== points[i - 1][0] || lat !== points[i - 1][1]);

/** Random numbers for cleanRoute. Keep them for a ride, so that its line doesn't change with every call. */
export const createSeeds = () => Array.from({length: 16}, () => Math.random());

/**
 * The public part of a ride. `start` and `finish` are how many meters around the first and the last point to hide, and
 * `places` are other points to stay away from. Returns an empty list if nothing is left.
 */
export function cleanRoute({points, seeds, start, finish, places = []}) {
    if (points.length < 2) return [];
    const areas = [
        {place: points[0], radius: Math.max(start, MIN_HIDDEN)},
        {place: points.at(-1), radius: Math.max(finish, MIN_HIDDEN)},
        ...places.map(place => ({place, radius: MIN_HIDDEN})),
    ];
    const getExtra = (i) => EXTRA_CUT[0] + seeds[i % seeds.length] * (EXTRA_CUT[1] - EXTRA_CUT[0]);

    return cutAreas(points, areas)
        .map((line, i) => trimStart(line, getExtra(2 * i)).reverse())
        .map((line, i) => trimStart(line, getExtra(2 * i + 1)).reverse())
        .filter(line => line.length > 1 && getLineLength(line) >= MIN_LINE)
        .map(line => round(simplify(line)))
        .filter(line => line.length > 1);
}

const isCoordinate = (value, limit) =>
    typeof value === "number" && Math.abs(value) <= limit && Number(value.toFixed(DECIMALS)) === value;

/** Whether `route` is only rounded lines, without anything else that a ride file contains. */
export function isCleanRoute(route) {
    return Array.isArray(route) && route.length > 0 && route.every(line =>
        Array.isArray(line) && line.length > 1 && line.every(point =>
            Array.isArray(point) && point.length === 2 && isCoordinate(point[0], 180) && isCoordinate(point[1], 90)));
}
