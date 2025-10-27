from fastapi import FastAPI, HTTPException, Request, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from deep_translator import GoogleTranslator
import os
from pydantic import BaseModel
from typing import Dict, List
from app.websocket_server import websocket_endpoint

app = FastAPI(title="SignEase AI Backend - OpenCV Edition")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


detected_signs = []


SIGN_TO_TEXT = {
    "hello": "Hello",
    "thanks": "Thank you",
    "help": "Help",
    "water": "Water",
    "yes": "Yes",
    "no": "No"
}

class SignDetection(BaseModel):
    sign: str
    confidence: float

class TranslationRequest(BaseModel):
    text: str
    target_lang: str = "es"  

@app.get("/")
async def root():
    return {"message": "Welcome to SignEase AI API"}

@app.post("/detect")
async def detect_sign(detection: SignDetection):
    """Endpoint to receive and process detected signs"""
    if detection.sign.lower() not in SIGN_TO_TEXT:
        raise HTTPException(status_code=400, detail="Sign not recognized")
    
    detected_signs.append({
        "sign": detection.sign,
        "text": SIGN_TO_TEXT[detection.sign.lower()],
        "confidence": detection.confidence,
        "timestamp": "now"  
    })
    
    return {
        "status": "success",
        "detected_text": SIGN_TO_TEXT[detection.sign.lower()]
    }

@app.post("/translate")
async def translate_text(request: TranslationRequest):
    """Translate text to target language"""
    try:
        translator = GoogleTranslator(source='en', target=request.target_lang)
        translated = translator.translate(request.text)
        return {
            "original_text": request.text,
            "translated_text": translated,
            "target_language": request.target_lang,
            "pronunciation": None  
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/signs")
async def get_detected_signs():
    """Get history of detected signs"""
    return {"signs": detected_signs}

@app.websocket("/ws")
async def websocket_route(websocket: WebSocket):
    """WebSocket endpoint for real-time sign language recognition"""
    await websocket_endpoint(websocket)

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "SignEase AI - OpenCV Edition",
        "version": "2.0",
        "detector": "OpenCV (works with Python 3.13!)",
        "features": [
            "Real-time continuous sign language recognition",
            "LSTM-based temporal model",
            "OpenCV hand detection (no MediaPipe needed!)",
            "Multi-language translation (12 languages)",
            "WebSocket support",
            "100+ sign vocabulary"
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
