export type AppStage = 'welcome' | 'setup' | 'interview' | 'feedback';

export type EngineMode = 'ai' | 'demo';

export interface InterviewProfile {
  role: string;
  experienceLevel: string;
  topics: string[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  totalQuestions: number;
  summaryLine: string;
}

export interface QATurn {
  id: string;
  questionNumber: number;
  question: string;
  focusArea: string;
  answer: string;
  durationSeconds?: number;
}

export interface AnswerSuggestion {
  questionAsked: string;
  yourFocus: string;
  betterApproach: string;
}

export interface CompetencyAssessment {
  communication: string;
  technicalUnderstanding: string;
  problemSolving: string;
}

export interface InterviewFeedback {
  overallSummary: string;
  competencies: CompetencyAssessment;
  strengths: string[];
  areasToImprove: string[];
  suggestions: AnswerSuggestion[];
}

export interface ParsedResume {
  fileName: string;
  pageCount: number;
  text: string;
  highlights: string[];
}
