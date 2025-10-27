import React from 'react';
import { FaLanguage, FaVolumeUp } from 'react-icons/fa';

const TranslationResult = ({ 
  detectedSign, 
  translation, 
  targetLanguage, 
  languages = [],
  onLanguageChange 
}) => {
  console.log('📋 TranslationResult props:', {
    targetLanguage,
    languagesCount: languages.length,
    hasOnLanguageChange: !!onLanguageChange
  });
  
 
  const currentLanguage = languages.find(lang => lang.code === targetLanguage) || {};
  
 
  const speakText = (text, lang) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      window.speechSynthesis.speak(utterance);
    } else {
      console.warn('Speech synthesis not supported in this browser');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="p-4 bg-gradient-to-r from-purple-400 to-pink-300 text-white">
        <h2 className="text-lg font-semibold flex items-center">
          <FaLanguage className="mr-2" />
          Translation Result
        </h2>
      </div>
      
      <div className="p-6">
        {/* Detected Sign */}
        <div className="mb-6">
          <div className="text-sm font-medium text-gray-500 mb-1">Detected Sign</div>
          <div className="text-2xl font-semibold text-gray-800">
            {detectedSign ? (
              <span className="text-blue-600">{detectedSign.text}</span>
            ) : (
              <span className="text-gray-400">Show a hand sign</span>
            )}
          </div>
          {detectedSign && (
            <div className="text-xs text-gray-500 mt-1">
              Confidence: {Math.round(detectedSign.confidence * 100)}%
            </div>
          )}
        </div>
        
        {/* Translation */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-1">
            <div className="text-sm font-medium text-gray-500">
              Translation {currentLanguage.flag && `(${currentLanguage.flag} ${currentLanguage.name})`}
            </div>
            {translation?.translated_text && (
              <button
                onClick={() => speakText(translation.translated_text, targetLanguage)}
                className="text-blue-600 hover:text-blue-800 transition-colors"
                title="Listen to translation"
              >
                <FaVolumeUp />
              </button>
            )}
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 min-h-16 flex items-center">
            {translation?.translated_text ? (
              <span className="text-xl font-medium text-gray-800">
                {translation.translated_text}
              </span>
            ) : (
              <span className="text-gray-400">Translation will appear here</span>
            )}
          </div>
          
          {translation?.pronunciation && translation.pronunciation !== translation.translated_text && (
            <div className="text-xs text-gray-500 mt-1 italic">
              {translation.pronunciation}
            </div>
          )}
        </div>
        
        {/* Language Selector */}
        <div>
          <label htmlFor="language-selector" className="block text-sm font-medium text-gray-700 mb-1">
            Translate to
          </label>
          <div className="relative">
            <select
              id="language-selector"
              value={targetLanguage}
              onChange={(e) => {
                console.log('🎯 Dropdown changed to:', e.target.value);
                onLanguageChange(e.target.value);
              }}
              className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      
      {/* Quick Actions */}
      <div className="bg-gray-50 px-4 py-3 border-t border-gray-200 flex justify-between">
        <button
          onClick={() => detectedSign && speakText(detectedSign.text, 'en')}
          disabled={!detectedSign}
          className={`inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm ${
            detectedSign 
              ? 'text-blue-700 bg-blue-100 hover:bg-blue-200' 
              : 'text-gray-400 bg-gray-100 cursor-not-allowed'
          }`}
        >
          <FaVolumeUp className="mr-1" />
          Speak Original
        </button>
        
        <button
          onClick={() => translation?.translated_text && speakText(translation.translated_text, targetLanguage)}
          disabled={!translation?.translated_text}
          className={`inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm ${
            translation?.translated_text
              ? 'text-green-700 bg-green-100 hover:bg-green-200' 
              : 'text-gray-400 bg-gray-100 cursor-not-allowed'
          }`}
        >
          <FaVolumeUp className="mr-1" />
          Speak Translation
        </button>
      </div>
    </div>
  );
};

export default TranslationResult;
