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

// interfaces/ISurvey.ts
export interface Survey {
  surveyId: string;
  title: string;
  description: string;
  status?: string;
  questions: {
    type: string;
    name: string;
    title: string;
    required?: boolean;
    choices?: string[];
    goTo?: { [key: string]: string };
    visibleIf?: {
      question: string;
      value: any;
      operator: string;
    };
    rows?: string[];
    columns?: string[];
    columnsFrom?: string;
    choicesPerCell?: string[];
    rankingOptions?: string[];
    constantSumItems?: string[];
    constantSumTotal?: number;
    draggableItems?: string[];
    dropTargets?: string[];
  }[];
  createdAt?: string;
}

export interface IQuestionResponse {
  question: {
    type: string;
    name: string;
    title: string;
    required?: boolean;
    choices?: string[];
    hasOther?: boolean;
    hasNone?: boolean;
    rows?: string[];
    columns?: string[];
    columnsFrom?: string;
    rowsFrom?: string;
    cellType?: string;
    carryForwardChoicesFrom?: string;
    rankingOptions?: string[];
    constantSumItems?: string[];
    constantSumTotal?: number;
    draggableItems?: string[];
    dropTargets?: string[];
    accept?: string;
    maxSize?: number;
    goTo?: { [key: string]: string };
    visibleIf?: { question: string; value: string; operator: string };
  };
  answer: {
    value?: string | string[] | { [key: string]: number | string };
    otherText?: string;
  };
}

export interface ISurveyResponse extends Document {
  surveyId: string;
  respondentId: string;
  responses: IQuestionResponse[];
  submittedAt?: Date;
}