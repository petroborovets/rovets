import {useEffect, useEffectEvent, useState} from "react";
import {Link, useBlocker, useLoaderData, useNavigate, useParams} from "react-router";
import s from "./Editor.module.css";
import {AddingContext} from "./AddingContext.js";
import categoriesJson from "../constants/categories.json";
import usePageTitle from "../hooks/usePageTitle.js";
import {deletePost, savePost, saveRides, uploadPhotos} from "./api.js";
import {getPendingFile} from "./pendingPhotos.js";
import {PhotoField} from "./PhotoFields.jsx";
import {
    createPost, createSection, findMismatch, findProblems, fromInputDate, getPhotos, toInputDate, toModel,
} from "./postModel.js";
import {Controls, SectionEditor, TextPair} from "./SectionEditor.jsx";
import {slugify} from "./slugify.js";

const {categories} = categoriesJson;

/** Where new photos go: next to the other photos of the post, or to a folder named after it. */
function getDefaultFolder(post) {
    const folders = getPhotos(post).filter(path => !getPendingFile(path) && path.includes("/"))
        .map(path => path.slice(0, path.lastIndexOf("/")));
    if (folders.length) return folders.at(-1);
    const category = categories.find(({id}) => id === post.category)?.name ?? "";
    return [slugify(category), slugify(post.title.en) || "new-post"].filter(Boolean).join("/");
}

function PostEditor({initialPost, initialVersions}) {
    const navigate = useNavigate();
    const [post, setPost] = useState(initialPost);
    const [savedPost, setSavedPost] = useState(initialPost);
    const [versions, setVersions] = useState(initialVersions);
    const [folder, setFolder] = useState(null); // null: the default one
    const [isSaving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [addingCount, setAddingCount] = useState(0);
    const isAdding = addingCount > 0;
    const isChanged = post !== savedPost;
    const hasUnsaved = isChanged || isAdding;
    const {errors, warnings} = findProblems(post);
    const photoFolder = folder ?? getDefaultFolder(post);
    const hasNewPhotos = getPhotos(post).some(getPendingFile);
    const set = (changes) => setPost(current => ({...current, ...changes}));
    const useAsCover = (image) => set({image});

    usePageTitle(`Edit: ${post.title.en || "New post"}`);

    async function save() {
        if (isSaving || isAdding || errors.length || !isChanged) return;
        setSaving(true);
        setError("");
        try {
            const uploaded = await saveRides(await uploadPhotos(post, photoFolder));
            // If saving the post fails, they needn't be copied again
            setPost(uploaded);
            const saved = await savePost(uploaded, versions);
            setPost(saved.post);
            setSavedPost(saved.post);
            setVersions(saved.versions);
            if (post.id === null) navigate(`/editor/${saved.post.id}`, {replace: true, state: {isSaved: true}});
        } catch (saveError) {
            setError(saveError.message);
        } finally {
            setSaving(false);
        }
    }

    async function remove() {
        const question = `Delete "${savedPost.title.en}" in both languages?\n\n`
            + "The post, and photos and maps that no other post uses, move to the .deleted-posts folder of the project.";
        if (!window.confirm(question)) return;
        setSaving(true);
        setError("");
        try {
            await deletePost(post.id, versions);
            navigate("/editor", {replace: true, state: {isSaved: true}});
        } catch (deleteError) {
            setError(deleteError.message);
            setSaving(false);
        }
    }

    const onKeyDown = useEffectEvent((event) => {
        if (event.key !== "s" || !(event.metaKey || event.ctrlKey)) return;
        event.preventDefault();
        save();
    });

    useEffect(() => {
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    // Ask before losing changes: when the tab closes or reloads, and when another page of the editor opens
    useEffect(() => {
        if (!hasUnsaved) return;
        const onBeforeUnload = (event) => event.preventDefault();
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [hasUnsaved]);

    const blocker = useBlocker(({currentLocation, nextLocation}) => (
        // Opening a map full screen adds a history entry of the same page
        hasUnsaved && !nextLocation.state?.isSaved && nextLocation.pathname !== currentLocation.pathname
    ));
    useEffect(() => {
        if (blocker.state !== "blocked") return;
        if (window.confirm("Leave without saving your changes?")) blocker.proceed();
        else blocker.reset();
    }, [blocker]);

    return (
        <AddingContext value={setAddingCount}>
            <header className={s.bar}>
                <Link to="/editor">← All posts</Link>
                <span className={s.status} role="status">{isSaving ? "Saving…" : isAdding ? "Adding…" : isChanged ? "Not saved" : post.id === null ? "New post" : "Saved"}</span>
                {/* A page of its own: it reloads after every save */}
                {post.id !== null && <a href={`${import.meta.env.BASE_URL}post/${post.id}`} target="rovets-post">View post</a>}
                <button type="button" className={s.save} disabled={isSaving || isAdding || !isChanged || errors.length > 0} onClick={save}>Save</button>
            </header>
            {error && <p className={`${s.error} ${s.save_error}`} role="alert">{error}</p>}

            <main className={s.editor} inert={isSaving}>
                <section className={s.section}>
                    <TextPair label="Title" isRich={false} value={post.title} onChange={title => set({title})}/>
                    <div className={s.settings}>
                        <label>Date
                            <input type="date" className={s.input} value={toInputDate(post.date)}
                                   onChange={event => set({date: fromInputDate(event.target.value)})}/>
                        </label>
                        <label>Category
                            <select className={s.input} value={post.category} onChange={event => set({category: Number(event.target.value)})}>
                                {categories.map(({id, name}) => <option key={id} value={id}>{name}</option>)}
                            </select>
                        </label>
                        <label>Author
                            <input className={s.input} value={post.author} onChange={event => set({author: event.target.value})}/>
                        </label>
                        <label>Link preview shows
                            <select className={s.input} value={post.previewPosition} onChange={event => set({previewPosition: event.target.value})}>
                                <option value="">Center of the cover</option>
                                <option value="top">Top of the cover</option>
                                <option value="bottom">Bottom of the cover</option>
                            </select>
                        </label>
                    </div>
                    <label className={s.checkbox}>
                        <input type="checkbox" checked={post.hidden} onChange={event => set({hidden: event.target.checked})}/>
                        Hide from the lists (anyone with the link can still open it once it is published)
                    </label>

                    <h3>Cover</h3>
                    <PhotoField path={post.image} onChange={useAsCover} isCover/>
                    {hasNewPhotos && (
                        <label className={s.folder}>New photos go to photos/
                            <input className={s.input} value={photoFolder} onChange={event => setFolder(event.target.value)}/>
                        </label>
                    )}

                    <h3>Introduction</h3>
                    <TextPair label="Introduction" value={post.intro} onChange={intro => set({intro})}/>
                    <TextPair label="Text under the introduction" value={post.details} onChange={details => set({details})}/>
                </section>

                {post.sections.map((section, index) => (
                    <SectionEditor key={section.key} section={section} onUseAsCover={useAsCover}
                                   onChange={value => set({sections: post.sections.with(index, value)})}>
                        <Controls name="section" list={post.sections} index={index} onChange={sections => set({sections})}/>
                    </SectionEditor>
                ))}
                <button type="button" onClick={() => set({sections: [...post.sections, createSection()]})}>+ Section</button>

                {errors.length + warnings.length > 0 && (
                    <section className={s.problems}>
                        {errors.length > 0 && <>
                            <h2>To do before saving</h2>
                            <ul className={s.error}>{errors.map(text => <li key={text}>{text}</li>)}</ul>
                        </>}
                        {warnings.length > 0 && <>
                            <h2>Worth a look</h2>
                            <ul>{warnings.map(text => <li key={text}>{text}</li>)}</ul>
                        </>}
                    </section>
                )}
                {post.id !== null && <button type="button" className={s.delete} onClick={remove}>Delete post</button>}
            </main>
        </AddingContext>
    );
}

function PostEditorPage() {
    const {postId} = useParams();
    const posts = useLoaderData();

    if (postId === "new") {
        return <PostEditor key={postId} initialPost={createPost(categories[0].id)} initialVersions={null}/>;
    }

    const files = posts.find(({id}) => String(id) === postId);
    const mismatch = files ? findMismatch(files.en?.post, files.ukr?.post) : "There is no such post.";
    if (mismatch) return <main className={s.editor}><p>{mismatch}</p><Link to="/editor">← All posts</Link></main>;
    return <PostEditor key={postId} initialPost={toModel(files.en.post, files.ukr.post)}
                       initialVersions={{en: files.en.version, ukr: files.ukr.version}}/>;
}

export default PostEditorPage;
