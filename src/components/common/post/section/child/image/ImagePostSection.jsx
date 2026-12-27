import s from "./ImagePostSection.module.css";
import Photo from "../../../../photo/Photo.jsx";
import {POST_WIDTH} from "../../../../photo/photoSizes.js";

function ImagePostSection({imageSrc, imageAlt}) {
    return <Photo className={s.post_section_img_child} path={imageSrc} sizes={POST_WIDTH} alt={imageAlt}/>
}

export default ImagePostSection;