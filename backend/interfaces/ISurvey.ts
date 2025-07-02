export interface Question {
  type: string;
  name: string;
  title: string;
  required?: boolean;
  choices?: string[];
  goTo?: { [key: string]: string };
  visibleIf?: { question: string; value: string | number | boolean; operator: string };
  rows?: string[];
  columns?: string[];
  columnsFrom?: string;
  choicesPerCell?: string[];
  rankingOptions?: string[];
  constantSumItems?: string[];
  constantSumTotal?: number;
  draggableItems?: string[];
  dropTargets?: string[];
}

export interface Survey {
  surveyId: string;
  title: string;
  description: string;
  questions: Question[];
}