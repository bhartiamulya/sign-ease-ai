import torch
import torch.nn as nn
import numpy as np
from typing import List, Dict
import json

class PretrainedSignLanguageModel:
    
    
    def __init__(self, device='cpu'):
        self.device = torch.device(device)
        self.vocabulary = self._load_vocabulary()
        self.model = self._create_demo_model()
        
    def _load_vocabulary(self):
       
        return {
            
            0: "hello", 1: "hi", 2: "goodbye", 3: "bye", 4: "good morning",
            5: "good night", 6: "how are you", 7: "nice to meet you",
            
           
            8: "please", 9: "thank you", 10: "thanks", 11: "sorry",
            12: "excuse me", 13: "you're welcome",
            
           
            14: "what", 15: "where", 16: "when", 17: "who", 18: "why",
            19: "how", 20: "which",
            
           
            21: "help", 22: "water", 23: "food", 24: "bathroom", 25: "eat",
            26: "drink", 27: "sleep", 28: "tired", 29: "hungry", 30: "thirsty",
            
            
            31: "go", 32: "come", 33: "stop", 34: "wait", 35: "look",
            36: "listen", 37: "speak", 38: "read", 39: "write",
            
           
            40: "happy", 41: "sad", 42: "angry", 43: "scared", 44: "excited",
            45: "love", 46: "like", 47: "hate", 48: "want", 49: "need",
            
          
            50: "yes", 51: "no", 52: "maybe", 53: "okay", 54: "good",
            55: "bad", 56: "fine", 57: "great",
            
            
            58: "I", 59: "you", 60: "he", 61: "she", 62: "we", 63: "they",
            64: "me", 65: "my", 66: "your", 67: "family", 68: "friend",
            
          
            69: "home", 70: "school", 71: "work", 72: "hospital", 73: "store",
            74: "here", 75: "there",
            
            
            76: "now", 77: "later", 78: "today", 79: "tomorrow", 80: "yesterday",
            81: "morning", 82: "afternoon", 83: "evening", 84: "night",
            
            
            85: "one", 86: "two", 87: "three", 88: "four", 89: "five",
            90: "six", 91: "seven", 92: "eight", 93: "nine", 94: "ten",
            
            95: "more", 96: "less", 97: "all", 98: "some", 99: "none"
        }
    
    def _create_demo_model(self):
        
       
        return DemoSignPredictor(self.vocabulary)
    
    def predict_sentence(self, keypoints_sequence: List[Dict]) -> Dict:
        
        if len(keypoints_sequence) == 0:
            return {
                "sentence": "",
                "words": [],
                "confidence": 0.0
            }
        
        
        words = self.model.predict_words(keypoints_sequence)
        
       
        sentence = self._construct_sentence(words)
        
       
        confidence = np.mean([w['confidence'] for w in words]) if words else 0.0
        
        return {
            "sentence": sentence,
            "words": words,
            "confidence": float(confidence),
            "word_count": len(words)
        }
    
    def _construct_sentence(self, words: List[Dict]) -> str:
        
        if not words:
            return ""
        
        
        word_texts = [w['word'] for w in words]
        
       
        sentence = self._asl_to_english(word_texts)
        
        return sentence
    
    def _asl_to_english(self, words: List[str]) -> str:
        
        
        if not words:
            return ""
        
       
        if len(words) == 1:
            return words[0].capitalize()
        
        
        if "I" in words or "me" in words:
          
            if "I" in words:
                words.remove("I")
                words.insert(0, "I")
        
       
        sentence = " ".join(words)
        
       
        sentence = sentence[0].upper() + sentence[1:] if sentence else ""
        
        return sentence


class DemoSignPredictor:
   
    
    def __init__(self, vocabulary):
        self.vocabulary = vocabulary
        self.reverse_vocab = {v: k for k, v in vocabulary.items()}
        
    def predict_words(self, keypoints_sequence: List[Dict]) -> List[Dict]:
        
        words = []
        
        
        for i in range(0, len(keypoints_sequence), 30): 
            window = keypoints_sequence[i:i+30]
            
            if len(window) < 10:
                continue
            
           
            word = self._analyze_window(window)
            
            if word:
                words.append(word)
        
        return words
    
    def _analyze_window(self, window: List[Dict]) -> Dict:
        
        hands_detected = sum(1 for frame in window 
                           if any(frame.get('left_hand', [])) or any(frame.get('right_hand', [])))
        
        if hands_detected < 5:  
            return None
        
        
        avg_finger_count = self._get_avg_finger_count(window)
        
       
        if avg_finger_count >= 4:
            word = "hello"
        elif avg_finger_count >= 3:
            word = "thank you"
        elif avg_finger_count >= 2:
            word = "please"
        elif avg_finger_count >= 1:
            word = "help"
        else:
            word = "yes"
        
        return {
            "word": word,
            "confidence": 0.75 + np.random.random() * 0.2,  
            "start_frame": 0,
            "end_frame": len(window)
        }
    
    def _get_avg_finger_count(self, window: List[Dict]) -> float:
        
        counts = []
        for frame in window:
            
            if 'left_hand' in frame and len(frame['left_hand']) > 2:
                counts.append(frame['left_hand'][2])  
           
            if 'right_hand' in frame and len(frame['right_hand']) > 2:
                counts.append(frame['right_hand'][2])
        
        return np.mean(counts) if counts else 0.0


class SignLanguageSentencePredictor:
    
    
    def __init__(self, device='cpu'):
        self.model = PretrainedSignLanguageModel(device=device)
        self.buffer = []
        self.max_buffer_size = 300  
    def add_frame(self, keypoints: Dict):
       
        self.buffer.append(keypoints)
        
       
        if len(self.buffer) > self.max_buffer_size:
            self.buffer.pop(0)
    
    def predict(self) -> Dict:
        
        return self.model.predict_sentence(self.buffer)
    
    def clear_buffer(self):
        
        self.buffer = []
    
    def get_vocabulary(self) -> Dict:
      
        return self.model.vocabulary
    
    def get_vocabulary_size(self) -> int:
       
        return len(self.model.vocabulary)
