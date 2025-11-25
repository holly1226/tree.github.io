
import { Emotion, Season } from './types';

// Using a matching version for the WASM binary to ensure compatibility
export const VISION_BASE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.12/wasm";

// High-end Morandi / Nature Color Palettes (Muted, Healing)
export const COLOR_PALETTES: Record<Emotion, Record<string, string>> = {
  [Emotion.NEUTRAL]: {
    bg: '#2F4F4F', // Dark Slate Gray
    primary: '#8FBC8F', // Dark Sea Green
    accent: '#F5FFFA', // Mint Cream
    particles: '#E0FFFF'
  },
  [Emotion.HAPPY]: {
    bg: '#20B2AA', // Light Sea Green
    primary: '#FFD700', // Gold
    accent: '#FFFFE0', // Light Yellow
    particles: '#FFA500'
  },
  [Emotion.SAD]: {
    bg: '#191970', // Midnight Blue
    primary: '#4682B4', // Steel Blue
    accent: '#B0C4DE', // Light Steel Blue
    particles: '#ADD8E6'
  },
  [Emotion.ANGRY]: {
    bg: '#3E1414', // Deep Red-Brown
    primary: '#CD5C5C', // Indian Red
    accent: '#FFA07A', // Light Salmon
    particles: '#FF4500'
  },
  [Emotion.SURPRISED]: {
    bg: '#483D8B', // Dark Slate Blue
    primary: '#D8BFD8', // Thistle
    accent: '#E6E6FA', // Lavender
    particles: '#FF00FF'
  }
};

export const SEASON_COLORS: Record<Season, string[]> = {
  [Season.SPRING]: ['#FFB7B2', '#FF9AA2', '#E2F0CB', '#B5EAD7'], // Pastel Pink/Greens
  [Season.SUMMER]: ['#A3E635', '#4ADE80', '#10B981', '#059669'], // Lush Greens
  [Season.AUTUMN]: ['#FDBA74', '#FB923C', '#EA580C', '#9A3412'], // Muted Oranges
  [Season.WINTER]: ['#E0F2FE', '#BAE6FD', '#7DD3FC', '#38BDF8']  // Icy Blues
};

export const FLOWER_COLORS: Record<Season, string[]> = {
  [Season.SPRING]: ['#FFD1DC', '#FFB6C1', '#FF69B4'], 
  [Season.SUMMER]: ['#FFFACD', '#FAFAD2', '#FFFFE0'],
  [Season.AUTUMN]: ['#CD5C5C', '#8B0000', '#B22222'], 
  [Season.WINTER]: ['#F0FFFF', '#E0FFFF', '#B0E0E6'] 
};

export const FRUIT_COLORS = ['#FF6B6B', '#FFD93D', '#FF8E72', '#F94144'];
