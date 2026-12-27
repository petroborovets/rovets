import {useParams} from "react-router";
import FeaturedSection from "../../components/common/featuredSelection/FeaturedSection.jsx";
import s from "./CategoryPage.module.css";
import usePageTitle from "../../hooks/usePageTitle.js";

import categoriesJson from "../../constants/categories.json";

function CategoryPage() {
    const {categoryId} = useParams()
    const category = categoriesJson.categories?.filter(c => c.id == categoryId)[0]
    usePageTitle(category?.name);

    return <>
        <h1 className={s.category_page_header}>Category: {category?.name}</h1>
        <FeaturedSection categoryId={parseInt(categoryId)}/>
    </>
}

export default CategoryPage;