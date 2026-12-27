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
