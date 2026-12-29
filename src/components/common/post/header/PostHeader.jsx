import postStyles from "../../../../pages/post/PostPage.module.css";
import s from "./PostHeader.module.css";

import PageLink from "../../pageLink/PageLink.jsx";
import PostCover from "../../photo/PostCover.jsx";
import PhotoButton from "../../photo/viewer/PhotoButton.jsx";
import {POST_WIDTH} from "../../photo/photoSizes.js";

function PostHeader(props) {
    const post = props.post;

    return (
        <div className={s.post_header}>
            <PhotoButton path={post.image} className={s.post_page_header_image}>
                <PostCover postId={post.id} place="page" path={post.image} sizes={POST_WIDTH} hasPlaceholder alt={post.title}/>
            </PhotoButton>
            <h1 className={s.post_page_header_title}>{post.title}</h1>
            <ul className={s.post_page_header_author}>
                <li>{post.date}</li>
                <li>By <PageLink className={s.post_page_header_author_link} to={"/"}>{post.author}</PageLink></li>
            </ul>
            <p className={s.post_page_header_head_section_heading_text} dangerouslySetInnerHTML={{__html: post.headSection?.headingText}}/>
            <p className={postStyles.post_page_paragraph_text} dangerouslySetInnerHTML={{__html: post.headSection?.headingSubText}} />
        </div>
    )

}

export default PostHeader;