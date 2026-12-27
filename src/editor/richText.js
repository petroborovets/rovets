// Browsers fill editable elements with all kinds of HTML. Posts only use these tags, and links always open in a new tab.
const TAGS = {B: "b", STRONG: "b", I: "i", EM: "i", U: "u", CODE: "code"};

const escapeText = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const escapeAttribute = (text) => escapeText(text).replaceAll("\"", "&quot;");

export const createLink = (url, html) => `<a href="${escapeAttribute(url)}" target="_blank">${html}</a>`;
export const createCode = (text) => `<code>${escapeText(text)}</code>`;

function serializeChildren(element) {
    let html = "";
    for (const node of element.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) html += escapeText(node.data);
        if (node.nodeType !== Node.ELEMENT_NODE) continue;

        const content = serializeChildren(node);
        const tag = TAGS[node.tagName];
        if (node.tagName === "BR") html += "<br>";
        else if (node.tagName === "DIV" || node.tagName === "P") html += (html && !html.endsWith("<br>") ? "<br>" : "") + content;
        else if (node.tagName === "A" && node.hasAttribute("href")) html += content && createLink(node.getAttribute("href"), content);
        else if (tag) html += content && `<${tag}>${content}</${tag}>`;
        else html += content;
    }
    return html;
}

/** The clean HTML of an editable element. */
export function serialize(element) {
    // Browsers add a line break at the end to make the last empty line visible
    return serializeChildren(element).replace(/(<br>)+$/, "");
}

/** Completes addresses like "strava.com/activities/1". */
export function toLinkUrl(text) {
    const url = text.trim();
    return !url || /^([a-z][a-z\d+.-]*:|\/|#)/i.test(url) ? url : `https://${url}`;
}
