import {useLayoutEffect, useRef} from "react";
import {Link, useLocation, useNavigate} from "react-router";
import s from "./PhoneMenu.module.css";
import {useLanguage} from "../../context/LanguageContext.jsx";

// Keep in sync with the styles
const phoneWidth = window.matchMedia("(max-width: 740px)");

/**
 * The full-screen menu of the phone header, and the button that opens it.
 *
 * It is open when the current history entry says so, so Back closes it. MainPageLayout makes the page behind it inert.
 */
function PhoneMenu({categoryLinks, pageLinks}) {
    const {language, changeLanguage} = useLanguage();
    const location = useLocation();
    const navigate = useNavigate();
    const buttonRef = useRef(null);
    const menuRef = useRef(null);
    const isClosingRef = useRef(false);
    const isOpen = Boolean(location.state?.isMenuOpen);

    function open() {
        const {pathname, search, key} = location;
        // MainPageLayout uses the key to keep the scroll position when the menu closes
        const state = {fullScreen: key, isMenuOpen: true};
        navigate({pathname, search}, {state, preventScrollReset: true, flushSync: true});
    }

    useLayoutEffect(() => {
        if (!isOpen) return;

        isClosingRef.current = false;
        const button = buttonRef.current;
        const menu = menuRef.current;
        const root = document.documentElement;
        root.classList.add(s.page_behind);

        function onKeyDown(event) {
            if (event.key === "Escape") button.click();
        }

        // A phone was turned sideways, and the wide header has no menu to close
        function onWidthChange() {
            if (!phoneWidth.matches) button.click();
        }

        onWidthChange();
        phoneWidth.addEventListener("change", onWidthChange);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            phoneWidth.removeEventListener("change", onWidthChange);
            document.removeEventListener("keydown", onKeyDown);
            root.classList.remove(s.page_behind);
            // The focused link has just disappeared
            if (menu.contains(document.activeElement)) button.focus({preventScroll: true});
        };
    }, [isOpen]);

    function close() {
        // A second tap before the first one has worked would leave the page
        if (isClosingRef.current) return;
        isClosingRef.current = true;
        navigate(-1);
    }

    // The new page takes the place of the menu in the history. flushSync skips the page animation: the menu covers it, and
    // Safari would have to draw both at once.
    function onLinkClick(event, to) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(to, {replace: true, flushSync: true});
    }

    const renderLinks = (links, firstIndex) => (
        <ul className={s.links}>
            {links.map(({to, label}, index) =>
                <li key={to} className={s.item} style={{"--index": firstIndex + index}}>
                    <Link to={to} className={s.link} onClick={event => onLinkClick(event, to)}>{label}</Link>
                </li>
            )}
        </ul>
    );

    const renderLanguage = (id, name, lang) => (
        <button type="button" className={s.language} lang={lang} aria-pressed={language === id}
                onClick={() => changeLanguage(id)}>{name}</button>
    );

    return (
        <div className={`${s.phone_menu} ${isOpen ? s.open : ""}`}>
            <button type="button" className={s.button} ref={buttonRef} aria-expanded={isOpen} aria-controls="phone-menu"
                    aria-label={language === "en" ? "Menu" : "Меню"} onClick={isOpen ? close : open}>
                <span className={s.button_line}/>
                <span className={s.button_line}/>
            </button>
            <div className={s.background}/>
            <nav id="phone-menu" className={s.menu} ref={menuRef} inert={!isOpen}>
                {renderLinks(categoryLinks, 0)}
                {renderLinks(pageLinks, categoryLinks.length)}
                <div className={`${s.languages} ${s.item}`} style={{"--index": categoryLinks.length + pageLinks.length}}>
                    {renderLanguage("en", "English", "en")}
                    {renderLanguage("ukr", "Українська", "uk")}
                </div>
            </nav>
        </div>
    );
}

export default PhoneMenu;
