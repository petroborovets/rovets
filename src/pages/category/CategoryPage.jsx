import {useParams} from "react-router";
import FeaturedSection from "../../components/common/featuredSelection/FeaturedSection.jsx";
import s from "./CategoryPage.module.css";
import usePageTitle from "../../hooks/usePageTitle.js";

import {useLanguage} from "../../context/LanguageContext.jsx";
import {getCategoryName} from "../../utils/categories.js";

function CategoryPage() {
    const {categoryId} = useParams()
    const {language} = useLanguage();
    const name = getCategoryName(categoryId, language);
    usePageTitle(name);

    return <>
        <h1 className={s.category_page_header}>{language === "en" ? "Category" : "Категорія"}: {name}</h1>
        <FeaturedSection categoryId={parseInt(categoryId)}/>
    </>
}

export default CategoryPage;