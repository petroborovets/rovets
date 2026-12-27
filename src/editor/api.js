import {assignIds, getPhotos, LANGUAGES, replacePhotos, toFile} from "./postModel.js";
import {getPendingFile} from "./pendingPhotos.js";

async function request(path, options) {
    let response;
    try {
        response = await fetch(`${import.meta.env.BASE_URL}editor-api/${path}`, options);
    } catch {
        throw new Error("The dev server doesn't answer. Is \"npm run dev\" still running?");
    }
    const body = await response.json();
    if (!response.ok) throw new Error(body.error);
    return body;
}

/** Every post as {id, en, ukr}, where a language has {file, version, post}. Newest first. */
export async function loadPosts() {
    const posts = await request("posts");
    const getDate = ({en, ukr}) => Date.parse((en ?? ukr).post.date);
    return posts.sort((a, b) => getDate(b) - getDate(a));
}

/** Copies the photos that were added since the last save into `folder`, and returns the post with their real paths. */
export async function uploadPhotos(post, folder) {
    const paths = new Map();
    for (const path of getPhotos(post)) {
        const file = getPendingFile(path);
        if (!file) continue;
        const query = new URLSearchParams({folder, name: file.name});
        const saved = await request(`photos?${query}`, {method: "POST", body: file});
        paths.set(path, saved.path);
    }
    return replacePhotos(post, path => paths.get(path) ?? path);
}

/** Moves a post to the .deleted-posts folder. */
export function deletePost(id, versions) {
    return request("posts", {
        method: "DELETE",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({id, versions}),
    });
}

/** Writes both files of a post, whose photos must be uploaded. Returns the saved post and its new versions. */
export async function savePost(post, versions) {
    const ready = assignIds(post);
    const {id, versions: newVersions} = await request("posts", {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            id: post.id,
            slug: post.title.en,
            versions,
            files: Object.fromEntries(LANGUAGES.map(language => [language, toFile(ready, language)])),
        }),
    });
    return {post: {...ready, id}, versions: newVersions};
}
