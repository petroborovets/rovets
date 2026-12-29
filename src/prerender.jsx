import {renderToStaticMarkup} from "react-dom/server";
import {createStaticHandler, createStaticRouter, StaticRouterProvider} from "react-router";
import {routes} from "./routes.jsx";

const basename = import.meta.env.BASE_URL;
const {query, dataRoutes} = createStaticHandler(routes, {basename});

/**
 * The HTML of a page, given its full URL, which also says the language. Only the build runs this, in Node, so nothing
 * that a page does while rendering may use `window` or `document`; effects and event handlers don't run here.
 */
export async function renderPage(url) {
    const context = await query(new Request(url));
    return renderToStaticMarkup(
        <StaticRouterProvider router={createStaticRouter(dataRoutes, context)} context={context} hydrate={false}/>
    );
}
