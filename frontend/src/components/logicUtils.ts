export interface Question {
  minLabel?: any;
  minValue?: any;
  maxLabel?: any;
  maxValue?: any;
  step?: string | number;
  type:
    | "radiogroup"
    | "checkbox"
    | "text"
    | "textarea"
    | "matrix"
    | "matrixrating"
    | "matrixtextbox"
    | "ranking"
    | "constantSum"
    | "dragDrop"
    | "html"
    | "file";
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
  cellType?: "radio" | "checkbox" | "text";
  carryForwardChoicesFrom?: string;
  rankingOptions?: string[];
  constantSumItems?: string[];
  constantSumTotal?: number;
  draggableItems?: string[];
  dropTargets?: string[];
  hasNone?: boolean;
  hasOther?: boolean;
  accept?: string;
  maxSize?: number;
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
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
    if (!answer) return "";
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

export const isValidAnswer = (question: Question, answers: { [key: string]: any }): boolean => {
  if (!question.required) return true;

  const answer = answers[question.name];

  if (question.type === "checkbox") {
    return Array.isArray(answer?.value) && answer.value.length > 0 && (!answer.value.some((a: any) => a?.value === "Other") || answer.value.some((a: any) => a?.otherText?.trim()));
  }
  if (question.type === "radiogroup" || question.type === "dropdown") {
    return !!answer?.value && (answer?.value !== "Other" || answer?.otherText?.trim());
  }
  if (question.type === "text" || question.type === "textarea") {
    return typeof answer?.value === "string" && answer.value.trim().length > 0;
  }
  if (question.type === "matrix" || question.type === "matrixrating") {
    if (!answer) return false;
    const rows = question.rowsFrom ? getDynamicChoices({ ...question, type: question.type, rows: undefined }, answers) : question.rows || [];
    if (question.cellType === "checkbox") {
      return rows.every((row) =>
        question.columns?.some((col) => Array.isArray(answers[`${question.name}-${row}-${col}`]?.value) && answers[`${question.name}-${row}-${col}`].value.length > 0)
      );
    }
    return rows.every((row) => !!answers[`${question.name}-${row}`]?.value || !!answers[`${question.name}-${row}`]);
  }
  if (question.type === "matrixtextbox") {
    if (!answer) return false;
    const rows = question.rowsFrom ? getDynamicChoices({ ...question, type: "matrixtextbox", rows: undefined }, answers) : question.rows || [];
    const columns = question.columnsFrom ? getDynamicChoices({ ...question, type: "matrixtextbox", columns: undefined }, answers) : question.columns || [];
    return rows.some((row) =>
      columns.some((col) => !!answers[`${question.name}-${row}-${col}`]?.trim())
    );
  }
  if (question.type === "ranking") {
    return (
      !!answer?.value &&
      Object.keys(answer.value).length === question.rankingOptions?.length &&
      Object.values(answer.value).every((rank: any) => typeof rank === "number" && rank >= 1)
    );
  }
  if (question.type === "constantSum") {
    return (
      !!answer?.value &&
      Object.keys(answer.value).length === question.constantSumItems?.length &&
      Object.values(answer.value).every((val: any) => typeof val === "number" && val >= 0) &&
      Object.values(answer.value).reduce((sum: number, val: any) => sum + val, 0) === question.constantSumTotal
    );
  }
  if (question.type === "dragDrop") {
    return typeof answer?.value === "string" && answer.value.trim().length > 0;
  }
  if (question.type === "file") {
    return (
      !!answer?.value &&
      typeof answer.value === "string" &&
      answer.value.length > 0 &&
      (answer.value.startsWith("data:image/jpeg") || answer.value.startsWith("data:image/png") || answer.value.startsWith("data:video/mp4"))
    );
  }
  return !!answer?.value;
};

export const shouldShowQuestion = (
  question: Question,
  answers: { [key: string]: any },
  allQuestions: Question[],
  currentIndex: number
): boolean => {
  if (!question.visibleIf) {
    console.log(`Question ${question.name} has no visibleIf, showing by default`);
    return true;
  }

  const { question: refQuestion, value: refValue, operator } = question.visibleIf;
  const refAnswer = answers[refQuestion];

  if (!refAnswer) {
    console.log(`No answer for refQuestion ${refQuestion} in question ${question.name}`);
    return false;
  }

  if (!allQuestions || !Array.isArray(allQuestions)) {
    console.warn(`Invalid allQuestions for visibleIf check on ${question.name}`);
    return false;
  }

  const refQuestionObj = allQuestions.find((q) => q.name === refQuestion);
  if (!refQuestionObj) {
    console.warn(`Reference question ${refQuestion} not found for ${question.name}`);
    return false;
  }

  let answerValue: string | undefined;
  if (refQuestionObj.type === "radiogroup" || refQuestionObj.type === "dropdown") {
    answerValue = refAnswer?.value === "Other" ? refAnswer?.otherText : refAnswer?.value;
  } else if (refQuestionObj.type === "checkbox") {
    if (Array.isArray(refAnswer)) {
      answerValue = refAnswer.some((a: any) => a?.value === "Other")
        ? refAnswer.find((a: any) => a?.value === "Other")?.otherText
        : refAnswer[0]?.value;
    }
  } else {
    answerValue = refAnswer?.value || refAnswer;
  }

  console.log(`Question ${question.name}: refQuestion=${refQuestion}, answerValue=${answerValue}, refValue=${refValue}, operator=${operator}`);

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