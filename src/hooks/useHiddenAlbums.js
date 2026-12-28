import {useState} from "react";

const STORAGE_KEY = "hiddenAlbums";

// Browsers can block storage, and reading or writing it then throws, see LanguageContext.jsx
function readHiddenAlbums() {
    try {
        const ids = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(ids) ? ids : [];
    } catch {
        return [];
    }
}

function saveHiddenAlbums(ids) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
        // See above
    }
}

/** The ids of posts whose photos the visitor has hidden on the Photos page, remembered between visits. */
function useHiddenAlbums() {
    const [hiddenAlbums, setHiddenAlbums] = useState(readHiddenAlbums);

    function toggleAlbum(id) {
        const ids = hiddenAlbums.includes(id) ? hiddenAlbums.filter(hiddenId => hiddenId !== id) : [...hiddenAlbums, id];
        setHiddenAlbums(ids);
        saveHiddenAlbums(ids);
    }

    return {hiddenAlbums, toggleAlbum};
}

export default useHiddenAlbums;
