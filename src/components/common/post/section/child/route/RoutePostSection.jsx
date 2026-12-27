import {useEffect, useState} from "react";
import s from "./RouteMap.module.css";
import RouteMap from "./RouteMap.jsx";

// Loaded only by the posts that show them
const ROUTES = import.meta.glob("../../../../../../constants/routes/*.json", {import: "default"});

/** The map of a route from src/constants/routes/, given its file name without .json. */
function RoutePostSection({name}) {
    const [lines, setLines] = useState(null);

    useEffect(() => {
        let isCurrent = true;
        ROUTES[`../../../../../../constants/routes/${name}.json`]?.().then(route => {
            if (isCurrent) setLines(route);
        }, () => {});
        return () => {
            isCurrent = false;
        };
    }, [name]);

    // Takes the same space until then
    return lines ? <RouteMap lines={lines}/> : <div className={s.route_map}><div className={s.frame}/></div>;
}

export default RoutePostSection;
