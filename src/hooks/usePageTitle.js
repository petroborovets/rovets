import {useLayoutEffect} from "react";
import useLanguage from "./useLanguage.js";
import {formatPageTitle} from "../utils/pageTitle.js";

/**
 * Sets the title of the browser tab. Leave `name` out on the home page.
 *
 * A layout effect, because React runs other effects only after the page animation.
 */
function usePageTitle(name) {
    const language = useLanguage();

    useLayoutEffect(() => {
        document.title = formatPageTitle(name, language);
    }, [name, language]);
}

export default usePageTitle;
