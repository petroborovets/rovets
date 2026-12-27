import {useLayoutEffect} from "react";
import {formatPageTitle} from "../utils/pageTitle.js";

/**
 * Sets the title of the browser tab. Leave `name` out on the home page.
 *
 * A layout effect, because React runs other effects only after the page animation.
 */
function usePageTitle(name) {
    useLayoutEffect(() => {
        document.title = formatPageTitle(name);
    }, [name]);
}

export default usePageTitle;
