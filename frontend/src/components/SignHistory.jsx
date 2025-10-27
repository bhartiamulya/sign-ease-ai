import React from 'react';
import { FaHistory, FaHandPaper, FaClock } from 'react-icons/fa';

const SignHistory = ({ history = [] }) => {
  
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  
  const getConfidenceColor = (confidence) => {
    if (confidence > 0.8) return 'text-green-600';
    if (confidence > 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="p-4 bg-gradient-to-r from-purple-400 to-pink-300 text-white">
        <h2 className="text-lg font-semibold flex items-center">
          <FaHistory className="mr-2" />
          Recent Signs
        </h2>
      </div>
      
      <div className="p-4">
        {history.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            <FaHandPaper className="mx-auto text-4xl mb-2 text-gray-300" />
            <p>No signs detected yet</p>
            <p className="text-sm mt-1">Show hand signs to see them here</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {history.map((item, index) => (
              <li key={index} className="py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                      <FaHandPaper />
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">{item.text}</div>
                      <div className="text-xs text-gray-500">{item.sign.replace('_', ' ')}</div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className={`text-xs font-semibold ${getConfidenceColor(item.confidence)}`}>
                      {Math.round(item.confidence * 100)}% confidence
                    </span>
                    <div className="flex items-center text-xs text-gray-500 mt-1">
                      <FaClock className="mr-1" size={10} />
                      {formatTime(item.timestamp)}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      
      {history.length > 0 && (
        <div className="px-4 py-2 bg-gray-50 text-right text-xs text-gray-500">
          Showing {history.length} most recent signs
        </div>
      )}
    </div>
  );
};

export default SignHistory;
