import "./App.css"
import HomePage from "./pages/home/HomePage.jsx"
import {createBrowserRouter} from "react-router";
import {RouterProvider} from "react-router/dom";
import AboutPage from "./pages/about/AboutPage.jsx";
import ContactPage from "./pages/contact/ContactPage.jsx";
import PostPage from "./pages/post/PostPage.jsx";
import MainPageLayout from "./layouts/MainPageLayout.jsx";
import CategoryPage from "./pages/category/CategoryPage.jsx";

// Links shared before the switch from hash routing look like /rovets/#/rovets/post/8
if (window.location.hash.startsWith('#/')) {
    const path = window.location.hash.slice(1).replace(/^\/rovets(?=[/?]|$)/, '').replace(/^\//, '');
    window.history.replaceState(null, '', import.meta.env.BASE_URL + path);
}

const router = createBrowserRouter([
    {
        path: '/',
        element: <MainPageLayout/>,
        children: [
            {
                path: '/',
                element: <HomePage/>,
            },
            {
                path: '/about',
                element: <AboutPage/>,
            },
            {
                path: '/contact',
                element: <ContactPage/>,
            },
            {
                path: '/post/:postId',
                element: <PostPage/>
            }
            ,
            {
                path: '/category/:categoryId',
                element: <CategoryPage/>
            }
        ],
    },
], {basename: import.meta.env.BASE_URL})

function App() {
    return <RouterProvider router={router}/>
}

export default App;
