import {useCallback, useSyncExternalStore} from "react";

function useMediaQuery(query) {
    const subscribe = useCallback((onChange) => {
        const mediaQuery = window.matchMedia(query);
        mediaQuery.addEventListener("change", onChange);
        return () => mediaQuery.removeEventListener("change", onChange);
    }, [query]);

    // There is no screen when the build renders the page, see prerender.jsx
    return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

export default useMediaQuery;
