export const SITE_NAME = "ROVETS";

const TAGLINES = {
    en: "cycling, travel and development",
    ukr: "велоспорт, подорожі та розробка",
};

/** The title of a page's browser tab and link preview. Without `name`, it is the title of the home page. */
export function formatPageTitle(name, language = "en") {
    return name ? `${name} – ${SITE_NAME}` : `${SITE_NAME} – ${TAGLINES[language]}`;
}
