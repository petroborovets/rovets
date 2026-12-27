import {useEffect, useEffectEvent, useMemo, useRef, useState} from "react";
import {useLocation, useNavigate} from "react-router";
import s from "./RouteMap.module.css";
import {useLanguage} from "../../../../../../context/LanguageContext.jsx";
import {getRouteShape} from "./routeShape.js";

// Required by the map's license
const Attribution = () => (
    <p className={s.attribution}>
        <a href="https://openfreemap.org" target="_blank">OpenFreeMap</a>{" "}
        <a href="https://www.openmaptiles.org/" target="_blank">© OpenMapTiles</a>{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a>
    </p>
);

/**
 * A map of a route, given as lines of [longitude, latitude]. A click opens it full screen, where it can be moved. Like
 * the photo viewer, that has its own history entry, so Back closes it.
 *
 * The map loads when it is almost on screen. Until then, or if it can't load, only the line is there.
 */
function RouteMap({lines}) {
    const {language} = useLanguage();
    const isEnglish = language === "en";
    const location = useLocation();
    const navigate = useNavigate();
    const frameRef = useRef(null);
    const dialogRef = useRef(null);
    const mapRef = useRef(null);
    const [isReady, setReady] = useState(false);
    const {viewBox, path} = useMemo(() => getRouteShape(lines), [lines]);

    const createMap = useEffectEvent(async (isCancelled) => {
        const {createRouteMap} = await import("./createRouteMap.js");
        if (isCancelled()) return;
        const map = await createRouteMap({
            frame: frameRef.current, dialog: dialogRef.current, lines, language, onReady: () => setReady(true),
        });
        if (isCancelled()) map.destroy();
        else mapRef.current = map;
    });

    useEffect(() => {
        let isUnmounted = false;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            createMap(() => isUnmounted).catch(() => {}); // the line stays
        }, {rootMargin: "600px"});
        observer.observe(frameRef.current);

        return () => {
            isUnmounted = true;
            observer.disconnect();
            mapRef.current?.destroy();
            mapRef.current = null;
        };
    }, []);

    useEffect(() => {
        mapRef.current?.update({lines, language});
    }, [lines, language, isReady]);

    useEffect(() => {
        if (!location.state?.fullScreen) mapRef.current?.close();
    }, [location]);

    function open() {
        mapRef.current.open();
        const {pathname, search, key, state} = location;
        // MainPageLayout uses the key to keep the scroll position when the map closes
        if (!state?.fullScreen) navigate({pathname, search}, {state: {fullScreen: key}, preventScrollReset: true});
    }

    function close() {
        if (location.state?.fullScreen) navigate(-1);
        else mapRef.current?.close();
    }

    return (
        <div className={s.route_map}>
            <div className={s.frame} ref={frameRef}>
                <svg className={s.line} viewBox={viewBox} aria-hidden="true"><path d={path}/></svg>
            </div>
            {isReady && <>
                <button type="button" className={s.open} onClick={open}
                        aria-label={isEnglish ? "Open the route map full screen" : "Відкрити мапу маршруту на весь екран"}/>
                <Attribution/>
            </>}
            <dialog className={s.dialog} ref={dialogRef} aria-label={isEnglish ? "Route map" : "Мапа маршруту"}
                    onCancel={event => {
                        event.preventDefault();
                        close();
                    }}>
                <div className={s.full_screen}/>
                <button type="button" className={s.close} onClick={close} aria-label={isEnglish ? "Close" : "Закрити"}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
                </button>
                <Attribution/>
            </dialog>
        </div>
    );
}

export default RouteMap;
