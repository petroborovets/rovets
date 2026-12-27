/** Turns text into a part of a file name: lowercase Latin letters, digits and dashes. May return an empty string. */
export function slugify(text) {
    return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
