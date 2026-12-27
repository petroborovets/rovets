/** Pixels between a route and the edge of its map. RouteMap.module.css has the same value. */
export const PADDING = 40;

/** A route as an SVG path. Uses the same projection as the map, so that both can show it at the same spot. */
export function getRouteShape(lines) {
    const project = ([lng, lat]) => [lng, -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI];
    const projected = lines.map(line => line.map(project));
    const points = projected.flat();
    const [left, top] = [0, 1].map(axis => points.reduce((min, point) => Math.min(min, point[axis]), Infinity));
    const [right, bottom] = [0, 1].map(axis => points.reduce((max, point) => Math.max(max, point[axis]), -Infinity));
    // Browsers round tiny numbers, so degrees are too large a unit
    const scale = 1000 / Math.max(right - left, bottom - top);
    const format = ([x, y]) => `${((x - left) * scale).toFixed(1)} ${((y - top) * scale).toFixed(1)}`;

    return {
        viewBox: `0 0 ${(right - left) * scale} ${(bottom - top) * scale}`,
        path: projected.map(line => `M${line.map(format).join("L")}`).join(""),
    };
}
