import GoogleMap from "../../components/common/post/section/child/map/GoogleMap.jsx";
import s from "./AboutPage.module.css"
import useLanguage from "../../hooks/useLanguage.js";
import usePageTitle from "../../hooks/usePageTitle.js";

import aboutPageJson from "../../constants/about-page.json";

function AboutPage() {
    const language = useLanguage();
    const isEnglish = language === "en";
    usePageTitle(isEnglish ? "About" : "Про нас");

    const mapSrc = aboutPageJson.mapSrc;
    const subHeaderText = isEnglish ? aboutPageJson.subHeaderText : aboutPageJson.subHeaderTextUkr;
    return (
        <div className={s.about_page}>
            <h1 className={s.about_page_header}>{isEnglish ? "About Us" : "Про нас"}</h1>
            <p className={s.about_page_header_subtext} dangerouslySetInnerHTML={{__html: subHeaderText}}/>
            <GoogleMap mapSrc={mapSrc}/>
        </div>
    )
}

export default AboutPage;
