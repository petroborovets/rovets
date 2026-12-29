import {useRef} from "react";
import s from "./PhotoAlbum.module.css";
import PageLink from "../../components/common/pageLink/PageLink.jsx";
import Photo from "../../components/common/photo/Photo.jsx";
import {TILE_WIDTH} from "../../components/common/photo/photoSizes.js";
import {getPhotoSources} from "../../components/common/photo/photoSources.js";
import PhotoButton from "../../components/common/photo/viewer/PhotoButton.jsx";
import useLanguage from "../../hooks/useLanguage.js";

/** The photos of a post below its title, which stays when the photos are hidden. */
function PhotoAlbum({post, paths, isHidden, onToggle}) {
    const language = useLanguage();
    const headingRef = useRef(null);
    const gridRef = useRef(null);
    const photosId = `album-${post.id}`;

    function onClick() {
        const grid = gridRef.current;
        grid.style.marginTop = "";
        if (!isHidden) {
            // The photos that have scrolled past the heading go at once, unseen. The heading then stays under the finger
            // while the rest closes, instead of leaving the screen together with them.
            const scrolledPast = headingRef.current.getBoundingClientRect().bottom - grid.getBoundingClientRect().top;
            if (scrolledPast > 0) {
                grid.style.marginTop = `${-scrolledPast}px`;
                window.scrollBy({top: -scrolledPast, behavior: "instant"});
            }
        }
        onToggle();
    }

    return (
        <section className={s.album}>
            <div ref={headingRef} className={s.heading}>
                <h2 className={s.title}>
                    {/* Covers the whole row except the button, see the styles */}
                    <PageLink to={`/post/${post.id}`} className={s.link}>{post.title}</PageLink>
                </h2>
                <span className={s.date}>{post.date}</span>
                <button type="button" className={s.toggle} onClick={onClick}
                        aria-expanded={!isHidden} aria-controls={photosId}
                        aria-label={language === "en" ? `Photos: ${post.title}` : `Фото: ${post.title}`}>
                    <span className={s.count}>{paths.length}</span>
                    <svg className={s.chevron} viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M2 4l4 4 4-4"/>
                    </svg>
                </button>
            </div>
            {/* PhotoButton leaves inert photos out of the full-screen viewer */}
            <div id={photosId} className={`${s.photos} ${isHidden ? s.photos_hidden : ""}`} inert={isHidden}>
                <div className={s.clip}>
                    <div ref={gridRef} className={s.grid}>
                        {paths.map(path => (
                            <PhotoButton key={path} path={path} className={s.tile} rise={`photo-${path}`}
                                         style={{backgroundColor: getPhotoSources(path).color}}>
                                <Photo path={path} sizes={TILE_WIDTH} alt={post.title} fadesIn/>
                            </PhotoButton>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

export default PhotoAlbum;
