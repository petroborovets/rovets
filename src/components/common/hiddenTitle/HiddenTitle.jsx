import s from "./HiddenTitle.module.css";

/** The main heading of a page that doesn't show one, for screen readers and search engines. */
function HiddenTitle({children}) {
    return <h1 className={s.hidden_title}>{children}</h1>;
}

export default HiddenTitle;
