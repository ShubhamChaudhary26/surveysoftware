
export interface Question {
  type: "radiogroup" | "checkbox" | "text" | "textarea" | "matrix" | "ranking" | "constantSum" | "dragDrop" | "html" | "file";
  name: string;
  title: string;
  required?: boolean;
  choices?: string[];
  goTo?: { [key: string]: string };
  visibleIf?: { question: string; value: string; operator: "equals" | "notEquals" | "contains" | "valueExists" };
  rows?: string[];
  columns?: string[];
  columnsFrom?: string;
  rowsFrom?: string;
  cellType?: "radio" | "checkbox";
  carryForwardChoicesFrom?: string;
  rankingOptions?: string[];
  constantSumItems?: string[];
  constantSumTotal?: number;
  draggableItems?: string[];
  dropTargets?: string[];
  hasNone?: boolean;
  hasOther?: boolean;
  // File upload specific properties
  accept?: string; // e.g., "image/jpeg,image/png,video/mp4"
  maxSize?: number; // in bytes, e.g., 20MB = 20 * 1024 * 1024
}

export interface Survey {
  surveyId: string;
  title: string;
  description: string;
  questions: Question[];
}

export const resolveVariables = (text: string, answers: { [key: string]: any }): string => {
  return text.replace(/\{([^}]+)\}/g, (_, variable) => {
    const [qName, choice] = variable.split(":");
    const answer = answers[qName];
    if (!answer) return "N/A";
    if (choice) {
      if (Array.isArray(answer)) {
        return answer.some((a: any) => a?.value === choice || a?.otherText === choice) ? choice : "N/A";
      }
      return answer?.value === choice || answer?.otherText === choice ? choice : "N/A";
    }
    if (Array.isArray(answer)) {
      return answer.map((a: any) => a?.otherText || a?.value || "None").join(", ");
    }
    return answer?.otherText || answer?.value || answer || "N/A";
  });
};

export const getDynamicChoices = (question: Question, answers: { [key: string]: any }): string[] => {
  const refQuestionName = question.carryForwardChoicesFrom || question.columnsFrom || question.rowsFrom;
  if (!refQuestionName) return question.choices || question.columns || question.rows || [];
  const refAnswer = answers[refQuestionName];
  if (!refAnswer) return [];
  if (Array.isArray(refAnswer)) {
    return refAnswer.map((a: any) => a?.otherText || a?.value).filter(Boolean);
  }
  return [refAnswer?.otherText || refAnswer?.value].filter(Boolean);
};

export const isValidAnswer = (question: Question, answer: any): boolean => {
  if (!question.required) return true;

  if (question.type === "checkbox") {
    return Array.isArray(answer) && answer.length > 0 && (!answer.some((a: any) => a?.value === "Other") || answer.some((a: any) => a?.otherText?.trim()));
  }
  if (question.type === "radiogroup") {
    return !!answer?.value && (answer?.value !== "Other" || answer?.otherText?.trim());
  }
  if (question.type === "text" || question.type === "textarea") {
    return typeof answer === "string" && answer.trim().length > 0;
  }
  if (question.type === "matrix") {
    if (!answer) return false;
    const rows = question.rowsFrom ? getDynamicChoices({ ...question, type: "matrix", rows: undefined }, answer) : question.rows || [];
    if (question.cellType === "checkbox") {
      return rows.every((row) =>
        question.columns?.some((col) => Array.isArray(answer[`${question.name}-${row}-${col}`]) && answer[`${question.name}-${row}-${col}`].length > 0)
      );
    }
    return rows.every((row) => !!answer[`${question.name}-${row}`]);
  }
  if (question.type === "ranking") {
    return (
      !!answer &&
      Object.keys(answer).length === question.rankingOptions?.length &&
      Object.values(answer).every((rank: any) => typeof rank === "number" && rank >= 1)
    );
  }
  if (question.type === "constantSum") {
    return (
      !!answer &&
      Object.keys(answer).length === question.constantSumItems?.length &&
      Object.values(answer).every((val: any) => typeof val === "number" && val >= 0) &&
      Object.values(answer).reduce((sum: number, val: any) => sum + val, 0) === question.constantSumTotal
    );
  }
  if (question.type === "dragDrop") {
    return Array.isArray(answer) && answer.length > 0;
  }
  if (question.type === "file") {
    return (
      !!answer &&
      typeof answer === "string" &&
      answer.length > 0 &&
      answer.startsWith("data:") &&
      (answer.startsWith("data:image/jpeg") || answer.startsWith("data:image/png") || answer.startsWith("data:video/mp4"))
    );
  }
  return !!answer;
};

export const shouldShowQuestion = (
  question: Question,
  answers: { [key: string]: any },
  allQuestions: Question[],
  currentIndex: number
): boolean => {
  if (!question.visibleIf) return true;

  const { question: refQuestion, value: refValue, operator } = question.visibleIf;
  const refAnswer = answers[refQuestion];

  if (!refAnswer) return false;

  const refQuestionObj = allQuestions.find((q) => q.name === refQuestion);
  if (!refQuestionObj) return false;

  let answerValue: string | undefined;
  if (refQuestionObj.type === "radiogroup") {
    answerValue = refAnswer?.value === "Other" ? refAnswer?.otherText : refAnswer?.value;
  } else if (refQuestionObj.type === "checkbox") {
    if (Array.isArray(refAnswer)) {
      answerValue = refAnswer.some((a: any) => a?.value === "Other") ? refAnswer.find((a: any) => a?.value === "Other")?.otherText : refAnswer[0]?.value;
    }
  } else {
    answerValue = refAnswer;
  }

  if (operator === "valueExists") {
    return !!answerValue;
  }
  if (!answerValue) return false;

  if (operator === "equals") {
    return answerValue === refValue;
  }
  if (operator === "notEquals") {
    return answerValue !== refValue;
  }
  if (operator === "contains" && Array.isArray(refAnswer)) {
    return refAnswer.some((a: any) => (a?.value === "Other" ? a?.otherText : a?.value) === refValue);
  }
  return false;
};
