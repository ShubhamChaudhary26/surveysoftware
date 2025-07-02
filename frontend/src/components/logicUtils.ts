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

export function resolveVariables(text: string, answers: Record<string, any>): string {
  return text.replace(/\{\{([^{}]+)\}\}/g, (_, key) => {
    const value = answers[key.trim()];
    if (Array.isArray(value)) {
      return value.join(", ");
    }
    return value ? String(value) : "";
  });
}

export function getDynamicChoices(question: Question, answers: Record<string, any>): (string | { value: string; label: string })[] {
  if (question.columnsFrom && question.type === "matrix") {
    const dynamicChoices = answers[question.columnsFrom];
    if (Array.isArray(dynamicChoices)) {
      return dynamicChoices;
    }
  }
  return question.choices?.map((choice) =>
    typeof choice === "string" ? { value: choice, label: choice } : choice
  ) || [];
}

export function isValidAnswer(question: Question, answer: any): boolean {
  if (!question.required) return true;

  switch (question.type) {
    case "radiogroup":
    case "MultipleChoiceOne":
      return !!answer && (typeof answer === "string" || (Array.isArray(answer) && answer.length > 0));
    case "checkbox":
      return Array.isArray(answer) && answer.length > 0;
    case "text":
    case "textarea":
    case "LongAnswer":
      return !!answer && String(answer).trim().length > 0;
    case "matrix":
      const columns = question.columnsFrom ? answer[question.columnsFrom] || [] : question.columns || ["Rating"];
      return (
        question.rows?.every((row) =>
          columns.every((col: string) => !!answer?.[row]?.[col] && String(answer[row][col]).trim().length > 0)
        ) || false
      );
    case "ranking":
      return Array.isArray(answer) && answer.length === (question.rankingOptions?.length || 0);
    case "constantSum":
      const total = (answer || []).reduce((sum: number, val: string) => sum + (parseInt(val) || 0), 0);
      return total === (question.constantSumTotal || 100);
    case "dragDrop":
      return (
        question.draggableItems?.every((item) =>
          Object.values(answer || {}).flat().includes(item)
        ) || false
      );
    default:
      return true;
  }
}

export function shouldShowQuestion(
  question: Question,
  answers: Record<string, any>,
  questions: Question[],
  currentIndex: number
): boolean {
  if (!question.visibleIf || (!question.visibleIf.question && !question.visibleIf.value)) {
    return true;
  }

  const { question: refQuestion, value, operator } = question.visibleIf;
  const refAnswer = answers[refQuestion];
  if (!refAnswer) return false;

  switch (operator) {
    case "equals":
      return Array.isArray(value)
        ? value.some((val) => refAnswer.includes(val) || refAnswer === val)
        : refAnswer === value || (Array.isArray(refAnswer) && refAnswer.includes(value));
    case "notEquals":
      return Array.isArray(value)
        ? !value.some((val) => refAnswer.includes(val) || refAnswer === val)
        : refAnswer !== value && !refAnswer.includes(value);
    case "contains":
      return Array.isArray(refAnswer) && Array.isArray(value)
        ? value.every((val) => refAnswer.includes(val))
        : Array.isArray(refAnswer) && refAnswer.includes(value);
    case "valueExists":
      return !!refAnswer && (Array.isArray(refAnswer) ? refAnswer.length > 0 : true);
    default:
      return false;
  }
}

export function getNextQuestion(
  currentQuestion: Question,
  answers: Record<string, any>,
  questions: Question[],
  currentIndex: number
): number {
  if (currentQuestion.goTo && answers[currentQuestion.name]) {
    const answer = String(answers[currentQuestion.name]).trim();
    const targetQuestionName = currentQuestion.goTo[answer] || currentQuestion.goTo[answer.toLowerCase()];
    if (targetQuestionName) {
      const targetIndex = questions.findIndex((q) => q.name === targetQuestionName);
      if (targetIndex >= 0 && shouldShowQuestion(questions[targetIndex], answers, questions, targetIndex)) {
        return targetIndex;
      }
    }
  }

  let nextIndex = currentIndex + 1;
  while (nextIndex < questions.length) {
    if (shouldShowQuestion(questions[nextIndex], answers, questions, nextIndex)) {
      return nextIndex;
    }
    nextIndex++;
  }
  return questions.length;
}