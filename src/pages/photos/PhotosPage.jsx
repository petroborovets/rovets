import s from "./PhotosPage.module.css";
import PhotoAlbum from "./PhotoAlbum.jsx";
import HiddenTitle from "../../components/common/hiddenTitle/HiddenTitle.jsx";
import {isPhotograph} from "../../components/common/photo/photoSources.js";
import PhotoViewerProvider from "../../components/common/photo/viewer/PhotoViewerProvider.jsx";
import useLanguage from "../../hooks/useLanguage.js";
import useHiddenAlbums from "../../hooks/useHiddenAlbums.js";
import usePageTitle from "../../hooks/usePageTitle.js";
import useRisingBlocks from "../../hooks/useRisingBlocks.js";
import {getPostPhotos, getVisiblePosts} from "../../utils/posts.js";

// Photos of things for sale, see categories.json
const STORE_CATEGORY = 5;

/** Photographs from posts, grouped by post. */
function PhotosPage() {
    const language = useLanguage();
    const title = language === "en" ? "Photos" : "Фото";
    usePageTitle(title);
    const ref = useRisingBlocks();
    const {hiddenAlbums, toggleAlbum} = useHiddenAlbums();

    const groups = getVisiblePosts(language)
        .filter(post => post.category !== STORE_CATEGORY)
        .map(post => ({post, paths: getPostPhotos(post).filter(isPhotograph)}))
        .filter(({paths}) => paths.length > 0);

    return (
        <PhotoViewerProvider>
            <div ref={ref} className={s.photos_page}>
                <HiddenTitle>{title}</HiddenTitle>
                {groups.map(({post, paths}) => (
                    <PhotoAlbum key={post.id} post={post} paths={paths} isHidden={hiddenAlbums.includes(post.id)}
                                onToggle={() => toggleAlbum(post.id)}/>
                ))}
            </div>
        </PhotoViewerProvider>
    );
}

export default PhotosPage;
