import {useParams} from "react-router";
import s from "./PostPage.module.css";
import PostHeader from "../../components/common/post/header/PostHeader.jsx";
import PhotoViewerProvider from "../../components/common/photo/viewer/PhotoViewerProvider.jsx";
import PostSection from "../../components/common/post/section/PostSection.jsx";
import usePageTitle from "../../hooks/usePageTitle.js";
import useQueryParams from "../../hooks/useQueryParams.js";
import useScrollToElementById from "../../hooks/useScrollToElementById.js";
import useLanguage from "../../hooks/useLanguage.js";
import {getPost} from "../../utils/posts.js";

function PostPage() {
    const {postId} = useParams();
    const queryParams = useQueryParams();
    const sectionId = queryParams.get("section-id");

    const language = useLanguage();
    const post = getPost(language, postId);

    usePageTitle(post?.title ?? "Post not found");
    useScrollToElementById(post, sectionId)

    if (!post) return <div>Post not found.</div>;
    return (
        <PhotoViewerProvider>
            <div className={s.post_page}>
                <PostHeader post={post}/>
                {post?.sections?.map(section => (
                    <PostSection key={section.id} section={section} postId={postId} postTitle={post.title}/>
                ))}
            </div>
        </PhotoViewerProvider>
    );
}

export default PostPage;
