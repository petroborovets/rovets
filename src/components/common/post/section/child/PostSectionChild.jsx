import s from "./PostSectionChild.module.css";
import GalleryPostSection from "./gallery/GalleryPostSection.jsx";
import ImagePostSection from "./image/ImagePostSection.jsx";
import ListPostSection from "./list/ListPostSection.jsx";
import ParagraphPostSection from "./paragraph/ParagraphPostSection.jsx";
import YoutubeVideoPostSection from "./video/YoutubeVideoPostSection.jsx";
import RoutePostSection from "./route/RoutePostSection.jsx";

const Image = ({sectionChild, photoAlt}) => <ImagePostSection imageSrc={sectionChild.value} imageAlt={photoAlt}/>
const Paragraph = ({sectionChild}) => <ParagraphPostSection text={sectionChild.value} />
const List = ({sectionChild}) => <ListPostSection list={sectionChild.value} />
const YouTubeVideo = ({sectionChild}) => <YoutubeVideoPostSection videoSrc={sectionChild.value} />
const Gallery = ({sectionChild, photoAlt}) => <GalleryPostSection paths={sectionChild.value} alt={photoAlt} />
const Route = ({sectionChild}) => <RoutePostSection name={sectionChild.value} />

function PostSectionChild({sectionChild, photoAlt}) {
    const renderMap = {
        image: Image,
        paragraph: Paragraph,
        list: List,
        youtubeVideo: YouTubeVideo,
        images: Gallery,
        route: Route
    }

    const Component = renderMap[sectionChild.type] || null;

    return (
        <div className={s.post_section_child}>
            {Component && <Component sectionChild={sectionChild} photoAlt={photoAlt} />}
        </div>
    )
}

export default PostSectionChild;