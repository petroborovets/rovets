import FeaturedSection from "../../components/common/featuredSelection/FeaturedSection.jsx";
import usePageTitle from "../../hooks/usePageTitle.js";

function HomePage() {
    usePageTitle();

    return <FeaturedSection/>
}

export default HomePage;
