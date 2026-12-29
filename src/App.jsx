import "./App.css"
import {createBrowserRouter, RouterContextProvider} from "react-router";
import {RouterProvider} from "react-router/dom";
import {routes} from "./routes.jsx";
import {localizePath, readChosenLanguage} from "./utils/languages.js";

// Links shared before the switch from hash routing look like /rovets/#/rovets/post/8
if (window.location.hash.startsWith('#/')) {
    const path = window.location.hash.slice(1).replace(/^\/rovets(?=[/?]|$)/, '').replace(/^\//, '');
    window.history.replaceState(null, '', import.meta.env.BASE_URL + path);
}

// Links shared before Ukrainian had its own addresses, and bookmarks, are all to the English page. A visitor who has
// chosen Ukrainian gets that instead, but only when coming from outside: Back, reloading, and links of the site opened in
// a new tab show the page they are for.
const [navigation] = performance.getEntriesByType('navigation');
const isFromOutside = navigation?.type === 'navigate'
    && !document.referrer.startsWith(window.location.origin + import.meta.env.BASE_URL);
if (isFromOutside && readChosenLanguage() === 'ukr') {
    const {pathname, search, hash} = window.location;
    const path = pathname.slice(import.meta.env.BASE_URL.length - 1);
    if (!/^\/editor(\/|$)/.test(path)) {
        window.history.replaceState(null, '', import.meta.env.BASE_URL + localizePath(path, 'ukr').slice(1) + search + hash);
    }
}

// React Router gives every page opened from outside the site (a typed address, a bookmark) the same key, "default", and
// saves scroll positions by key. Without a key of its own, such a page would open where the previous one was scrolled to.
if (!window.history.state?.key) {
    window.history.replaceState({...window.history.state, key: Math.random().toString(36).slice(2)}, '');
}

/**
 * React skips view transitions for updates made during a popstate event, so Back and Forward wouldn't animate. The router
 * waits for its context before every navigation, which lets us finish the event first. Swiping back on a phone is left
 * alone: the browser already animates it.
 */
async function getContext() {
    const event = window.event;
    if (event?.type === 'popstate' && !event.hasUAVisualTransition) {
        await new Promise(resolve => setTimeout(resolve));
    }
    return new RouterContextProvider();
}

// Editing posts in the browser. Only in the dev server, which can write files; builds leave out all of src/editor.
const editorRoutes = !import.meta.env.DEV ? [] : [{
    path: '/editor',
    lazy: {Component: async () => (await import("./editor/EditorLayout.jsx")).default},
    children: [
        {
            index: true,
            lazy: {
                Component: async () => (await import("./editor/PostListPage.jsx")).default,
                loader: async () => (await import("./editor/api.js")).loadPosts,
            },
        },
        {
            path: ':postId',
            lazy: {
                Component: async () => (await import("./editor/PostEditorPage.jsx")).default,
                loader: async () => (await import("./editor/api.js")).loadPosts,
            },
        },
    ],
}];

const router = createBrowserRouter([...routes, ...editorRoutes], {basename: import.meta.env.BASE_URL, getContext})

function App() {
    return <RouterProvider router={router}/>
}

export default App;
