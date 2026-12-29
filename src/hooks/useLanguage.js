import {useLocation} from "react-router";
import {getLanguage} from "../utils/languages.js";

/** The language of the page, "en" or "ukr". It comes from the address. */
function useLanguage() {
    const {pathname} = useLocation();
    return getLanguage(pathname);
}

export default useLanguage;
