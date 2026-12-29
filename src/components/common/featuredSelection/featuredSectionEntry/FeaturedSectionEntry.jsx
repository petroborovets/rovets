import s from './FeaturedSectionEntry.module.css';

import PageLink from "../../pageLink/PageLink.jsx";
import PostCover from "../../photo/PostCover.jsx";
import {CARD_WIDTH} from "../../photo/photoSizes.js";
import {getPhotoSources} from "../../photo/photoSources.js";
import useLanguage from "../../../../hooks/useLanguage.js";
import {getCategoryName} from "../../../../utils/categories.js";

function FeaturedSectionEntry(props) {
    const {id, image, category, title, author, date} = props
    const language = useLanguage();
    const categoryName = getCategoryName(category, language) ?? 'Unknown Category';
    const defaultAuthor = 'Petro Borovets'

    return (
        <article className={s.section_entry} data-rise={`post-${id}`}>
            <div className={s.section_entry_cover} style={{backgroundColor: getPhotoSources(image).color}}>
                <PostCover postId={id} place="card" path={image} sizes={CARD_WIDTH} alt="" fadesIn/>
            </div>

            <PageLink to={"/category/" + category} className={s.section_entry_cat}>{categoryName}</PageLink>
            <h2 className={s.section_entry_title}>
                {/* Covers the whole card, see the styles */}
                <PageLink to={"/post/" + id} className={s.section_entry_link}>{title}</PageLink>
            </h2>
            <div className={s.section_entry_date_and_author}>
                {
                    author !== defaultAuthor
                        ? <span className={s.section_entry_author}>by {author}</span>
                        : ""
                }
                <span className={s.section_entry_date}>{date}</span>
            </div>
        </article>
    )
}

export default FeaturedSectionEntry;
