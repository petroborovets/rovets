import s from './FeaturedSection.module.css';
import FeaturedSectionEntry from "./featuredSectionEntry/FeaturedSectionEntry.jsx";
import {useLanguage} from "../../../context/LanguageContext.jsx";
import {getPosts} from "../../../utils/posts.js";

function FeaturedSection({categoryId}) {
    const {language} = useLanguage();

    // Filter and sort posts
    const filteredPosts = getPosts(language)
        .filter(post => (categoryId ? post.category === categoryId : true))
        .filter(post => post.hidden !== true)
        .sort((a, b) => (Date.parse(a.date) > Date.parse(b.date) ? -1 : 1));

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