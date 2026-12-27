import {Link, useLoaderData} from "react-router";
import s from "./Editor.module.css";
import categoriesJson from "../constants/categories.json";
import usePageTitle from "../hooks/usePageTitle.js";
import {getPhotoUrl} from "./pendingPhotos.js";

function PostListPage() {
    const posts = useLoaderData();
    usePageTitle("Editor");

    return (
        <>
            <header className={s.bar}>
                {/* Not a router link: this page doesn't follow changes in the files, so the site needs a fresh start */}
                <a href={import.meta.env.BASE_URL}>← ROVETS</a>
                <span className={s.status}/>
                <Link to="/editor/new" className={s.save}>New post</Link>
            </header>
            <main className={s.editor}>
                <ul className={s.posts}>
                    {posts.map(({id, en, ukr}) => {
                        const {title, image, date, category, hidden} = (en ?? ukr).post;
                        return (
                            <li key={id}>
                                <Link to={`/editor/${id}`}>
                                    <img src={getPhotoUrl(image)} alt="" loading="lazy"/>
                                    <span>
                                        <b>{title}</b>
                                        <span>{ukr?.post.title}</span>
                                        <small>
                                            {[date, categoriesJson.categories.find(({id}) => id === category)?.name, hidden && "Hidden"]
                                                .filter(Boolean).join(" · ")}
                                        </small>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </main>
        </>
    );
}

export default PostListPage;
