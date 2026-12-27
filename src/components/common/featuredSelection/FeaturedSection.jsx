import s from './FeaturedSection.module.css';
import FeaturedSectionEntry from "./featuredSectionEntry/FeaturedSectionEntry.jsx";
import {useLanguage} from "../../../context/LanguageContext.jsx";
import {getVisiblePosts} from "../../../utils/posts.js";

function FeaturedSection({categoryId}) {
    const {language} = useLanguage();

    const filteredPosts = getVisiblePosts(language)
        .filter(post => (categoryId ? post.category === categoryId : true));

    return (
        <div className={s.section}>
            {filteredPosts.map(post => (
                <FeaturedSectionEntry
                    key={post.id}
                    id={post.id}
                    image={post.image}
                    category={post.category}
                    title={post.title}
                    author={post.author}
                    date={post.date}
                />
            ))}
        </div>
    );
}

export default FeaturedSection;