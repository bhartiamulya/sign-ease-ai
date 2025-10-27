import cv2
import numpy as np
from typing import Dict, List, Optional, Tuple

class OpenCVHandDetector:
   
    
    def __init__(self):
        
        self.hand_cascade = None
        self.face_cascade = None
        self.body_cascade = None
        
       
        try:
            self.hand_cascade = cv2.CascadeClassifier(
                cv2.data.haarcascades + 'haarcascade_hand.xml'
            )
        except:
            print("Hand cascade not available, using alternative method")
        
       
        try:
            self.face_cascade = cv2.CascadeClassifier(
                cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
            )
        except:
            print("Face cascade not available")
        
        
        self.bg_subtractor = cv2.createBackgroundSubtractorMOG2(
            history=500,
            varThreshold=16,
            detectShadows=True
        )
        
        
        self.lower_skin = np.array([0, 133, 77], dtype=np.uint8)
        self.upper_skin = np.array([255, 173, 127], dtype=np.uint8)
        
    def detect_hands_skin_color(self, frame):
        
        ycrcb = cv2.cvtColor(frame, cv2.COLOR_BGR2YCrCb)
        
        
        skin_mask = cv2.inRange(ycrcb, self.lower_skin, self.upper_skin)
        
        
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
        skin_mask = cv2.morphologyEx(skin_mask, cv2.MORPH_CLOSE, kernel)
        skin_mask = cv2.morphologyEx(skin_mask, cv2.MORPH_OPEN, kernel)
        
        
        skin_mask = cv2.GaussianBlur(skin_mask, (3, 3), 0)
        
        
        contours, _ = cv2.findContours(
            skin_mask, 
            cv2.RETR_EXTERNAL, 
            cv2.CHAIN_APPROX_SIMPLE
        )
        
        hands = []
        
        
        for contour in contours:
            area = cv2.contourArea(contour)
            
           
            if 1000 < area < 50000:
                
                x, y, w, h = cv2.boundingRect(contour)
                
                
                aspect_ratio = float(w) / h
                if 0.5 < aspect_ratio < 2.0:
                    hands.append({
                        'bbox': (x, y, w, h),
                        'contour': contour,
                        'area': area,
                        'center': (x + w//2, y + h//2)
                    })
        
        
        hands = sorted(hands, key=lambda x: x['area'], reverse=True)[:2]
        
        return hands, skin_mask
    
    def extract_hand_features(self, frame, hand_info):
        
        x, y, w, h = hand_info['bbox']
        contour = hand_info['contour']
        
        
        hand_roi = frame[y:y+h, x:x+w]
        
        
        hull = cv2.convexHull(contour, returnPoints=False)
        
        try:
            defects = cv2.convexityDefects(contour, hull)
        except:
            defects = None
        
       
        finger_count = 0
        finger_tips = []
        
        if defects is not None:
            for i in range(defects.shape[0]):
                s, e, f, d = defects[i, 0]
                start = tuple(contour[s][0])
                end = tuple(contour[e][0])
                far = tuple(contour[f][0])
                
                
                a = np.sqrt((end[0] - start[0])**2 + (end[1] - start[1])**2)
                b = np.sqrt((far[0] - start[0])**2 + (far[1] - start[1])**2)
                c = np.sqrt((end[0] - far[0])**2 + (end[1] - far[1])**2)
                
                angle = np.arccos((b**2 + c**2 - a**2) / (2*b*c))
                
               
                if angle <= np.pi/2:
                    finger_count += 1
                    finger_tips.append(start)
        
       
        M = cv2.moments(contour)
        if M["m00"] != 0:
            cx = int(M["m10"] / M["m00"])
            cy = int(M["m01"] / M["m00"])
            palm_center = (cx, cy)
        else:
            palm_center = hand_info['center']
        
        
        keypoints = {
            'palm_center': self._normalize_point(palm_center, frame.shape),
            'finger_count': finger_count,
            'finger_tips': [self._normalize_point(tip, frame.shape) for tip in finger_tips[:5]],
            'bbox': (x/frame.shape[1], y/frame.shape[0], w/frame.shape[1], h/frame.shape[0]),
            'area_ratio': hand_info['area'] / (frame.shape[0] * frame.shape[1])
        }
        
        return keypoints
    
    def _normalize_point(self, point, frame_shape):
        
        return (point[0] / frame_shape[1], point[1] / frame_shape[0])
    
    def extract_keypoints(self, frame):
        
        hands, skin_mask = self.detect_hands_skin_color(frame)
        
        
        left_hand = None
        right_hand = None
        
        if len(hands) > 0:
            
            hands_sorted = sorted(hands, key=lambda x: x['center'][0])
            
            if len(hands_sorted) >= 1:
                left_hand = self.extract_hand_features(frame, hands_sorted[0])
            
            if len(hands_sorted) >= 2:
                right_hand = self.extract_hand_features(frame, hands_sorted[1])
        
        
        keypoints = {
            'left_hand': self._hand_to_vector(left_hand) if left_hand else [0.0] * 27,
            'right_hand': self._hand_to_vector(right_hand) if right_hand else [0.0] * 27,
            'pose': [0.0] * 99,  
            'face': [0.0] * 33   
        }
        
        return keypoints, hands, skin_mask
    
    def _hand_to_vector(self, hand_features):
        
        if hand_features is None:
            return [0.0] * 27
        
        vector = []
        
        
        vector.extend(hand_features['palm_center'])
        
        
        vector.append(hand_features['finger_count'] / 5.0)  
        
        
        finger_tips = hand_features['finger_tips']
        for i in range(5):
            if i < len(finger_tips):
                vector.extend(finger_tips[i])
            else:
                vector.extend([0.0, 0.0])
        
       
        vector.extend(hand_features['bbox'])
        
        
        vector.append(hand_features['area_ratio'])
        
       
        while len(vector) < 27:
            vector.append(0.0)
        
        return vector[:27]
    
    def draw_hands(self, frame, hands, skin_mask=None):
        
        annotated_frame = frame.copy()
        
        for hand in hands:
            x, y, w, h = hand['bbox']
            
           
            cv2.rectangle(annotated_frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
            
           
            cv2.drawContours(annotated_frame, [hand['contour']], -1, (0, 255, 0), 2)
            
            
            cv2.circle(annotated_frame, hand['center'], 5, (0, 0, 255), -1)
        
       
        if skin_mask is not None:
            h, w = frame.shape[:2]
            small_mask = cv2.resize(skin_mask, (w//4, h//4))
            small_mask_colored = cv2.cvtColor(small_mask, cv2.COLOR_GRAY2BGR)
            annotated_frame[0:h//4, 0:w//4] = small_mask_colored
        
        return annotated_frame
    
    def close(self):
        
        pass


class KeypointBuffer:
   
    
    def __init__(self, max_size=60, window_size=30):
        
        self.buffer = []
        self.max_size = max_size
        self.window_size = window_size
    
    def add(self, keypoints):
        
        self.buffer.append(keypoints)
        
        
        if len(self.buffer) > self.max_size:
            self.buffer.pop(0)
    
    def get_window(self):
        
        if len(self.buffer) >= self.window_size:
            return self.buffer[-self.window_size:]
        return self.buffer
    
    def is_ready(self):
        
        return len(self.buffer) >= self.window_size
    
    def clear(self):
        
        self.buffer = []
    
    def get_all(self):
       
        return self.buffer
