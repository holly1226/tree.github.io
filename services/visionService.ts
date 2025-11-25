import { FilesetResolver, FaceLandmarker, HandLandmarker } from '@mediapipe/tasks-vision';
import { VISION_BASE_URL } from '../constants';
import { Emotion, HandGesture } from '../types';

let faceLandmarker: FaceLandmarker | null = null;
let handLandmarker: HandLandmarker | null = null;

export const initializeVision = async () => {
  console.log("Initializing Vision Models...");
  try {
    const filesetResolver = await FilesetResolver.forVisionTasks(VISION_BASE_URL);

    faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
        delegate: "GPU"
      },
      outputFaceBlendshapes: true,
      runningMode: "VIDEO",
      numFaces: 1
    });

    handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
        delegate: "GPU"
      },
      runningMode: "VIDEO",
      numHands: 2
    });

    console.log("Vision Models Initialized Successfully");
    return { faceLandmarker, handLandmarker };
  } catch (error) {
    console.error("Failed to initialize vision models:", error);
    throw error;
  }
};

export const detectEmotion = (blendshapes: any[]): { emotion: Emotion; confidence: number } => {
  if (!blendshapes || blendshapes.length === 0) return { emotion: Emotion.NEUTRAL, confidence: 0 };

  const categories = blendshapes[0].categories;
  const getScore = (name: string) => categories.find((c: any) => c.categoryName === name)?.score || 0;

  const scores = {
    [Emotion.HAPPY]: (getScore('mouthSmileLeft') + getScore('mouthSmileRight')) / 2,
    [Emotion.SAD]: (getScore('mouthFrownLeft') + getScore('mouthFrownRight') + getScore('browInnerUp')) / 3,
    [Emotion.ANGRY]: (getScore('browDownLeft') + getScore('browDownRight')) / 2,
    [Emotion.SURPRISED]: (getScore('browInnerUp') + getScore('jawOpen')) / 2,
    [Emotion.NEUTRAL]: 0.1 // Baseline
  };

  let maxScore = 0;
  let detected = Emotion.NEUTRAL;

  Object.entries(scores).forEach(([emotion, score]) => {
    if (score > maxScore) {
      maxScore = score;
      detected = emotion as Emotion;
    }
  });

  // Lower threshold slightly to make it more responsive
  if (maxScore < 0.25) detected = Emotion.NEUTRAL;

  return { emotion: detected, confidence: maxScore };
};

export const detectGesture = (landmarks: any[]): HandGesture => {
  if (!landmarks || landmarks.length === 0) return HandGesture.NONE;

  const lm = landmarks[0]; // Primary hand
  
  // Tips: 4 (Thumb), 8 (Index), 12 (Middle), 16 (Ring), 20 (Pinky)
  // PIP joints (knuckles): 2, 6, 10, 14, 18
  
  const isExtended = (tip: number, pip: number) => lm[tip].y < lm[pip].y; // Assuming hand is upright

  // More robust Open/Closed check
  const indexOpen = isExtended(8, 6);
  const middleOpen = isExtended(12, 10);
  const ringOpen = isExtended(16, 14);
  const pinkyOpen = isExtended(20, 18);

  const openCount = [indexOpen, middleOpen, ringOpen, pinkyOpen].filter(Boolean).length;

  // Relaxed Open Palm: If 4 fingers are open, it's open palm regardless of thumb
  if (openCount >= 4) return HandGesture.OPEN_PALM;
  
  // Relaxed Fist: If 0 or 1 finger is open, it's a fist
  if (openCount <= 0) return HandGesture.FIST;
  
  // Two Finger Point
  if (indexOpen && middleOpen && !ringOpen && !pinkyOpen) return HandGesture.TWO_FINGER_POINT;
  
  // Pinch detection (Thumb tip close to Index tip)
  const pinchDist = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);
  if (pinchDist < 0.08) return HandGesture.PINCH; // Increased threshold slightly

  return HandGesture.NONE;
};

export const processVideoFrame = (video: HTMLVideoElement, timestamp: number) => {
  if (!faceLandmarker || !handLandmarker) return null;

  try {
    const faceResult = faceLandmarker.detectForVideo(video, timestamp);
    const handResult = handLandmarker.detectForVideo(video, timestamp);
    return { faceResult, handResult };
  } catch (e) {
    console.warn("Detection error:", e);
    return null;
  }
};