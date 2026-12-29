import {useEffect, useState} from "react";
import s from "./Editor.module.css";
import RouteMap from "../components/common/post/section/child/route/RouteMap.jsx";
import {loadPrivatePlaces, loadRoute} from "./api.js";
import FileDrop from "./FileDrop.jsx";
import {createRide, getPublicLines, isNewRide} from "./postModel.js";
import {getLength, MAX_HIDDEN, MIN_HIDDEN, parseGpx} from "./route.js";

const toKilometers = (meters) => (meters / 1000).toFixed(1);

/** The lines of a route that is already in the project. */
function useSavedLines(name) {
    const [saved, setSaved] = useState({});

    useEffect(() => {
        if (!name) return;
        let isCurrent = true;
        loadRoute(name).then(lines => {
            if (isCurrent) setSaved({name, lines});
        }, () => {});
        return () => {
            isCurrent = false;
        };
    }, [name]);

    return saved.name === name ? saved.lines : undefined;
}

function HiddenDistance({label, value, onChange}) {
    return (
        <label>{label}: {toKilometers(value)} km
            <input type="range" min={MIN_HIDDEN} max={MAX_HIDDEN} step={100} value={value}
                   onChange={event => onChange(Number(event.target.value))}/>
        </label>
    );
}

/**
 * A ride for the map. `value` is the name of a saved route or, before the first save, the recorded ride. The recording
 * stays in this browser tab: only the line on the map here gets saved.
 */
export function RouteField({value, onChange}) {
    const isNew = isNewRide(value);
    const savedLines = useSavedLines(isNew ? "" : value);
    const lines = isNew ? getPublicLines(value) : savedLines;

    async function readRide(file) {
        const points = parseGpx(await file.text());
        if (points.length < 2) throw new Error(`${file.name} has no recorded ride in it.`);
        return createRide(points, await loadPrivatePlaces());
    }

    return (
        <FileDrop accept=".gpx" isAccepted={file => /\.gpx$/i.test(file.name)} expected="GPX files"
                  prepare={readRide} onAdd={([ride]) => onChange(ride)}
                  label={value ? "Replace: drop a GPX file here or click" : "Drop a GPX file here or click. On Strava: ⋯ > Export GPX"}>
            {lines?.length > 0 && <div className={s.route}><RouteMap lines={lines}/></div>}
            {isNew && <>
                <p>
                    {lines.length
                        ? `This line is all that becomes public: ${toKilometers(getLength(lines))} of ${toKilometers(getLength([value.points]))} km.`
                        : "Nothing is left to show. Hide less, or use a longer ride."}
                </p>
                <div className={s.settings}>
                    <HiddenDistance label="Hidden around the start" value={value.start} onChange={start => onChange({...value, start})}/>
                    <HiddenDistance label="Hidden around the finish" value={value.finish} onChange={finish => onChange({...value, finish})}/>
                </div>
                <label className={s.checkbox}>
                    <input type="checkbox" checked={value.isPrivate} onChange={event => onChange({...value, isPrivate: event.target.checked})}/>
                    Keep this start and finish off all my other maps too (remembered only on this computer)
                </label>
            </>}
        </FileDrop>
    );
}
