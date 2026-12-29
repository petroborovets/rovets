import s from './Header.module.css'
import {useEffect, useRef, useState} from "react";

import PageLink from "../common/pageLink/PageLink.jsx";
import LogoMark from "./LogoMark.jsx";
import PhoneMenu from "./PhoneMenu.jsx";
import useLanguage from "../../hooks/useLanguage.js";
import {categories, getCategoryName} from "../../utils/categories.js";
import {getVisiblePosts} from "../../utils/posts.js";

function Header() {

    const language = useLanguage();
    // Categories without visible posts are left out
    const usedCategories = new Set(getVisiblePosts(language).map(post => post.category));
    const categoryLinks = categories
        .filter(({id}) => usedCategories.has(id))
        .map(({id}) => ({to: "/category/" + id, label: getCategoryName(id, language)}));

    // "hover" when the mouse opened the categories, "press" when a tap or the keyboard did, null when they are closed.
    // Not CSS :hover, because picking a category has to close them while the mouse is still there.
    const [categoriesOpenedBy, setCategoriesOpenedBy] = useState(null);
    const isCategoriesOpen = categoriesOpenedBy !== null;
    const categoriesRef = useRef(null);
    const categoriesButtonRef = useRef(null);

    useEffect(() => {
        if (!isCategoriesOpen) return;

        function onPointerDown(event) {
            if (!categoriesRef.current?.contains(event.target)) setCategoriesOpenedBy(null);
        }

        function onKeyDown(event) {
            if (event.key !== "Escape") return;
            // The focused link is about to disappear
            if (categoriesRef.current?.contains(document.activeElement)) categoriesButtonRef.current?.focus();
            setCategoriesOpenedBy(null);
        }

        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [isCategoriesOpen]);

    // Tab moved the focus past the categories
    function onCategoriesBlur(event) {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setCategoriesOpenedBy(null);
    }

    function onCategoriesHover(event) {
        // A finger "enters" too, right before its click
        if (event.pointerType === "touch") return;
        setCategoriesOpenedBy(event.type === "pointerenter" ? "hover" : null);
    }

    // Clicking the label with the mouse leaves them open, as hovering has just opened them
    function onCategoriesPress() {
        setCategoriesOpenedBy(openedBy => openedBy === null ? "press" : openedBy === "hover" ? "hover" : null);
    }

    let categoriesLabel = language === "en" ? "Categories" : "Категорії"
    let photosLabel = language === "en" ? "Photos" : "Фото"
    let aboutLabel = language === "en" ? "About" : "Про нас"
    let contactLabel = language === "en" ? "Contact" : "Контакти"

    return (
        <header className={s.header}>
            {/* The drawing is the first letter */}
            <PageLink to="/" className={s.header_logo} aria-label="ROVETS"><LogoMark className={s.header_logo_mark}/>OVETS</PageLink>
            <nav className={s.header_nav}>
                <ul>
                    <li className={s.header_nav_li}>
                        <div className={s.header_nav_li_dropdown} ref={categoriesRef} onBlur={onCategoriesBlur}
                             onPointerEnter={onCategoriesHover} onPointerLeave={onCategoriesHover}>
                            <button type="button" className={s.header_nav_li_link_category} ref={categoriesButtonRef}
                                    aria-expanded={isCategoriesOpen}
                                    onClick={onCategoriesPress}>{categoriesLabel}</button>
                            <div className={`${s.header_nav_li_dropdown_content} ${isCategoriesOpen ? s.header_nav_li_dropdown_content_open : ''}`}>
                                {categoryLinks.map(({to, label}) =>
                                    <PageLink key={to} className={s.header_nav_li_dropdown_content_link}
                                              to={to} title=""
                                              onClick={() => setCategoriesOpenedBy(null)}>{label}</PageLink>
                                )}
                            </div>
                        </div>


                    </li>

                    <li className={s.header_nav_li}>
                        <PageLink className={s.header_nav_li_link} to="/photos" title="">{photosLabel}</PageLink>
                    </li>

                    <li className={s.header_nav_li}>
                        <PageLink className={s.header_nav_li_link} to="/about" title="">{aboutLabel}</PageLink>
                    </li>

                    {/*<li className={s.header_nav_li}>*/}
                    {/*    <PageLink to="/pebo/contact" title="">Contact</PageLink>*/}
                    {/*</li>*/}
                </ul>
            </nav>

            {/*
            Commenting out search until it is implemented
            <a className={s.header_search}></a>
            */}

            <PageLink className={s.header_contact} to="/contact" title="">{contactLabel}</PageLink>

            <PhoneMenu categoryLinks={categoryLinks} pageLinks={[
                {to: "/photos", label: photosLabel},
                {to: "/about", label: aboutLabel},
                {to: "/contact", label: contactLabel},
            ]}/>

        </header>
    );
}

export default Header;
