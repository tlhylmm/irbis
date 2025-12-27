import React from 'react';
import { useTranslation } from 'react-i18next';

const LanguageToggle = ({ className = '' }) => {
    const { i18n } = useTranslation();

    const toggleLanguage = () => {
        const newLang = i18n.language === 'en' ? 'tr' : 'en';
        i18n.changeLanguage(newLang);
        localStorage.setItem('irbis_lang', newLang);
        // Update HTML document language
        document.documentElement.lang = newLang;
    };

    // Set initial HTML lang on mount
    React.useEffect(() => {
        document.documentElement.lang = i18n.language;
    }, [i18n.language]);

    return (
        <button
            onClick={toggleLanguage}
            className={`text-xs font-mono tracking-wider px-2 py-1 border border-gray-700 hover:border-hacker-blue text-gray-500 hover:text-hacker-blue transition-colors ${className}`}
        >
            {i18n.language.toUpperCase()}
        </button>
    );
};

export default LanguageToggle;
