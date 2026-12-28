import s from './Footer.module.css';

import {useLanguage} from "../../context/LanguageContext.jsx";

function Footer({inert}) {
    const {language, changeLanguage} = useLanguage();

    let isEnglish = language === 'en'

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
                {/* The language to switch to. Phones have it in the menu. */}
                <button type="button" className={s.footer_language} lang={isEnglish ? 'uk' : 'en'}
                        onClick={() => changeLanguage(isEnglish ? 'ukr' : 'en')}>
                    {isEnglish ? 'Українська' : 'English'}
                </button>
                <p className={s.footer_right_copyright}>
                    {location}
                    <br/> {copyright}
                </p>
            </div>
        </footer>
    );
}

export default Footer;
