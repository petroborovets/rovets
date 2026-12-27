const SITE_NAME = "ROVETS";

/** The title of a page's browser tab and link preview. Without `name`, it is the title of the home page. */
export function formatPageTitle(name) {
    return name ? `${name} – ${SITE_NAME}` : SITE_NAME;
}
