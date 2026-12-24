export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface UserProfile {
  name: string;
  gender: string;
  bodyType: string;
  favoriteColors: string[];
  preferredStyles: string[];
  heightFit: string;
  defaultOccasion: string;
  skinTone?: string;
  skinUndertone?: 'Warm' | 'Cool' | 'Neutral';
  recommendedJewelryMetal?: 'Gold' | 'Silver' | 'Rose Gold';
  recommendedColors?: ColorSwatch[];
  neutralColors?: ColorSwatch[];
  accentColors?: ColorSwatch[];
  lessComplementaryColors?: ColorSwatch[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
  retryPrompt?: string;
}

export interface StylingPreferences {
  gender: string;
  stylePreference?: string;
  occasion: string;
  preferredColors: string[];
  seasonWeather: string;
  outfitType: string;
  bodyType: string;
  extraNotes: string;
  useWardrobeItems: boolean;
}

export interface OutfitPiece {
  name: string;
  category: 'top' | 'bottom' | 'footwear' | 'accessory' | 'outerwear' | 'dress';
  color: string;
  hex: string;
  description: string;
  materialOrFit?: string;
  material?: string;
  searchQuery?: string;
  specificCategory?: 'Earrings' | 'Necklace' | 'Bracelet' | 'Watch' | 'Rings' | 'Belt' | 'Handbag' | 'Sunglasses' | 'Scarf' | 'Outerwear' | 'Accessory';
}

export interface HairstyleOption {
  name: string;
  whyItWorks: string;
  stylingTip: string;
  maintenanceLevel: 'Easy' | 'Moderate' | 'High';
}

export interface OutfitRecommendation {
  id: string;
  title: string;
  vibeTag: string;
  occasion: string;
  gender?: string;
  stylePreference?: string;
  top: OutfitPiece;
  bottom: OutfitPiece;
  outerwear?: OutfitPiece;
  footwear: OutfitPiece;
  accessories: OutfitPiece[];
  colorPalette: ColorSwatch[];
  stylistExplanation: string;
  proStylingTips: string[];
  hairstyles?: HairstyleOption[];
  createdAt: string;
  isSaved?: boolean;
  fromWardrobe?: boolean;
}

export interface StyleRecommendations {
  contrastLevel: string;
  recommendedFabrics: string[];
  dos: string[];
  cautions: string[];
  explanation: string;
}

export interface SmartAccessoryItem {
  name: string;
  category: 'Earrings' | 'Necklace' | 'Watch' | 'Bracelet' | 'Rings' | 'Handbag' | 'Belt' | 'Sunglasses' | 'Scarf' | 'Other';
  description: string;
  metalOrColor: string;
}

export interface SkinToneAnalysisResult {
  skinToneCategory: string;
  undertone: 'Warm' | 'Cool' | 'Neutral';
  recommendedColors: ColorSwatch[];
  recommendedNeutrals: ColorSwatch[];
  accentColors: ColorSwatch[];
  lessComplementaryColors: ColorSwatch[];
  recommendedJewelryMetal: 'Gold' | 'Silver' | 'Rose Gold';
  disclaimer: string;
  styleRecommendations?: StyleRecommendations;
  outfitRecommendations?: OutfitRecommendation[];
  hairstyles?: HairstyleOption[];
  smartAccessories?: SmartAccessoryItem[];
}

export interface WardrobeItem {
  id: string;
  name: string;
  category: 'Top' | 'Bottom' | 'Shoes' | 'Accessory' | 'Outerwear' | 'Dress';
  color: string;
  hexColor: string;
  seasons: string[];
  notes?: string;
  imageUrl?: string;
  isFavorite?: boolean;
}

export interface ImageStylingResult {
  itemAnalysis: {
    detectedItem: string;
    category: string;
    primaryColor: string;
    styleVibe: string;
    formality: string;
  };
  outfitIdeas: {
    lookName: string;
    occasion: string;
    pairingPieces: string[];
    colorPalette: { name: string; hex: string }[];
    stylingAdvice: string;
  }[];
}

export type ActiveTab = 'home' | 'generator' | 'image-stylist' | 'skin-tone' | 'wardrobe' | 'saved' | 'profile';
