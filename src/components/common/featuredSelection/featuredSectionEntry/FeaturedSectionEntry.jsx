import s from './FeaturedSectionEntry.module.css';

import categoriesJson from './../../../../constants/categories.json'
import PostCover from "../../photo/PostCover.jsx";
import {CARD_WIDTH} from "../../photo/photoSizes.js";
import {Link} from "react-router";

function FeaturedSectionEntry(props) {
    const {id, image, category, title, author, date} = props
    const categoryName = categoriesJson?.categories?.filter(c => c.id === category)[0]?.name || 'Unknown Category';
    const defaultAuthor = 'Petro Borovets'

    return (
        <article className={s.section_entry}>
            <PostCover postId={id} place="card" path={image} sizes={CARD_WIDTH} alt=""/>

            <Link to={"/category/" + category} className={s.section_entry_cat}>{categoryName}</Link>
            <h2 className={s.section_entry_title}>
                {/* Covers the whole card, see the styles */}
                <Link to={"/post/" + id} className={s.section_entry_link}>{title}</Link>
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
