// The build uses this file too, in Node

const STORAGE_KEY = "language";

/** `code` is the name of a language in HTML, and `prefix` the beginning of its addresses. */
export const LANGUAGES = {
    en: {code: "en", locale: "en_US", prefix: ""},
    ukr: {code: "uk", locale: "uk_UA", prefix: "/uk"},
};

const UKRAINIAN_PATH = /^\/uk(?=\/|$)/;

/** The language of a page, given its path without the base of the site: "/uk/post/8" is in Ukrainian. */
export const getLanguage = path => UKRAINIAN_PATH.test(path) ? "ukr" : "en";

/** The path of the same page in a language: "/post/8" and "ukr" give "/uk/post/8". */
export function localizePath(path, language) {
    const pagePath = path.replace(UKRAINIAN_PATH, "") || "/";
    const {prefix} = LANGUAGES[language];
    return pagePath === "/" ? prefix || "/" : prefix + pagePath;
}

// Browsers can block storage, and reading or writing it then throws. The site still works, it just doesn't remember.

/** The language that the visitor has picked, if any. A page is always in the language of its address, see App.jsx. */
export function readChosenLanguage() {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

export function saveChosenLanguage(language) {
    try {
        localStorage.setItem(STORAGE_KEY, language);
    } catch {
        // See above
    }
}
