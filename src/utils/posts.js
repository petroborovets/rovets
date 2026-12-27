const FILES = {
    en: import.meta.glob('../constants/posts/en/*.json', {eager: true, import: 'default'}),
    ukr: import.meta.glob('../constants/posts/ukr/*.json', {eager: true, import: 'default'}),
};

export function getPosts(language) {
    return Object.values(FILES[language]);
}

/** `id` may be a string, as it comes from the URL. */
export function getPost(language, id) {
    return getPosts(language).find(post => String(post.id) === String(id));
}

/** Posts that aren't hidden, newest first. */
export function getVisiblePosts(language) {
    return getPosts(language)
        .filter(post => !post.hidden)
        .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

/** Paths of the cover and all other photos of a post, in the order of the post and without repeats. */
export function getPostPhotos(post) {
    const children = (post.sections ?? []).flatMap(section => section.children ?? []);
    const paths = children
        .filter(({type}) => type === "image" || type === "images")
        .flatMap(({value}) => value);
    return [...new Set([post.image, ...paths])].filter(Boolean);
}
