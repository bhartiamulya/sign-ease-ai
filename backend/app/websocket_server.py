from fastapi import WebSocket, WebSocketDisconnect
from typing import List, Dict
import json
import asyncio
import base64
import cv2
import numpy as np
from app.utils.opencv_hand_detector import OpenCVHandDetector, KeypointBuffer
from app.models.sign_lstm import SignLanguagePredictor
from app.models.pretrained_model import SignLanguageSentencePredictor
from deep_translator import GoogleTranslator

class ConnectionManager:
    
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.keypoint_extractor = OpenCVHandDetector()
        self.keypoint_buffer = KeypointBuffer(max_size=60, window_size=30)
        self.predictor = SignLanguagePredictor(num_classes=100, device='cpu')
        self.sentence_predictor = SignLanguageSentencePredictor(device='cpu')
        
    async def connect(self, websocket: WebSocket):
        
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"Client connected. Total connections: {len(self.active_connections)}")
        
    def disconnect(self, websocket: WebSocket):
       
        self.active_connections.remove(websocket)
        print(f"Client disconnected. Total connections: {len(self.active_connections)}")
        
    async def send_personal_message(self, message: dict, websocket: WebSocket):
        
        await websocket.send_json(message)
        
    async def broadcast(self, message: dict):
        
        for connection in self.active_connections:
            await connection.send_json(message)
    
    def decode_frame(self, base64_frame: str) -> np.ndarray:
       
        try:
            
            if ',' in base64_frame:
                base64_frame = base64_frame.split(',')[1]
            
           
            img_data = base64.b64decode(base64_frame)
            nparr = np.frombuffer(img_data, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            return frame
        except Exception as e:
            print(f"Error decoding frame: {e}")
            return None
    
    async def process_frame(self, websocket: WebSocket, frame_data: str, target_lang: str = 'es'):
        
        try:
           
            frame = self.decode_frame(frame_data)
            if frame is None:
                return
            
           
            keypoints, hands, skin_mask = self.keypoint_extractor.extract_keypoints(frame)
            
           
            self.keypoint_buffer.add(keypoints)
            
          
            self.sentence_predictor.add_frame(keypoints)
            
          
            await self.send_personal_message({
                "type": "keypoints",
                "data": {
                    "left_hand_detected": len(keypoints['left_hand']) > 0 and any(keypoints['left_hand']),
                    "right_hand_detected": len(keypoints['right_hand']) > 0 and any(keypoints['right_hand']),
                    "pose_detected": len(keypoints['pose']) > 0 and any(keypoints['pose'])
                }
            }, websocket)
            
            
            if len(self.sentence_predictor.buffer) % 60 == 0 and len(self.sentence_predictor.buffer) > 0:
                sentence_result = self.sentence_predictor.predict()
                
                if sentence_result['sentence'] and sentence_result['confidence'] > 0.6:
                   
                    try:
                        translator = GoogleTranslator(source='en', target=target_lang)
                        translated_sentence = translator.translate(sentence_result['sentence'])
                    except:
                        translated_sentence = sentence_result['sentence']
                    
                   
                    await self.send_personal_message({
                        "type": "sentence",
                        "data": {
                            "sentence": sentence_result['sentence'],
                            "translated_sentence": translated_sentence,
                            "words": sentence_result['words'],
                            "confidence": sentence_result['confidence'],
                            "word_count": sentence_result['word_count'],
                            "target_language": target_lang
                        }
                    }, websocket)
            
           
            if self.keypoint_buffer.is_ready():
                window = self.keypoint_buffer.get_window()
                prediction = self.predictor.predict_sign(window)
                
               
                if prediction['confidence'] > 0.6:
                    
                    try:
                        translator = GoogleTranslator(source='en', target=target_lang)
                        translated_text = translator.translate(prediction['text'])
                    except:
                        translated_text = prediction['text']
                    
                    
                    await self.send_personal_message({
                        "type": "prediction",
                        "data": {
                            "sign": prediction['sign'],
                            "text": prediction['text'],
                            "translated_text": translated_text,
                            "confidence": prediction['confidence'],
                            "target_language": target_lang
                        }
                    }, websocket)
                    
                   
                    self.keypoint_buffer.clear()
                    
        except Exception as e:
            print(f"Error processing frame: {e}")
            await self.send_personal_message({
                "type": "error",
                "message": str(e)
            }, websocket)



manager = ConnectionManager()


async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time sign language recognition
    """
    await manager.connect(websocket)
    
    try:
        while True:
           
            data = await websocket.receive_json()
            
            message_type = data.get('type')
            
            if message_type == 'frame':
                
                frame_data = data.get('frame')
                target_lang = data.get('target_lang', 'es')
                await manager.process_frame(websocket, frame_data, target_lang)
                
            elif message_type == 'ping':
                
                await manager.send_personal_message({
                    "type": "pong"
                }, websocket)
                
            elif message_type == 'reset':
                
                manager.keypoint_buffer.clear()
                await manager.send_personal_message({
                    "type": "reset_complete"
                }, websocket)
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket error: {e}")
        manager.disconnect(websocket)
