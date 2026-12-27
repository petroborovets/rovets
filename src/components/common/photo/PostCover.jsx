import {ViewTransition} from "react";
import Photo from "./Photo.jsx";

/**
 * The cover photo of a post. When navigation swaps one cover of a post for another (its card for its page, or back),
 * the photo moves and resizes between the two. The animation is in App.css.
 *
 * @param place "card" or "page", because only the top corners of a card's cover are round
 */
function PostCover({postId, place, ...photoProps}) {
    return (
        <ViewTransition name={`post-cover-${postId}`} share={`post-cover to-${place}`} default="none">
            <Photo {...photoProps}/>
        </ViewTransition>
    );
}

export default PostCover;
