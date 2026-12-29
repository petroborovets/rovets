import s from './PostSection.module.css';
import PageLink from "../../pageLink/PageLink.jsx";
import PostSectionChild from "./child/PostSectionChild.jsx";
import {useState} from "react";

function PostSection({section, postId, postTitle}) {
    const [isLinkClicked, setLinkClicked] = useState(false);
    const [isHeadingHoovered, setHeadingHoovered] = useState(false);

    // Posts don't describe their photos one by one
    const photoAlt = section.heading ? `${postTitle}: ${section.heading}` : postTitle;

    const sectionIdParam = "?section-id=" + section.id;
    const postSectionURLPath = "/post/" + postId + sectionIdParam;

    function copyLinkToClipBoard() {
        const href = window.location.href;
        const urlToCopy = href.includes(postSectionURLPath)
            ? href
            : href.split('?')[0] + sectionIdParam;

        navigator.clipboard.writeText(urlToCopy);
    }

    function onLinkClick() {
        copyLinkToClipBoard();
        setLinkClicked(true)
        setTimeout(() => setLinkClicked(false), 2000);
    }

    function onHeadingMouseEnter() {
        setHeadingHoovered(true)
    }

    function onHeadingMouseLeave() {
        setHeadingHoovered(false)
    }

    return (
        <>
            <div className={s.post_section_heading} onMouseEnter={onHeadingMouseEnter}
                 onMouseLeave={onHeadingMouseLeave}>
                {section.heading && <h2 id={section.id} className={s.post_section_heading_text}>{section.heading}</h2>}
                {
                    section.heading !== "" ?
                        <PageLink to={postSectionURLPath}
                                  preventScrollReset
                                  className={`${s.post_section_link} ${isHeadingHoovered ? s.post_section_link_visible : ''}`}
                                  onClick={onLinkClick}>
                            {isLinkClicked ? '📋' : '🔗'}
                        </PageLink>
                        : ""
                }
            </div>

            {
                section.children?.map(sectionChild =>
                    <PostSectionChild key={sectionChild.id} sectionChild={sectionChild} photoAlt={photoAlt}/>
                )
            }
        </>
    )
}

export default PostSection;