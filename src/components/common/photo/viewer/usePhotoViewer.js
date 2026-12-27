import {createContext, useContext} from "react";

export const PhotoViewerContext = createContext(null);

/** Returns a function that opens photos full screen, see createPhotoViewer.js for what it takes. */
export const usePhotoViewer = () => useContext(PhotoViewerContext);
