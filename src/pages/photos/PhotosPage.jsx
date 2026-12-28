import {Link} from "react-router";
import s from "./PhotosPage.module.css";
import Photo from "../../components/common/photo/Photo.jsx";
import {TILE_WIDTH} from "../../components/common/photo/photoSizes.js";
import {getPhotoSources, isPhotograph} from "../../components/common/photo/photoSources.js";
import PhotoButton from "../../components/common/photo/viewer/PhotoButton.jsx";
import PhotoViewerProvider from "../../components/common/photo/viewer/PhotoViewerProvider.jsx";
import {useLanguage} from "../../context/LanguageContext.jsx";
import usePageTitle from "../../hooks/usePageTitle.js";
import useRisingBlocks from "../../hooks/useRisingBlocks.js";
import {getPostPhotos, getVisiblePosts} from "../../utils/posts.js";

// Photos of things for sale, see categories.json
const STORE_CATEGORY = 5;

/** Photographs from posts, grouped by post. */
function PhotosPage() {
    const {language} = useLanguage();
    const title = language === "en" ? "Photos" : "Фото";
    usePageTitle(title);
    const ref = useRisingBlocks();

    const groups = getVisiblePosts(language)
        .filter(post => post.category !== STORE_CATEGORY)
        .map(post => ({post, paths: getPostPhotos(post).filter(isPhotograph)}))
        .filter(({paths}) => paths.length > 0);

    return (
        <PhotoViewerProvider>
            <div ref={ref} className={s.photos_page}>
                <h1 className={s.hidden_title}>{title}</h1>
                {groups.map(({post, paths}) => (
                    <section key={post.id} className={s.group}>
                        <div className={s.group_heading}>
                            <h2 className={s.group_title}>
                                {/* Covers the whole row, see the styles */}
                                <Link to={`/post/${post.id}`} className={s.group_link}>{post.title}</Link>
                            </h2>
                            <span className={s.group_date}>{post.date}</span>
                        </div>
                        <div className={s.grid}>
                            {paths.map(path => (
                                <PhotoButton key={path} path={path} className={s.tile} rise={`photo-${path}`}
                                             style={{backgroundColor: getPhotoSources(path).color}}>
                                    <Photo path={path} sizes={TILE_WIDTH} alt={post.title} fadesIn/>
                                </PhotoButton>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </PhotoViewerProvider>
    );
}

export default PhotosPage;
