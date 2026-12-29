import {Link} from "react-router";
import useLanguage from "../../../hooks/useLanguage.js";
import {localizePath} from "../../../utils/languages.js";

/** A link to another page of the site in the same language. `to` is the English path, e.g. "/post/8". */
function PageLink({to, ...props}) {
    const language = useLanguage();
    return <Link to={localizePath(to, language)} {...props}/>;
}

export default PageLink;
