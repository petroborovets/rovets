import s from "./ContactPage.module.css";

import useLanguage from "../../hooks/useLanguage.js";
import usePageTitle from "../../hooks/usePageTitle.js";
import photo500 from "../../assets/thumbs/contact/contact-500.jpg";
import photo1000 from "../../assets/thumbs/contact/contact-1000.jpg";
import photo2000 from "../../assets/thumbs/contact/contact-2000.jpg";

const EMAIL = "petroborovets@gmail.com";
const LINKEDIN_URL = "https://www.linkedin.com/in/petro-borovets-79a09583/";
const STRAVA_URL = "https://www.strava.com/athletes/118496690";
const OLX_URL = "https://www.olx.ua/uk/list/user/3JSxi/";

function ContactPage() {
    const language = useLanguage();
    const isEnglish = language === "en";

    const title = isEnglish ? "Contact" : "Контакти"
    usePageTitle(title);

    const intro = isEnglish
        ? "Have a question about a post, or just want to say hello? Drop me a line."
        : "Маєте запитання щодо допису чи просто хочете привітатися? Напишіть мені."
    const photoAlt = isEnglish ? "White mailbox on a red wooden post" : "Біла поштова скринька на червоному дерев'яному стовпі"
    const emailLabel = isEnglish ? "Email" : "Пошта"
    const name = isEnglish ? "Petro Borovets" : "Петро Боровець"
    const ridesLabel = isEnglish ? "My rides" : "Мої поїздки"
    const listingsLabel = isEnglish ? "What I'm selling" : "Мої оголошення"

    return (
        <main className={s.contact_page}>
            <img className={s.contact_page_photo}
                 src={photo1000}
                 srcSet={`${photo500} 500w, ${photo1000} 1000w, ${photo2000} 2000w`}
                 sizes="(max-width: 768px) calc(100vw - 40px), (max-width: 1150px) calc(100vw - 100px), 1050px"
                 width="2000" height="1000"
                 alt={photoAlt}/>
            <h1 className={s.contact_page_header}>{title}</h1>
            <p className={s.contact_page_intro}>{intro}</p>
            <ul className={s.contact_page_links}>
                <li>
                    <a className={s.contact_page_link} href={`mailto:${EMAIL}`}>
                        <span className={s.contact_page_link_label}>{emailLabel}</span>
                        <span className={s.contact_page_link_value}>{EMAIL}</span>
                    </a>
                </li>
                <li>
                    <a className={s.contact_page_link} href={LINKEDIN_URL} target="_blank" rel="noreferrer">
                        <span className={s.contact_page_link_label}>LinkedIn</span>
                        <span className={s.contact_page_link_value}>{name}</span>
                    </a>
                </li>
                <li>
                    <a className={s.contact_page_link} href={STRAVA_URL} target="_blank" rel="noreferrer">
                        <span className={s.contact_page_link_label}>Strava</span>
                        <span className={s.contact_page_link_value}>{ridesLabel}</span>
                    </a>
                </li>
                <li>
                    <a className={s.contact_page_link} href={OLX_URL} target="_blank" rel="noreferrer">
                        <span className={s.contact_page_link_label}>OLX</span>
                        <span className={s.contact_page_link_value}>{listingsLabel}</span>
                    </a>
                </li>
            </ul>
        </main>
    )
}

export default ContactPage;
