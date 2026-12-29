import {assignIds, getPhotos, getPublicLines, LANGUAGES, replaceNewRides, replacePhotos, toFile} from "./postModel.js";
import {getPendingFile} from "./pendingPhotos.js";
import {slugify} from "./slugify.js";

async function send(path, options) {
    let response;
    try {
        response = await fetch(`${import.meta.env.BASE_URL}editor-api/${path}`, options);
    } catch {
        throw new Error("The dev server doesn't answer. Is \"npm run dev\" still running?");
    }
    if (!response.ok) throw new Error((await response.json()).error);
    return response;
}

const request = async (path, options) => (await send(path, options)).json();

const sendJson = (path, method, content) => request(path, {
    method,
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(content),
});

/** Every post as {id, en, ukr}, where a language has {file, version, post}. Newest first. */
export async function loadPosts() {
    const posts = await request("posts");
    const getDate = ({en, ukr}) => Date.parse((en ?? ukr).post.date);
    return posts.sort((a, b) => getDate(b) - getDate(a));
}

/** A HEIC photo as a JPEG file, which browsers can show. */
export async function convertHeic(file) {
    const response = await send(`heic?${new URLSearchParams({name: file.name})}`, {method: "POST", body: file});
    return new File([await response.blob()], file.name.replace(/\.[^.]*$/, "") + ".jpeg", {type: "image/jpeg"});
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

/** Points that no map may show, as [longitude, latitude]. */
export async function loadPrivatePlaces() {
    return (await sendJson("private-places", "POST", {})).places;
}

export async function loadRoute(name) {
    return (await request(`routes?${new URLSearchParams({name})}`)).lines;
}

/** Saves the public lines of new rides, and returns the post with the names of their files. */
export function saveRides(post) {
    return replaceNewRides(post, async ride => {
        const {name} = await sendJson("routes", "POST", {
            name: slugify(post.title.en) || "route",
            lines: getPublicLines(ride),
            // They stay on this computer, outside the project
            privatePlaces: ride.isPrivate ? [ride.points[0], ride.points.at(-1)] : [],
        });
        return name;
    });
}

/** Moves a post to the .deleted-posts folder. */
export function deletePost(id, versions) {
    return sendJson("posts", "DELETE", {id, versions});
}

/** Writes both files of a post, whose photos and rides must be saved. Returns the saved post and its new versions. */
export async function savePost(post, versions) {
    const ready = assignIds(post);
    const {id, versions: newVersions} = await sendJson("posts", "PUT", {
        id: post.id,
        slug: post.title.en,
        versions,
        files: Object.fromEntries(LANGUAGES.map(language => [language, toFile(ready, language)])),
    });
    return {post: {...ready, id}, versions: newVersions};
}
