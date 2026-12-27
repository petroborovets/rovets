import postStyles from "../../../../pages/post/PostPage.module.css";
import s from "./PostHeader.module.css";

import PostCover from "../../photo/PostCover.jsx";
import {POST_WIDTH} from "../../photo/photoSizes.js";
import {Link} from "react-router";

function PostHeader(props) {
    const post = props.post;

    return (
        <div className={s.post_header}>
            <PostCover postId={post.id} className={s.post_page_header_image} path={post.image} sizes={POST_WIDTH}
                       hasPlaceholder alt="postImage"/>
            <h1 className={s.post_page_header_title}>{post.title}</h1>
            <ul className={s.post_page_header_author}>
                <li>{post.date}</li>
                <li>By <Link className={s.post_page_header_author_link} to={"/"}>{post.author}</Link></li>
            </ul>
            <p className={s.post_page_header_head_section_heading_text} dangerouslySetInnerHTML={{__html: post.headSection?.headingText}}/>
            <p className={postStyles.post_page_paragraph_text} dangerouslySetInnerHTML={{__html: post.headSection?.headingSubText}} />
        </div>
    )

}

export default PostHeader;