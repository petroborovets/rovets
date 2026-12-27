import {useCallback, useEffect, useRef} from "react";
import {useLocation, useNavigate} from "react-router";
import {useLanguage} from "../../../../context/LanguageContext.jsx";
import {PhotoViewerContext} from "./usePhotoViewer.js";

// Loaded separately, so that pages without photos to open don't download it
const loadViewer = () => import("./createPhotoViewer.js");

// The viewer ignores close() until it has finished opening
function whenOpen(viewer, callback) {
    if (viewer.opener.isOpen) callback();
    else viewer.on("openingAnimationEnd", callback);
}

/**
 * Lets the photos inside open full screen. The viewer gets its own history entry, so Back (or swiping back on a phone)
 * closes it instead of leaving the page.
 */
function PhotoViewerProvider({children}) {
    const {language} = useLanguage();
    const location = useLocation();
    const navigate = useNavigate();
    const viewerRef = useRef(null);
    const locationRef = useRef(location);
    const isMountedRef = useRef(false);

    useEffect(() => {
        locationRef.current = location;
        const viewer = viewerRef.current;
        if (viewer && !location.state?.photoViewer) whenOpen(viewer, () => viewer.close());
    }, [location]);

    useEffect(() => {
        isMountedRef.current = true;
        loadViewer().catch(() => {}); // ahead of the first tap, which tries again if this fails
        return () => {
            isMountedRef.current = false;
            const viewer = viewerRef.current;
            viewerRef.current = null;
            if (viewer) whenOpen(viewer, () => viewer.destroy());
        };
    }, []);

    const openPhotoViewer = useCallback(async (photos, index) => {
        const {createPhotoViewer} = await loadViewer();
        if (viewerRef.current || !isMountedRef.current) return;

        const viewer = createPhotoViewer({photos, index, language});
        viewerRef.current = viewer;
        viewer.on("close", () => {
            if (viewerRef.current !== viewer) return;
            viewerRef.current = null;
            if (locationRef.current.state?.photoViewer) navigate(-1);
        });
        viewer.init();

        const {pathname, search, key, state} = locationRef.current;
        if (!state?.photoViewer) {
            // MainPageLayout uses the key to keep the scroll position when the viewer closes
            navigate({pathname, search}, {state: {photoViewer: key}, preventScrollReset: true});
        }
    }, [language, navigate]);

    return <PhotoViewerContext value={openPhotoViewer}>{children}</PhotoViewerContext>;
}

export default PhotoViewerProvider;
