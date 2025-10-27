import React from 'react';
import { FaHandPaper, FaHandRock, FaHandPeace, FaHandPointUp } from 'react-icons/fa';

const GestureGuide = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const gestures = [
    {
      icon: <FaHandPaper className="text-4xl text-blue-500" />,
      name: 'Open Hand',
      description: 'All fingers extended',
      meaning: 'Hello',
      emoji: '👋'
    },
    {
      icon: <FaHandRock className="text-4xl text-red-500" />,
      name: 'Closed Fist',
      description: 'All fingers folded',
      meaning: 'Help',
      emoji: '✊'
    },
    {
      icon: <FaHandPeace className="text-4xl text-green-500" />,
      name: 'Peace Sign',
      description: 'Index and middle fingers extended',
      meaning: 'Thank You',
      emoji: '✌️'
    },
    {
      icon: <FaHandPointUp className="text-4xl text-yellow-500" />,
      name: 'Pointing',
      description: 'Only index finger extended',
      meaning: 'Water',
      emoji: '☝️'
    }
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-purple-400 to-pink-300 text-white p-6 flex justify-between items-center">
          <h2 className="text-2xl font-bold">Gesture Guide</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 text-2xl font-bold"
          >
            ✕
          </button>
        </div>
        
        <div className="p-6">
          <p className="text-gray-600 mb-6">
            Show these hand gestures to the camera to detect and translate them:
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {gestures.map((gesture, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center mb-3">
                  {gesture.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-800 mb-1">
                  {gesture.name}
                </h3>
                <p className="text-sm text-gray-600 mb-2">{gesture.description}</p>
                <div className="bg-blue-50 rounded px-3 py-2 inline-block">
                  <span className="text-sm font-medium text-blue-700">
                    Means: "{gesture.meaning}"
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GestureGuide;
