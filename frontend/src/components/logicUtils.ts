export interface Question {
  imageUrl: any;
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
    | "file"
    | "dropdown"
    | "slider";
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
  carryForwardUnselectedFrom?: string;
  carryForwardSelectedFrom?: string;
  rankingOptions?: string[];
  constantSumItems?: string[];
  constantSumTotal?: number;
  draggableItems?: string[];
  dropTargets?: string[];
  hasNone?: boolean;
  hasOther?: boolean;
  accept?: string;
  maxSize?: number;
  minValue?: number;
  maxValue?: number;
  step?: number;
  minLabel?: string;
  maxLabel?: string;
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
}

export interface Survey {
  uniqueLinks: any;
  surveyId: string;
  title: string;
  description: string;
  questions: Question[];
}

export const getDynamicChoices = (question: Question, answers: { [key: string]: any }, questions: Question[]): string[] => {
  const refQuestionName = question.carryForwardChoicesFrom || question.carryForwardUnselectedFrom || question.carryForwardSelectedFrom || question.columnsFrom || question.rowsFrom;
  if (!refQuestionName) {
    return question.choices || question.columns || question.rows || [];
  }

  const refQuestion = questions.find((q) => q.name === refQuestionName);
  if (!refQuestion) {
    console.warn(`Reference question ${refQuestionName} not found`);
    return [];
  }

  let allChoices = refQuestion.choices?.slice() || [];
  if (refQuestion.hasOther && !allChoices.includes("Other")) {
    allChoices = [...allChoices, "Other"];
  }
  if (refQuestion.hasNone && !allChoices.includes("None of the Above")) {
    allChoices = [...allChoices, "None of the Above"];
  }

  // Handle rowsFrom or columnsFrom (carry forward selected choices)
  if (question.rowsFrom || question.columnsFrom) {
    const refAnswer = answers[refQuestionName];
    if (!refAnswer) {
      console.log(`No answer for ${refQuestionName} (rowsFrom/columnsFrom), returning []`);
      return [];
    }
    if (Array.isArray(refAnswer)) {
      return refAnswer.map((a: any) => a?.otherText || a?.value).filter(Boolean);
    }
    return [refAnswer?.otherText || refAnswer?.value].filter(Boolean);
  }

  // Handle carryForwardChoicesFrom (all choices)
  if (question.carryForwardChoicesFrom) {
    console.log(`Choices for ${refQuestionName} (carryForwardChoicesFrom):`, allChoices);
    return allChoices;
  }

  // Handle carryForwardUnselectedFrom (unselected choices)
  if (question.carryForwardUnselectedFrom) {
    const refAnswer = answers[refQuestionName];
    if (!refAnswer) {
      console.log(`No answer for ${refQuestionName} (carryForwardUnselectedFrom), returning all choices:`, allChoices);
      return allChoices;
    }
    if (refQuestion.type === "checkbox") {
      const selected = Array.isArray(refAnswer)
        ? refAnswer.map((a: any) => (a?.value === "Other" ? a?.otherText || "Other" : a?.value)).filter(Boolean)
        : [];
      const unselected = allChoices.filter((c) => !selected.includes(c));
      console.log(`Unselected choices for ${refQuestionName} (checkbox):`, unselected);
      return unselected;
    } else if (refQuestion.type === "radiogroup" || refQuestion.type === "dropdown") {
      const selected = refAnswer?.value === "Other" ? refAnswer?.otherText || "Other" : refAnswer?.value;
      const unselected = allChoices.filter((c) => c !== selected);
      console.log(`Unselected choices for ${refQuestionName} (${refQuestion.type}):`, unselected);
      return unselected;
    }
    console.warn(`Unsupported question type ${refQuestion.type} for carryForwardUnselectedFrom`);
    return [];
  }

  // Handle carryForwardSelectedFrom (selected choices)
  if (question.carryForwardSelectedFrom) {
    const refAnswer = answers[refQuestionName];
    if (!refAnswer) {
      console.log(`No answer for ${refQuestionName} (carryForwardSelectedFrom), returning []`);
      return [];
    }
    if (refQuestion.type === "checkbox") {
      const selected = Array.isArray(refAnswer)
        ? refAnswer.map((a: any) => (a?.value === "Other" ? a?.otherText || "Other" : a?.value)).filter(Boolean)
        : [];
      console.log(`Selected choices for ${refQuestionName} (checkbox):`, selected);
      return selected;
    } else if (refQuestion.type === "radiogroup" || refQuestion.type === "dropdown") {
      const selected = refAnswer?.value === "Other" ? refAnswer?.otherText || "Other" : refAnswer?.value;
      console.log(`Selected choices for ${refQuestionName} (${refQuestion.type}):`, selected ? [selected] : []);
      return selected ? [selected] : [];
    }
    console.warn(`Unsupported question type ${refQuestion.type} for carryForwardSelectedFrom`);
    return [];
  }

  console.warn(`No carryForward condition matched for ${question.name}`);
  return [];
};

export const resolveVariables = (
  text: string,
  answers: { [key: string]: any },
  questions: Question[],
  otherText: { [key: string]: string } = {}
): string => {
  if (!text) return "";

  return text.replace(/\{([^}]+)\}/g, (match, variable) => {
    const [qName, choice] = variable.split(":");
    const refQuestion = questions.find((q) => q.name === qName);
    if (!refQuestion) {
      console.warn(`Question ${qName} not found for variable ${match}`);
      return match;
    }

    const answer = answers[qName];

    // Handle {qname:selected} for carryForwardChoicesFrom, carryForwardUnselectedFrom, or carryForwardSelectedFrom
    if (
      choice === "selected" &&
      (refQuestion.carryForwardChoicesFrom || refQuestion.carryForwardUnselectedFrom || refQuestion.carryForwardSelectedFrom) &&
      ["radiogroup", "checkbox", "dropdown"].includes(refQuestion.type)
    ) {
      const carryForwardQuestionName = refQuestion.carryForwardChoicesFrom || refQuestion.carryForwardUnselectedFrom || refQuestion.carryForwardSelectedFrom;
      const carryForwardQuestion = questions.find((q) => q.name === carryForwardQuestionName);
      if (!carryForwardQuestion) {
        console.warn(`Reference question ${carryForwardQuestionName} not found for ${qName}`);
        return "[No response]";
      }
      const carryForwardAnswer = answers[carryForwardQuestionName];
      if (!carryForwardAnswer) {
        console.log(`No answer for ${carryForwardQuestionName}, returning [No response]`);
        return "[No response]";
      }
      let selectedChoices: string[] = [];
      if (carryForwardQuestion.type === "checkbox") {
        selectedChoices = (carryForwardAnswer || [])
          .map((a: any) => (a?.value === "Other" ? otherText[carryForwardQuestionName] || "Other" : a?.value))
          .filter(Boolean);
      } else if (carryForwardQuestion.type === "radiogroup" || carryForwardQuestion.type === "dropdown") {
        selectedChoices = carryForwardAnswer?.value
          ? [carryForwardAnswer.value === "Other" ? otherText[carryForwardQuestionName] || "Other" : carryForwardAnswer.value]
          : [];
      }
      console.log(`Resolving {${variable}} for ${qName}: selected choices =`, selectedChoices);
      return selectedChoices.join(", ") || "[No response]";
    }

    // Handle {qname:unselected}
    if (choice === "unselected" && ["radiogroup", "checkbox", "dropdown"].includes(refQuestion.type)) {
      const allChoices = getDynamicChoices(
        { ...refQuestion, carryForwardChoicesFrom: undefined, carryForwardUnselectedFrom: undefined, carryForwardSelectedFrom: undefined },
        answers,
        questions
      ).concat(refQuestion.hasOther ? ["Other"] : [], refQuestion.hasNone ? ["None of the Above"] : []);
      if (!answer) {
        console.log(`Unselected for ${qName}: all choices since no answer`, allChoices);
        return allChoices.join(", ") || "None";
      }
      if (refQuestion.type === "checkbox") {
        const selected = Array.isArray(answer)
          ? answer.map((a: any) => (a?.value === "Other" ? otherText[qName] || "Other" : a?.value)).filter(Boolean)
          : [];
        const unselected = allChoices.filter((c) => !selected.includes(c));
        console.log(`Unselected for ${qName} (checkbox):`, unselected);
        return unselected.join(", ") || "None";
      } else {
        const selected = answer?.value === "Other" ? otherText[qName] || "Other" : answer?.value;
        const unselected = allChoices.filter((c) => c !== selected);
        console.log(`Unselected for ${qName} (${refQuestion.type}):`, unselected);
        return unselected.join(", ") || "None";
      }
    }

    // Handle {qname:choice}
    if (choice) {
      if (choice === "Other" && refQuestion.hasOther) {
        console.log(`Returning otherText for ${qName}:`, otherText[qName]);
        return otherText[qName]?.trim() || "Other";
      }
      if (Array.isArray(answer)) {
        const isSelected = answer.some((a: any) => a?.value === choice || a?.otherText === choice);
        console.log(`Resolving {${variable}} for ${qName}: isSelected = ${isSelected}`);
        return isSelected ? choice : "";
      }
      const isSelected = answer?.value === choice || answer?.otherText === choice;
      console.log(`Resolving {${variable}} for ${qName}: isSelected = ${isSelected}`);
      return isSelected ? choice : "";
    }

    // Handle {qname}
    if (!answer) return "";
    if (Array.isArray(answer)) {
      return answer.map((a: any) => a?.otherText || a?.value || "").filter(Boolean).join(", ");
    }
    return answer?.otherText || answer?.value || answer?.toString() || "";
  });
};

export const isValidAnswer = (question: Question, answers: { [key: string]: any }): boolean => {
  if (!question.required) return true;
  const answer = answers[question.name];
  if (!answer) return false;

  if (question.type === "checkbox") {
    return Array.isArray(answer) && answer.length > 0;
  }
  if (question.type === "matrix" || question.type === "matrixrating" || question.type === "matrixtextbox") {
    return question.rows?.every((row) => answers[question.name]?.[row]);
  }
  if (question.type === "ranking") {
    return Array.isArray(answer) && answer.length === question.rankingOptions?.length;
  }
  if (question.type === "constantSum") {
    const sum = Object.values(answers[question.name] || {}).reduce((acc: number, val: any) => acc + Number(val || 0), 0);
    return sum === question.constantSumTotal;
  }
  if (question.type === "dragDrop") {
    return Object.keys(answers[question.name] || {}).length === question.draggableItems?.length;
  }
  return answer !== undefined && answer !== null && answer !== "";
};

export const getNextQuestion = (currentQuestion: Question, answers: { [key: string]: any }, questions: Question[]): string | null => {
  if (!currentQuestion.goTo) return null;

  const answer = answers[currentQuestion.name];
  if (!answer) return null;

  let selectedValue: string | null = null;
  if (Array.isArray(answer)) {
    selectedValue = answer.find((a: any) => currentQuestion.goTo![a?.value || a?.otherText])?.value || answer.find((a: any) => currentQuestion.goTo![a?.otherText])?.otherText;
  } else {
    selectedValue = answer?.value || answer?.otherText;
  }

  return currentQuestion.goTo[selectedValue || ""] || null;
};

export const isQuestionVisible = (question: Question, answers: { [key: string]: any }, questions: Question[]): boolean => {
  if (!question.visibleIf) return true;

  const { question: refQuestionName, value: refValue, operator } = question.visibleIf;
  const refQuestion = questions.find((q) => q.name === refQuestionName);
  if (!refQuestion) return false;

  const answer = answers[refQuestionName];
  if (!answer && operator !== "valueExists") return false;

  switch (operator) {
    case "equals":
      if (Array.isArray(answer)) {
        return answer.some((a: any) => a?.value === refValue || a?.otherText === refValue);
      }
      return answer?.value === refValue || answer?.otherText === refValue;
    case "notEquals":
      if (Array.isArray(answer)) {
        return !answer.some((a: any) => a?.value === refValue || a?.otherText === refValue);
      }
      return answer?.value !== refValue && answer?.otherText !== refValue;
    case "contains":
      if (Array.isArray(answer)) {
        return answer.some((a: any) => a?.value?.toString().toLowerCase().includes(refValue.toLowerCase()) || a?.otherText?.toLowerCase().includes(refValue.toLowerCase()));
      }
      return answer?.value?.toString().toLowerCase().includes(refValue.toLowerCase()) || answer?.otherText?.toLowerCase().includes(refValue.toLowerCase());
    case "valueExists":
      return !!answer;
    default:
      return false;
  }
};