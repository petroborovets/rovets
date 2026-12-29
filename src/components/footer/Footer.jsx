import {Link, useLocation} from "react-router";
import s from './Footer.module.css';

import useLanguage from "../../hooks/useLanguage.js";
import {LANGUAGES, localizePath, saveChosenLanguage} from "../../utils/languages.js";

function Footer({inert}) {
    const language = useLanguage();
    const {pathname, search} = useLocation();

    let isEnglish = language === 'en'
    const otherLanguage = isEnglish ? 'ukr' : 'en'
    const {code} = LANGUAGES[otherLanguage]

    let aboutTitle = isEnglish ? 'About ROVETS' : 'Про ROVETS'
    let aboutDescription = isEnglish
        ? 'ROVETS was developed using React by Borovets brothers.'
        : 'ROVETS написаний на React братами Боровець.'
    let visit = isEnglish ? 'Visit' : 'Відвідайте'
    let moreDetails = isEnglish ? 'for details.' : 'для деталей.'
    let location = isEnglish ? 'Made with ❤️ in 🇺🇦' : 'Зроблено з ❤️ в 🇺🇦'
    let copyright = 'Copyright © ' + new Date().getFullYear() + ' All rights reserved.'

    return (
        <footer className={s.footer} inert={inert}>
            <div className={s.footer_left}>
                <h3 className={s.footer_left_about_title}>{aboutTitle}</h3>
                <p className={s.footer_left_about_description}>{aboutDescription}
                    <br/> {visit} <a className={s.footer_about_description_ghub} target="_blank"
                                     href="https://github.com/petroborovets/rovets">GitHub</a> {moreDetails}</p>
            </div>
            <div className={s.footer_right}>
                {/* The same page in the other language. Phones have it in the menu. */}
                <Link to={{pathname: localizePath(pathname, otherLanguage), search}} className={s.footer_language}
                      lang={code} hrefLang={code} preventScrollReset onClick={() => saveChosenLanguage(otherLanguage)}>
                    {isEnglish ? 'Українська' : 'English'}
                </Link>
                <p className={s.footer_right_copyright}>
                    {location}
                    <br/> {copyright}
                </p>
            </div>
        </footer>
    );
}

export default Footer;
