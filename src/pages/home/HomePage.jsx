import FeaturedSection from "../../components/common/featuredSelection/FeaturedSection.jsx";
import HiddenTitle from "../../components/common/hiddenTitle/HiddenTitle.jsx";
import useLanguage from "../../hooks/useLanguage.js";
import usePageTitle from "../../hooks/usePageTitle.js";
import {formatPageTitle} from "../../utils/pageTitle.js";

function HomePage() {
    const language = useLanguage();
    usePageTitle();

    return <>
        <HiddenTitle>{formatPageTitle(undefined, language)}</HiddenTitle>
        <FeaturedSection/>
    </>
}

export default HomePage;
