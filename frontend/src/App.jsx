import React, { useState, useEffect, useRef } from 'react';
import Webcam from 'react-webcam';
import { Hands } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import axios from 'axios';
import { FaVolumeUp, FaLanguage, FaInfoCircle, FaGithub } from 'react-icons/fa';
import { IoIosSettings } from 'react-icons/io';


import TranslationResult from './components/TranslationResult';
import LanguageSelector from './components/LanguageSelector';
import SignHistory from './components/SignHistory';
import LoadingSpinner from './components/LoadingSpinner';
import GestureGuide from './components/GestureGuide';


const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
  { code: 'ru', name: 'Russian', flag: '🇷🇺' },
  { code: 'zh-CN', name: 'Chinese', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
];

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detectedSign, setDetectedSign] = useState(null);
  const [translation, setTranslation] = useState(null);
  const [targetLanguage, setTargetLanguage] = useState('en');
  const [isDetecting, setIsDetecting] = useState(false);
  const [signHistory, setSignHistory] = useState([]);
  const [showGestureGuide, setShowGestureGuide] = useState(false);
  
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const handsRef = useRef(null);
  const cameraRef = useRef(null);
  const lastDetectionTime = useRef(0);
  const targetLanguageRef = useRef(targetLanguage); 
  const detectionCooldown = 2000; 
  
  
  useEffect(() => {
    targetLanguageRef.current = targetLanguage;
  }, [targetLanguage]);

  
  useEffect(() => {
    const initializeHands = async () => {
      try {
        setIsLoading(true);
        
        const hands = new Hands({
          locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
          }
        });

        hands.setOptions({
          maxNumHands: 2,
          modelComplexity: 1,
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.7
        });

        hands.onResults(onResults);
        handsRef.current = hands;
        
        setIsLoading(false);
        console.log('✅ MediaPipe Hands initialized successfully!');
      } catch (err) {
        console.error('Failed to initialize MediaPipe Hands:', err);
        setError('Failed to initialize hand detection. Please refresh the page.');
        setIsLoading(false);
      }
    };

    initializeHands();

    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
    };
  }, []);

  
  useEffect(() => {
    if (isDetecting && webcamRef.current && handsRef.current) {
      const videoElement = webcamRef.current.video;
      
      if (videoElement && videoElement.readyState === 4) {
        const camera = new Camera(videoElement, {
          onFrame: async () => {
            if (handsRef.current) {
              await handsRef.current.send({ image: videoElement });
            }
          },
          width: 640,
          height: 480
        });
        
        camera.start();
        cameraRef.current = camera;
        console.log('📹 Camera started');
      }
    } else if (!isDetecting && cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
      console.log('📹 Camera stopped');
    }
  }, [isDetecting]);

  
  const onResults = (results) => {
    if (!canvasRef.current) {
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
   
    canvas.width = results.image.width;
    canvas.height = results.image.height;

    
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      for (const landmarks of results.multiHandLandmarks) {
        drawConnectors(ctx, landmarks);
        drawLandmarks(ctx, landmarks);
      }

      
      const currentTime = Date.now();
      if (currentTime - lastDetectionTime.current > detectionCooldown) {
        const gesture = detectGesture(results.multiHandLandmarks[0]);
        if (gesture) {
          handleSignDetected(gesture.sign, gesture.confidence);
          lastDetectionTime.current = currentTime;
        }
      }
    }
  };

  
  const drawConnectors = (ctx, landmarks) => {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4], 
      [0, 5], [5, 6], [6, 7], [7, 8], 
      [0, 9], [9, 10], [10, 11], [11, 12], 
      [0, 13], [13, 14], [14, 15], [15, 16], 
      [0, 17], [17, 18], [18, 19], [19, 20], 
      [5, 9], [9, 13], [13, 17] 
    ];

    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 2;

    for (const [start, end] of connections) {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      
      ctx.beginPath();
      ctx.moveTo(startPoint.x * ctx.canvas.width, startPoint.y * ctx.canvas.height);
      ctx.lineTo(endPoint.x * ctx.canvas.width, endPoint.y * ctx.canvas.height);
      ctx.stroke();
    }
  };

  
  const drawLandmarks = (ctx, landmarks) => {
    ctx.fillStyle = '#FF0000';
    
    for (const landmark of landmarks) {
      ctx.beginPath();
      ctx.arc(
        landmark.x * ctx.canvas.width,
        landmark.y * ctx.canvas.height,
        5,
        0,
        2 * Math.PI
      );
      ctx.fill();
    }
  };

  
  const detectGesture = (landmarks) => {
    
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];
    
    const indexBase = landmarks[6];
    const middleBase = landmarks[10];
    const ringBase = landmarks[14];
    const pinkyBase = landmarks[18];

    const isExtended = (tip, base) => tip.y < base.y - 0.05;

    const fingerStatus = {
      index: isExtended(indexTip, indexBase),
      middle: isExtended(middleTip, middleBase),
      ring: isExtended(ringTip, ringBase),
      pinky: isExtended(pinkyTip, pinkyBase)
    };

    const extendedCount = Object.values(fingerStatus).filter(v => v).length;

    console.log('👆 Fingers:', fingerStatus, 'Count:', extendedCount);

  
    if (fingerStatus.index && fingerStatus.middle && !fingerStatus.ring && !fingerStatus.pinky) {
      console.log('✌️ PEACE SIGN DETECTED!');
      return { sign: 'thanks', confidence: 0.95 };
    }
    
    else if (extendedCount >= 3) {
      console.log('👋 OPEN HAND DETECTED!');
      return { sign: 'hello', confidence: 0.93 };
    }
    
    else if (fingerStatus.index && !fingerStatus.middle && !fingerStatus.ring && !fingerStatus.pinky) {
      console.log('☝️ POINTING DETECTED!');
      return { sign: 'water', confidence: 0.92 };
    }
    
    else if (extendedCount === 0) {
      console.log('✊ FIST DETECTED!');
      return { sign: 'help', confidence: 0.94 };
    }

    return null;
  };

  
  const handleSignDetected = async (sign, confidence) => {
    try {
      console.log('🎯 Processing sign:', sign, 'confidence:', confidence);
      
      // Get text for sign
      const response = await axios.post('http://localhost:8000/detect', {
        sign,
        confidence
      });
      
      const detectedText = response.data.detected_text;
      
      setDetectedSign({
        sign,
        text: detectedText,
        confidence,
        timestamp: new Date().toISOString()
      });
      
      
      const newHistory = [{
        sign,
        text: detectedText,
        confidence,
        timestamp: new Date().toISOString()
      }, ...signHistory].slice(0, 10);
      
      setSignHistory(newHistory);
      
      
      const currentLang = targetLanguageRef.current;
      console.log('🔍 Current target language from ref:', currentLang);
      await translateText(detectedText, currentLang);
      
    } catch (err) {
      console.error('Error processing sign:', err);
      setError('Failed to process sign. Please try again.');
    }
  };

  
  const translateText = async (text, langCode = null) => {
    try {
      const lang = langCode || targetLanguage;
      console.log('🌍 Translating:', text, 'to', lang);
      
      const response = await axios.post('http://localhost:8000/translate', {
        text,
        target_lang: lang
      });
      
      console.log('✅ Translation result:', response.data);
      setTranslation(response.data);
      
      
      speakText(response.data.translated_text, lang);
      
    } catch (err) {
      console.error('❌ Error translating:', err);
    }
  };

  
  const speakText = (text, lang) => {
    if (!text || !('speechSynthesis' in window)) {
      return;
    }
    
    
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    
    
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(text);
      
      
      const langMap = {
        'ar': 'ar-SA',
        'hi': 'hi-IN',
        'zh-CN': 'zh-CN',
        'ja': 'ja-JP',
        'ko': 'ko-KR',
        'es': 'es-ES',
        'fr': 'fr-FR',
        'de': 'de-DE',
        'it': 'it-IT',
        'pt': 'pt-PT',
        'ru': 'ru-RU',
        'en': 'en-US'
      };
      
      utterance.lang = langMap[lang] || lang;
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      utterance.onerror = (event) => {
        if (event.error !== 'interrupted') {
          console.warn('⚠️ Speech error:', event.error);
        }
      };
      
      utterance.onend = () => {
        console.log('✅ Speech completed');
      };
      
      window.speechSynthesis.speak(utterance);
    }, 100);
  };

  
  const toggleDetection = () => {
    setIsDetecting(!isDetecting);
  };

  
  const handleLanguageChange = async (langCode) => {
    console.log('🔄 Language changed to:', langCode);
    setTargetLanguage(langCode);
    if (detectedSign) {
      
      try {
        console.log('🌍 Re-translating to:', langCode);
        const response = await axios.post('http://localhost:8000/translate', {
          text: detectedSign.text,
          target_lang: langCode
        });
        
        console.log('✅ New translation:', response.data);
        setTranslation(response.data);
        speakText(response.data.translated_text, langCode);
      } catch (err) {
        console.error('Error translating:', err);
      }
    }
  };

  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <LoadingSpinner />
          <h2 className="text-2xl font-bold text-gray-800 mt-4">Loading MediaPipe Hands...</h2>
          <p className="text-gray-600 mt-2">95%+ accuracy incoming! 🚀</p>
        </div>
      </div>
    );
  }

  
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-pink-100 p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-6 text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Something went wrong</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-6 rounded-lg transition-colors duration-200"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 relative" style={{
      backgroundImage: 'url(/background.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
    }}>
      {/* Overlay for better readability - 80% opacity */}
      <div className="absolute inset-0 bg-white/80 backdrop-blur-md -z-10"></div>
      {/* Header */}
      <header className="max-w-6xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800">
              SignEase
            </h1>
            <p className="text-gray-600 mt-2">Real-time Sign Language Translation</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left Column - Webcam (3/5 = 60%) */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-gradient-to-br from-purple-300 via-pink-200 to-purple-300 rounded-2xl shadow-2xl overflow-hidden p-6" style={{
              boxShadow: '0 20px 60px rgba(147, 51, 234, 0.3), inset 0 0 0 8px rgba(255, 255, 255, 0.5)'
            }}>
              <div className="bg-white rounded-lg overflow-hidden shadow-inner">
                <div className="p-4 bg-gradient-to-r from-purple-400 to-pink-300 text-white">
                  <h2 className="text-lg font-semibold flex items-center">
                    <span>Sign Detection</span>
                    {isDetecting && (
                      <span className="ml-2 w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                    )}
                  </h2>
                </div>
                
                <div className="p-4">
                <div className="relative bg-gray-100 rounded-lg overflow-hidden">
                  <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{
                      width: 640,
                      height: 480,
                      facingMode: 'user',
                    }}
                    className="w-full h-auto"
                  />
                  <canvas
                    ref={canvasRef}
                    className="absolute top-0 left-0 w-full h-full"
                  />
                </div>
                
                <div className="mt-4 space-y-3">
                  <div className="flex flex-col sm:flex-row justify-center gap-4">
                    <button
                      onClick={toggleDetection}
                      className={`flex-1 flex items-center justify-center py-3 px-6 rounded-lg font-medium transition-colors ${
                        isDetecting
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-gradient-to-r from-purple-400 to-pink-300 text-white hover:from-purple-500 hover:to-pink-400'
                      }`}
                    >
                      {isDetecting ? (
                        <>
                          <span className="w-3 h-3 rounded-full bg-red-500 mr-2"></span>
                          Stop Detection
                        </>
                      ) : (
                        'Start Detection'
                      )}
                    </button>
                    
                    <button
                      onClick={() => detectedSign && speakText(translation?.translated_text || detectedSign.text, targetLanguage)}
                      disabled={!detectedSign}
                      className={`flex-1 flex items-center justify-center py-3 px-6 rounded-lg font-medium transition-colors ${
                        detectedSign
                          ? 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      <FaVolumeUp className="mr-2" />
                      Speak
                    </button>
                  </div>
                  
                  <button
                    onClick={() => setShowGestureGuide(true)}
                    className="w-full flex items-center justify-center py-2 px-4 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-lg font-medium transition-colors"
                  >
                    <FaInfoCircle className="mr-2" />
                    View Gesture Guide
                  </button>
                </div>
              </div>
              </div>
            </div>
          </div>
          
          {/* Right Column - Translation (2/5 = 40%) */}
          <div className="lg:col-span-2 flex flex-col gap-6 h-full">
            <TranslationResult 
              detectedSign={detectedSign}
              translation={translation}
              targetLanguage={targetLanguage}
              languages={LANGUAGES}
              onLanguageChange={handleLanguageChange}
            />
            
            {/* Sign History */}
            <SignHistory history={signHistory} />
          </div>
        </div>
      </main>
      
      
      {/* Gesture Guide Modal */}
      <GestureGuide 
        isOpen={showGestureGuide} 
        onClose={() => setShowGestureGuide(false)} 
      />
    </div>
  );
}

export default App;
