import {ViewTransition} from "react";
import {Outlet, ScrollRestoration, useLocation} from "react-router";
import s from "./MainPageLayour.module.css"

import Header from "../components/header/Header.jsx";
import Footer from "../components/footer/Footer.jsx";
import PreLoader from "../components/common/preLoader/PreLoader.jsx";

// The phone menu, and photos and maps that are open full screen, have their own history entry, but the page behind them is
// the same. It may have scrolled to another photo.
const getScrollKey = (location) => location.state?.fullScreen ?? location.key;

const MainPageLayout = () => {
    const {pathname, state} = useLocation();
    const isMenuOpen = Boolean(state?.isMenuOpen);

    return (
        <div className={s.main_page_layout}>
            <ScrollRestoration getKey={getScrollKey}/>
            <PreLoader />
            <Header/>
            {/* The key makes each page a new element, so the old one fades out where it was, whatever the scroll */}
            <ViewTransition key={pathname} enter="page" exit="page" default="none">
                <div className={s.page} inert={isMenuOpen}>
                    <Outlet/>
                </div>
            </ViewTransition>
            <Footer inert={isMenuOpen}/>
        </div>
    )
}

export default MainPageLayout
