import s from "./ImagePostSection.module.css";
import Photo from "../../../../photo/Photo.jsx";
import PhotoButton from "../../../../photo/viewer/PhotoButton.jsx";
import {POST_WIDTH} from "../../../../photo/photoSizes.js";

function ImagePostSection({imageSrc, imageAlt}) {
    return (
        <PhotoButton path={imageSrc} className={s.post_section_img_child}>
            <Photo path={imageSrc} sizes={POST_WIDTH} alt={imageAlt}/>
        </PhotoButton>
    )
}

export default ImagePostSection;