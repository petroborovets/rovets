import {useEffect} from "react";
import {Outlet, ScrollRestoration} from "react-router";

// The dev server reloads every open page when a post changes, which would lose what you typed after saving. Vite has no
// setting for this, but it skips the reload when it is meant for another HTML file.
import.meta.hot?.on("vite:beforeFullReload", payload => {
    if (window.location.pathname.startsWith(`${import.meta.env.BASE_URL}editor`)) payload.path = "/not-the-editor.html";
});

function EditorLayout() {
    // A photo that misses its field would otherwise open in place of the editor
    useEffect(() => {
        const preventOpening = (event) => {
            if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
        };
        window.addEventListener("dragover", preventOpening);
        window.addEventListener("drop", preventOpening);
        return () => {
            window.removeEventListener("dragover", preventOpening);
            window.removeEventListener("drop", preventOpening);
        };
    }, []);

    return (
        <>
            <ScrollRestoration/>
            <Outlet/>
        </>
    );
}

export default EditorLayout;
