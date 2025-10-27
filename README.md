# SignEase - Real-time Sign Language Translator

SignEase is a real-time sign language recognition system that detects hand gestures through your webcam and translates them into text and speech in 12 different languages.

## Features

- **Real-time Hand Detection**: Uses MediaPipe Hands for accurate hand landmark detection
- **4 Gesture Recognition**: Detects Open Hand (Hello), Peace Sign (Thank You), Pointing (Water), and Closed Fist (Help)
- **Multi-language Translation**: Translates detected signs to 12 languages including English, Spanish, French, German, Arabic, Hindi, Chinese, Japanese, Korean, Italian, Portuguese, and Russian
- **Text-to-Speech**: Speaks translated text using browser's speech synthesis
- **Gesture History**: Tracks recently detected signs with timestamps
- **Responsive Design**: Works on desktop and mobile devices with a modern lavender-themed UI

## Prerequisites

- Node.js (v14 or later)
- Python 3.7 or later (for the backend)
- npm or yarn package manager

## How to Use

1. **Enable Camera Access**: When prompted, allow the browser to access your webcam.
2. **Start Detection**: Click the "Start Detection" button to begin recognizing hand gestures.
3. **Show Hand Signs**: Position your hand in front of the camera to see real-time detection.
4. **View Translation**: Detected signs will be translated to the selected language.
5. **Hear the Translation**: Click the speaker icon to hear the translated text.
6. **Change Language**: Use the language selector to translate to different languages.

## Project Structure

```
sign-ease-ai/
├── backend/               # FastAPI backend
│   ├── app/
│   │   └── main.py       # Main FastAPI application
│   └── requirements.txt   # Python dependencies
├── frontend/             # React frontend
│   ├── public/           # Static files
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── utils/        # Utility functions
│   │   ├── App.jsx       # Main App component
│   │   └── main.jsx      # Entry point
│   ├── index.html        # HTML template
│   └── package.json      # Node.js dependencies
└── README.md             # file
```

## Technologies Used

### Frontend
- **React** - UI framework
- **MediaPipe Hands** - Hand landmark detection
- **Tailwind CSS** - Styling
- **Vite** - Build tool
- **Axios** - HTTP client
- **Web Speech API** - Text-to-speech

### Backend
- **FastAPI** - Python web framework
- **deep-translator** - Translation service
- **Uvicorn** - ASGI server

## Supported Languages

English, Spanish, French, German, Italian, Portuguese, Russian, Arabic, Hindi, Chinese (Simplified), Japanese, Korean

