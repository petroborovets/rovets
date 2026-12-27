import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/nunito-sans";
import "@fontsource-variable/libre-baskerville";
import "@fontsource-variable/source-serif-4";
import App from "./App.jsx";
import {LanguageProvider} from "./context/LanguageContext.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <LanguageProvider>
            <App/>
        </LanguageProvider>
    </React.StrictMode>
);
