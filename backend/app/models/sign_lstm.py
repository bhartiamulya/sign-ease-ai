import torch
import torch.nn as nn
import numpy as np

class SignLanguageLSTM(nn.Module):
   
    
    def __init__(self, input_size=186, hidden_size=256, num_layers=2, num_classes=100, dropout=0.3):
        

        super(SignLanguageLSTM, self).__init__()
        
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        
        
        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0,
            bidirectional=True
        )
        
        
        self.attention = nn.Sequential(
            nn.Linear(hidden_size * 2, hidden_size),
            nn.Tanh(),
            nn.Linear(hidden_size, 1)
        )
        
        
        self.fc = nn.Sequential(
            nn.Linear(hidden_size * 2, hidden_size),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_size, num_classes)
        )
        
    def forward(self, x):
       
        lstm_out, _ = self.lstm(x)  
        attention_weights = torch.softmax(self.attention(lstm_out), dim=1)  
        context_vector = torch.sum(attention_weights * lstm_out, dim=1)  
        output = self.fc(context_vector)  
        
        return output
    
    def predict(self, x):
       
        self.eval()
        with torch.no_grad():
            output = self.forward(x)
            probabilities = torch.softmax(output, dim=1)
            confidence, predicted = torch.max(probabilities, 1)
            return predicted.item(), confidence.item()


class SignLanguagePredictor:
   
    
    def __init__(self, model_path=None, num_classes=100, device='cpu'):
       
        self.device = torch.device(device)
        self.model = SignLanguageLSTM(num_classes=num_classes).to(self.device)
        
        if model_path:
            self.load_model(model_path)
        
      
        self.sign_vocabulary = self._load_vocabulary()
        
    def load_model(self, model_path):
       
        try:
            self.model.load_state_dict(torch.load(model_path, map_location=self.device))
            self.model.eval()
            print(f"Model loaded successfully from {model_path}")
        except Exception as e:
            print(f"Error loading model: {e}")
    
    def _load_vocabulary(self):
        
        return [
            "hello", "thank you", "please", "sorry", "help",
            "yes", "no", "good", "bad", "water",
            "food", "eat", "drink", "sleep", "work",
            "home", "family", "friend", "love", "happy",
            "sad", "angry", "tired", "sick", "hurt",
            "want", "need", "have", "give", "take",
            "go", "come", "stop", "wait", "look",
            "listen", "speak", "read", "write", "learn",
            "teach", "understand", "know", "think", "remember",
            "forget", "like", "dislike", "agree", "disagree",
            
        ] + [f"sign_{i}" for i in range(50, 100)]  
    def preprocess_keypoints(self, keypoints_sequence):
        
       
        processed_frames = []
        
        for frame_keypoints in keypoints_sequence:
            
            frame_vector = []
            
           
            if 'left_hand' in frame_keypoints:
                frame_vector.extend(frame_keypoints['left_hand'])
            else:
                frame_vector.extend([0] * 27)  
                
            if 'right_hand' in frame_keypoints:
                frame_vector.extend(frame_keypoints['right_hand'])
            else:
                frame_vector.extend([0] * 27)
            
            
            if 'pose' in frame_keypoints:
                frame_vector.extend(frame_keypoints['pose'])
            else:
                frame_vector.extend([0] * 99)  
            
            
            if 'face' in frame_keypoints:
                frame_vector.extend(frame_keypoints['face'][:33])  
            else:
                frame_vector.extend([0] * 33)
            
            processed_frames.append(frame_vector)
        
        
        tensor = torch.FloatTensor(processed_frames).unsqueeze(0)  
        return tensor.to(self.device)
    
    def predict_sign(self, keypoints_sequence):
       
        if len(keypoints_sequence) == 0:
            return {
                "sign": "unknown",
                "confidence": 0.0,
                "text": "No sign detected"
            }
        
       
        input_tensor = self.preprocess_keypoints(keypoints_sequence)
        
       
        predicted_idx, confidence = self.model.predict(input_tensor)
        
        
        if predicted_idx < len(self.sign_vocabulary):
            sign_text = self.sign_vocabulary[predicted_idx]
        else:
            sign_text = "unknown"
        
        return {
            "sign": sign_text,
            "confidence": float(confidence),
            "text": sign_text.replace("_", " ").title()
        }
    
    def predict_continuous(self, keypoints_buffer, window_size=30, stride=10):
        

        predictions = []
        
        for i in range(0, len(keypoints_buffer) - window_size + 1, stride):
            window = keypoints_buffer[i:i + window_size]
            prediction = self.predict_sign(window)
            
            if prediction['confidence'] > 0.5: 
                predictions.append(prediction)
        
        return predictions
