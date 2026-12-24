export type SproutType = 'leafy' | 'vine' | 'stalk';

export interface VegetableDefinition {
  id: string;
  name: string;
  sproutType: SproutType;
  accent: string;
  points: number;
  nutrients: string[];
  benefit: string;
  tip: string;
}

export interface QuizQuestion {
  question: string;
  options: [string, string, string];
  answerIndex: number;
  explanation: string;
}

export declare const VEGETABLES: readonly VegetableDefinition[];
export declare const VEGETABLE_MAP: Record<string, VegetableDefinition>;
export declare const QUIZ_QUESTIONS: readonly QuizQuestion[];
export declare function generatePlateMission(previousIds?: readonly string[]): string[];
