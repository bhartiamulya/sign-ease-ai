import React from 'react';
import { FaLanguage, FaCheck } from 'react-icons/fa';

const LanguageSelector = ({ 
  languages = [], 
  selectedLanguage, 
  onLanguageChange,
  className = ''
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef(null);
  
  
  const selectedLangData = languages.find(lang => lang.code === selectedLanguage) || {};

  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  
 
  const handleSelect = (langCode) => {
    onLanguageChange(langCode);
    setIsOpen(false);
  };
  
  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-white border border-gray-300 rounded-md shadow-sm pl-3 pr-10 py-2 text-left cursor-default focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm flex items-center justify-between"
        aria-haspopup="listbox"
        aria-expanded="true"
        aria-labelledby="listbox-label"
      >
        <span className="flex items-center">
          <FaLanguage className="mr-2 text-gray-400" />
          <span className="block truncate">
            {selectedLangData.flag} {selectedLangData.name || 'Select a language'}
          </span>
        </span>
        <span className="ml-3 absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 3a1 1 0 01.707.293l3 3a1 1 0 01-1.414 1.414L10 5.414 7.707 7.707a1 1 0 01-1.414-1.414l3-3A1 1 0 0110 3zm-3.707 9.293a1 1 0 011.414 0L10 14.586l2.293-2.293a1 1 0 011.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </span>
      </button>
      
      {isOpen && (
        <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
          {languages.map((language) => (
            <div
              key={language.code}
              className={`cursor-default select-none relative py-2 pl-3 pr-9 hover:bg-blue-50 ${
                selectedLanguage === language.code ? 'bg-blue-50' : ''
              }`}
              onClick={() => handleSelect(language.code)}
            >
              <div className="flex items-center">
                <span className="font-normal ml-3 block truncate">
                  {language.flag} {language.name}
                </span>
              </div>
              
              {selectedLanguage === language.code ? (
                <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-blue-600">
                  <FaCheck className="h-5 w-5" aria-hidden="true" />
                </span>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;
