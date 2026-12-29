import HomePage from "./pages/home/HomePage.jsx"
import AboutPage from "./pages/about/AboutPage.jsx";
import ContactPage from "./pages/contact/ContactPage.jsx";
import PostPage from "./pages/post/PostPage.jsx";
import MainPageLayout from "./layouts/MainPageLayout.jsx";
import CategoryPage from "./pages/category/CategoryPage.jsx";
import PhotosPage from "./pages/photos/PhotosPage.jsx";

/**
 * The pages of the site, for the browser (App.jsx) and for the build (prerender.jsx). Each has two addresses, /post/8 in
 * English and /uk/post/8 in Ukrainian, see languages.js.
 */
export const routes = [
    {
        path: '/uk?',
        element: <MainPageLayout/>,
        children: [
            {
                index: true,
                element: <HomePage/>,
            },
            {
                path: 'photos',
                element: <PhotosPage/>,
            },
            {
                path: 'about',
                element: <AboutPage/>,
            },
            {
                path: 'contact',
                element: <ContactPage/>,
            },
            {
                path: 'post/:postId',
                element: <PostPage/>
            }
            ,
            {
                path: 'category/:categoryId',
                element: <CategoryPage/>
            }
        ],
    },
];
