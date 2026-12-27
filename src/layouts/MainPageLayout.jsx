import {ViewTransition} from "react";
import {Outlet, ScrollRestoration, useLocation} from "react-router";
import s from "./MainPageLayour.module.css"

import Header from "../components/header/Header.jsx";
import Footer from "../components/footer/Footer.jsx";
import PreLoader from "../components/common/preLoader/PreLoader.jsx";


const MainPageLayout = () => {
    const {pathname} = useLocation();

    return (
        <div className={s.main_page_layout}>
            <ScrollRestoration/>
            <PreLoader />
            <Header/>
            {/* The key makes each page a new element, so the old one fades out where it was, whatever the scroll */}
            <ViewTransition key={pathname} enter="page" exit="page" default="none">
                <div className={s.page}>
                    <Outlet/>
                </div>
            </ViewTransition>
            <Footer/>
        </div>
    )
}

export default MainPageLayout
