
export enum Emotion {
  NEUTRAL = 'Neutral',
  HAPPY = 'Happy',
  SAD = 'Sad',
  ANGRY = 'Angry',
  SURPRISED = 'Surprised'
}

export enum Season {
  SPRING = 'Spring',
  SUMMER = 'Summer',
  AUTUMN = 'Autumn',
  WINTER = 'Winter'
}

export enum HandGesture {
  NONE = 'None',
  OPEN_PALM = 'Open Palm',
  PINCH = 'Pinch',
  FIST = 'Fist',
  TWO_FINGER_POINT = 'Two Finger Point'
}

export interface ForestState {
  emotion: Emotion;
  emotionConfidence: number;
  season: Season;
  health: number;
  dayTime: number; // 0 to 1 cycle
  windSpeed: number;
}

export interface HandInteraction {
  x: number;
  y: number;
  gesture: HandGesture;
  isActive: boolean;
}
