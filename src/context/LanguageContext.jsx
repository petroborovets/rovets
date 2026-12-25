import {createContext, useState, useContext} from "react";

// Create the Language Context
const LanguageContext = createContext("en");

// Create a provider component
export const LanguageProvider = ({children}) => {
    const [language, setLanguage] = useState("en"); // Default language is English

    const toggleLanguage = () => {
        setLanguage((prevLang) => (prevLang === "en" ? "ukr" : "en"));
    };

    return (
        <LanguageContext.Provider value={{language, toggleLanguage}}>
            {children}
        </LanguageContext.Provider>
    );
};

// Custom hook to use the Language Context
export const useLanguage = () => useContext(LanguageContext);