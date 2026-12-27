export type SproutType = 'leafy' | 'vine' | 'stalk';
export type CropCategory = 'sayur' | 'bumbu';

export interface GardenCropDefinition {
  id: string;
  name: string;
  category: CropCategory;
  sproutType: SproutType;
  accent: string;
  points: number;
  sellPrice: number;
  buyPrice: number;
  artKey: string;
  nutrients: string[];
  benefit: string;
  tip: string;
}

export type VegetableDefinition = GardenCropDefinition;

export interface QuizQuestion {
  question: string;
  options: [string, string, string];
  answerIndex: number;
  explanation: string;
}

export declare const GARDEN_CROPS: readonly GardenCropDefinition[];
export declare const VEGETABLES: readonly GardenCropDefinition[];
export declare const VEGETABLE_MAP: Record<string, GardenCropDefinition>;
export declare const QUIZ_QUESTIONS: readonly QuizQuestion[];
export declare function generatePlateMission(previousIds?: readonly string[]): string[];
