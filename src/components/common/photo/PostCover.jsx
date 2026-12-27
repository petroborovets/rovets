import {ViewTransition} from "react";
import Photo from "./Photo.jsx";

/**
 * The cover photo of a post. When navigation swaps one cover of a post for another (its card for its page, or back),
 * the photo moves and resizes between the two. The animation is in App.css.
 */
function PostCover({postId, ...photoProps}) {
    return (
        <ViewTransition name={`post-cover-${postId}`} share="post-cover" default="none">
            <Photo {...photoProps}/>
        </ViewTransition>
    );
}

export default PostCover;
