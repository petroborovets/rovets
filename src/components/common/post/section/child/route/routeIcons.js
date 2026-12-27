const SIZE = 24; // pixels on the map
const RATIO = 3; // sharp on phones and 4K screens

function drawCircle(context, radius, color) {
    context.beginPath();
    context.arc(SIZE / 2, SIZE / 2, radius, 0, 2 * Math.PI);
    context.fillStyle = color;
    context.fill();
}

const drawings = {
    // Points right, the direction in which the map draws along a line
    arrow(context, {color, outline}) {
        context.beginPath();
        context.moveTo(18, 12);
        context.lineTo(7, 5.5);
        context.lineTo(9.5, 12);
        context.lineTo(7, 18.5);
        context.closePath();
        context.lineJoin = "round";
        context.lineWidth = 4;
        context.strokeStyle = outline;
        context.stroke();
        context.fillStyle = color;
        context.fill();
    },

    // A "play" sign
    start(context) {
        drawCircle(context, 11.5, "#ffffff");
        drawCircle(context, 9.5, "#1f9d4d");
        context.beginPath();
        context.moveTo(9.5, 7.5);
        context.lineTo(16.5, 12);
        context.lineTo(9.5, 16.5);
        context.closePath();
        context.fillStyle = "#ffffff";
        context.fill();
    },

    // A checkered flag
    finish(context) {
        drawCircle(context, 11.5, "#ffffff");
        drawCircle(context, 9.5, "#1d1d1f");
        context.save();
        context.beginPath();
        context.arc(SIZE / 2, SIZE / 2, 8.5, 0, 2 * Math.PI);
        context.clip();
        context.fillStyle = "#ffffff";
        const square = 4.25;
        for (let row = 0; row < 4; row++) {
            for (let column = row % 2; column < 4; column += 2) {
                context.fillRect(3.5 + column * square, 3.5 + row * square, square, square);
            }
        }
        context.restore();
    },
};

/** Adds an icon to the map: "arrow", "start" or "finish". */
export function addRouteIcon(map, id, name, colors) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE * RATIO;
    const context = canvas.getContext("2d");
    context.scale(RATIO, RATIO);
    drawings[name](context, colors);
    map.addImage(id, context.getImageData(0, 0, canvas.width, canvas.height), {pixelRatio: RATIO});
}
