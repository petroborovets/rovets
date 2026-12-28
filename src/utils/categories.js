import categoriesJson from "../constants/categories.json";

export const {categories} = categoriesJson;

/** `id` may be a string, as it comes from the URL. */
export function getCategoryName(id, language) {
    const category = categories.find(category => String(category.id) === String(id));
    return language === "en" ? category?.name : category?.nameUkr;
}
