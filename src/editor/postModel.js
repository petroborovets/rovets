// The editor works on one post with both languages in it, and splits it into the two files on save.

import {cleanRoute, createSeeds, MIN_HIDDEN} from "./route.js";

export const LANGUAGES = ["en", "ukr"];
export const LANGUAGE_NAMES = {en: "English", ukr: "Ukrainian"};

export const BLOCK_TYPES = {
    paragraph: "Paragraph",
    list: "List",
    image: "Photo",
    images: "Gallery",
    youtubeVideo: "Video",
    route: "Ride map",
};

const KNOWN_FIELDS = ["id", "date", "category", "image", "previewPosition", "title", "author", "hidden", "headSection", "sections"];

let lastKey = 0;
/** React keys. The ids in the files can't do that: new sections and blocks get theirs on save. */
const createKey = () => `key-${++lastKey}`;

export const createText = () => ({en: "", ukr: ""});
export const createItem = () => ({key: createKey(), ...createText()});

export function createBlock(type) {
    const values = {paragraph: createText, list: () => [createItem()], images: () => []};
    return {key: createKey(), id: null, type, value: values[type]?.() ?? ""};
}

export function createSection() {
    return {key: createKey(), id: null, heading: createText(), blocks: [createBlock("paragraph")]};
}

export function createPost(categoryId) {
    return {
        id: null,
        date: formatDate(new Date()),
        category: categoryId,
        image: "",
        previewPosition: "",
        author: "Petro Borovets",
        hidden: false,
        title: createText(),
        intro: createText(),
        details: createText(),
        sections: [createSection()],
        otherFields: {en: {}, ukr: {}},
    };
}

/** Posts have dates like "Mar 26, 2025". */
export function formatDate(date) {
    return date.toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"});
}

/** The value of a date input for a post's date, and back. */
export function toInputDate(text) {
    const date = new Date(text);
    if (isNaN(date)) return "";
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, "0")).join("-");
}

export const fromInputDate = (value) => value ? formatDate(new Date(`${value}T00:00`)) : "";

/** Why the two files of a post can't be edited side by side, or null if they can. */
export function findMismatch(en, ukr) {
    if (!en || !ukr) return `The ${en ? "Ukrainian" : "English"} file is missing.`;

    const describe = ({date, category, image, author, hidden, sections}) => JSON.stringify([
        date, category, image, author, Boolean(hidden),
        sections.map(({children = []}) => children.map(({type, value}) => {
            if (type === "paragraph") return type;
            return [type, type === "list" ? value.length : value];
        })),
    ]);
    return describe(en) === describe(ukr) ? null
        : "The English and Ukrainian files have different settings, blocks or photos. Make them match in a code editor first.";
}

export function toModel(en, ukr) {
    const files = {en, ukr};
    const pick = (get) => ({en: get(en) ?? "", ukr: get(ukr) ?? ""});

    return {
        id: en.id,
        date: en.date,
        category: en.category,
        image: en.image,
        previewPosition: en.previewPosition ?? "",
        author: en.author,
        hidden: Boolean(en.hidden),
        title: pick(post => post.title),
        intro: pick(post => post.headSection?.headingText),
        details: pick(post => post.headSection?.headingSubText),
        sections: en.sections.map((section, i) => ({
            key: createKey(),
            id: section.id,
            heading: pick(post => post.sections[i].heading),
            blocks: (section.children ?? []).map(({id, type, value}, j) => {
                const getValue = post => post.sections[i].children[j].value;
                if (type === "paragraph") value = pick(getValue);
                if (type === "list") value = value.map((_, k) => ({key: createKey(), ...pick(post => getValue(post)[k])}));
                return {key: createKey(), id, type, value};
            }),
        })),
        // Kept as they are
        otherFields: Object.fromEntries(LANGUAGES.map(language => [
            language,
            Object.fromEntries(Object.entries(files[language]).filter(([name]) => !KNOWN_FIELDS.includes(name))),
        ])),
    };
}

// Section ids are part of links, so existing ones stay
function withIds(list) {
    const used = new Set();
    const kept = list.map(({id}) => {
        if (id === null || used.has(id)) return null;
        used.add(id);
        return id;
    });
    let last = Math.max(0, ...used);
    return list.map((item, i) => ({...item, id: kept[i] ?? ++last}));
}

/** Gives new sections and blocks their ids. */
export function assignIds(post) {
    return {...post, sections: withIds(post.sections).map(section => ({...section, blocks: withIds(section.blocks)}))};
}

/** The content of a post's file in one language. */
export function toFile(post, language) {
    const getValue = ({type, value}) => {
        if (type === "paragraph") return value[language];
        if (type === "list") return value.map(item => item[language]);
        return value;
    };

    return {
        id: post.id,
        date: post.date,
        category: post.category,
        image: post.image,
        ...(language === "en" && post.previewPosition && {previewPosition: post.previewPosition}),
        title: post.title[language],
        author: post.author,
        ...post.otherFields[language],
        ...(post.hidden && {hidden: true}),
        headSection: {headingText: post.intro[language], headingSubText: post.details[language]},
        sections: post.sections.map(section => ({
            id: section.id,
            heading: section.heading[language],
            children: section.blocks.map(block => ({id: block.id, type: block.type, value: getValue(block)})),
        })),
    };
}

/** All photo paths of a post, in order and without repeats. */
export function getPhotos(post) {
    const blocks = post.sections.flatMap(section => section.blocks);
    return [...new Set([
        post.image,
        ...blocks.filter(({type}) => type === "image" || type === "images").flatMap(({value}) => value),
    ].filter(Boolean))];
}

/** Changes every photo path of a post with `replace`. */
export function replacePhotos(post, replace) {
    return {
        ...post,
        image: post.image && replace(post.image),
        sections: post.sections.map(section => ({
            ...section,
            blocks: section.blocks.map(block => {
                if (block.type === "image") return {...block, value: block.value && replace(block.value)};
                if (block.type === "images") return {...block, value: block.value.map(replace)};
                return block;
            }),
        })),
    };
}

/** Changes every new ride of a post with `replace`, which may be asynchronous. */
export async function replaceNewRides(post, replace) {
    const sections = [];
    for (const section of post.sections) {
        const blocks = [];
        for (const block of section.blocks) {
            const isNew = block.type === "route" && isNewRide(block.value);
            blocks.push(isNew ? {...block, value: await replace(block.value)} : block);
        }
        sections.push({...section, blocks});
    }
    return {...post, sections};
}

/** Turns any link to a YouTube video into the address for embedding. Returns other text as it is. */
export function toVideoUrl(text) {
    const id = text.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/))([\w-]{11})/)?.[1];
    return id ? `https://www.youtube.com/embed/${id}` : text.trim();
}

/**
 * The value of a ride map until the first save, which turns it into the name of a route file. `start` and `finish` are the
 * hidden distances in meters, `places` are the private places of earlier rides.
 */
export function createRide(points, places) {
    return {points, places, seeds: createSeeds(), start: MIN_HIDDEN, finish: MIN_HIDDEN, isPrivate: true};
}

export const isNewRide = (value) => typeof value === "object";

const publicLines = new WeakMap();

/** The part of a new ride that gets published. */
export function getPublicLines(ride) {
    if (!publicLines.has(ride)) publicLines.set(ride, cleanRoute(ride));
    return publicLines.get(ride);
}

const VIDEO_URL = /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\/[\w-]+/;

/** What prevents a post from being saved, and what is only worth a look. */
export function findProblems(post) {
    const errors = [];
    const warnings = [];

    function checkText(text, name) {
        const missing = LANGUAGES.filter(language => !text[language].trim());
        if (missing.length === 1) warnings.push(`${name}: no ${LANGUAGE_NAMES[missing[0]]} text`);
        return missing.length === 2;
    }

    if (!post.title.en.trim()) errors.push("Add an English title");
    else checkText(post.title, "Title");
    if (!post.date) errors.push("Choose a date");
    if (!post.image) errors.push("Add a cover photo");
    if (checkText(post.intro, "Introduction")) warnings.push("Introduction: empty");
    checkText(post.details, "Text under the introduction");

    post.sections.forEach((section, i) => {
        const sectionName = `Section ${i + 1}`;
        checkText(section.heading, `${sectionName}, heading`);
        section.blocks.forEach(({type, value}, j) => {
            const name = `${sectionName}, block ${j + 1} (${BLOCK_TYPES[type]?.toLowerCase() ?? type})`;
            if (type === "paragraph" && checkText(value, name)) warnings.push(`${name}: empty`);
            if (type === "list") {
                if (!value.length) warnings.push(`${name}: empty`);
                value.forEach((item, k) => {
                    if (checkText(item, `${name}, item ${k + 1}`)) warnings.push(`${name}, item ${k + 1}: empty`);
                });
            }
            if ((type === "image" || type === "images") && !value.length) errors.push(`${name}: add a photo or delete the block`);
            if (type === "youtubeVideo" && !VIDEO_URL.test(value)) errors.push(`${name}: paste a YouTube link or delete the block`);
            if (type === "route") {
                if (!value) errors.push(`${name}: add a GPX file or delete the block`);
                else if (isNewRide(value) && !getPublicLines(value).length) errors.push(`${name}: hide less of the ride`);
            }
        });
    });
    return {errors, warnings};
}
