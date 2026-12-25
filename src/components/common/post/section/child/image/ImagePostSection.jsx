import s from "./ImagePostSection.module.css";
import {ORIGIN_URL} from "../../../../../../constants/pathConstants.js";

function ImagePostSection({imageSrc, imageAlt}) {
    return <img className={s.post_section_img_child} src={ORIGIN_URL + imageSrc} alt={imageAlt}/>
}

export default ImagePostSection;