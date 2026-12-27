import s from './Header.module.css'
import {useEffect, useRef, useState} from "react";
import {Link} from "react-router";

import caterotiesJson from "../../constants/categories.json";
import {useLanguage} from "../../context/LanguageContext.jsx";

function Header() {

    const { language } = useLanguage();
    const {categories} = caterotiesJson;

    // Hover opens the categories on desktop; this state opens them by tap or keyboard
    const [isCategoriesOpen, setCategoriesOpen] = useState(false);
    const categoriesRef = useRef(null);

    useEffect(() => {
        if (!isCategoriesOpen) return;

        function onPointerDown(event) {
            if (!categoriesRef.current?.contains(event.target)) setCategoriesOpen(false);
        }

        function onKeyDown(event) {
            if (event.key === "Escape") setCategoriesOpen(false);
        }

        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [isCategoriesOpen]);

    let homeLabel = language === "en" ? "Home" : "Дім"
    let categoriesLabel = language === "en" ? "Categories" : "Категорії"
    let photosLabel = language === "en" ? "Photos" : "Фото"
    let aboutLabel = language === "en" ? "About" : "Про нас"
    let contactLabel = language === "en" ? "Contact" : "Контакти"

    return (
        <header className={s.header}>
            <Link to="/" className={s.header_logo}>ROVETS</Link>
            <nav className={s.header_nav}>
                <ul>
                    <li className={s.header_nav_li}>
                        <Link className={s.header_nav_li_link} to="/" title="">{homeLabel}</Link>
                    </li>

                    <li className={s.header_nav_li}>
                        <div className={s.header_nav_li_dropdown} ref={categoriesRef}>
                            <button type="button" className={s.header_nav_li_link_category}
                                    aria-expanded={isCategoriesOpen}
                                    onClick={() => setCategoriesOpen(open => !open)}>{categoriesLabel}</button>
                            <div className={`${s.header_nav_li_dropdown_content} ${isCategoriesOpen ? s.header_nav_li_dropdown_content_open : ''}`}>
                                {categories.map(cat =>
                                    <Link key={cat.id} className={s.header_nav_li_dropdown_content_link}
                                          to={"/category/" + cat.id} title=""
                                          onClick={() => setCategoriesOpen(false)}>{cat.name}</Link>
                                )}
                            </div>
                        </div>


                    </li>

                    <li className={s.header_nav_li}>
                        <Link className={s.header_nav_li_link} to="/photos" title="">{photosLabel}</Link>
                    </li>

                    <li className={s.header_nav_li}>
                        <Link className={s.header_nav_li_link} to="/about" title="">{aboutLabel}</Link>
                    </li>

                    {/*<li className={s.header_nav_li}>*/}
                    {/*    <Link to="/pebo/contact" title="">Contact</Link>*/}
                    {/*</li>*/}
                </ul>
            </nav>

            {/*
            Commenting out search until it is implemented
            <a className={s.header_search}></a>
            */}

            <Link className={s.header_contact} to="/contact" title="">{contactLabel}</Link>

        </header>
    );
}

export default Header;
