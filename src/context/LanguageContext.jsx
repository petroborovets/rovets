import {createContext, useLayoutEffect, useState, useContext} from "react";

const STORAGE_KEY = "language";

// Create the Language Context
const LanguageContext = createContext("en");

// Browsers can block storage, and reading or writing it then throws. The site still works, it just doesn't remember.
function readLanguage() {
    try {
        return localStorage.getItem(STORAGE_KEY) === "ukr" ? "ukr" : "en"; // Default language is English
    } catch {
        return "en";
    }
}

function saveLanguage(language) {
    try {
        localStorage.setItem(STORAGE_KEY, language);
    } catch {
        // See above
    }
}

// Create a provider component
export const LanguageProvider = ({children}) => {
    const [language, setLanguage] = useState(readLanguage);

    // Tells browsers and screen readers which language the page is in
    useLayoutEffect(() => {
        document.documentElement.lang = language === "en" ? "en" : "uk";
    }, [language]);

    const toggleLanguage = () => {
        const nextLanguage = language === "en" ? "ukr" : "en";
        setLanguage(nextLanguage);
        saveLanguage(nextLanguage);
    };

    return (
        <LanguageContext.Provider value={{language, toggleLanguage}}>
            {children}
        </LanguageContext.Provider>
    );
};

// Custom hook to use the Language Context
export const useLanguage = () => useContext(LanguageContext);
