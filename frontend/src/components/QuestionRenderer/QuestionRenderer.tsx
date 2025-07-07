"use client";

import React, { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { useParams, useRouter } from "next/navigation";

// Define interfaces
interface VisibleIf {
  question: string;
  value?: any;
  operator?: "equals" | "notEquals" | "contains" | "valueExists";
}

interface Question {
  type: string;
  name: string;
  title: string;
  description?: string;
  required?: boolean;
  choices?: string[];
  goTo?: { [key: string]: string };
  visibleIf?: VisibleIf;
  rows?: string[];
  columns?: string[];
  columnsFrom?: string;
  rowsFrom?: string;
  choicesPerCell?: string[];
  rankingOptions?: string[];
  constantSumItems?: string[];
  constantSumTotal?: number;
  draggableItems?: string[];
  dropTargets?: string[];
  cellType?: "radio" | "checkbox";
  hasOther?: boolean;
  carryForwardChoicesFrom?: string;
  allowFileUpload?: boolean;
  accept?: string;
  maxSize?: number;
  minValue?: number;
  maxValue?: number;
  step?: number;
  minLabel?: string;
  maxLabel?: string;
}

interface Survey {
  surveyId: string;
  title: string;
  description: string;
  questions: Question[];
}

interface Response {
  surveyId: string;
  respondentId: string;
  answers: { [key: string]: any };
  submittedAt: string;
}

interface SurveyRendererProps {
  surveyId?: string;
  previewSurvey?: Survey;
}

interface SurveyRendererRef {
  reset: () => void;
}

// Utility functions
const resolveVariables = (text: string, answers: { [key: string]: any }): string => {
  try {
    console.log("Resolving variables in text:", text, "with answers:", JSON.stringify(answers, null, 2));
    return text.replace(/\{([^}]+)\}/g, (_, key) => {
      const qName = key.trim();
      const answer = answers[qName];
      console.log(`Processing variable {${qName}}:`, answer);

      if (!answer) {
        console.log(`No answer for ${qName}, returning empty string`);
        return "";
      }

      if (Array.isArray(answer)) {
        const resolved = answer
          .map((item: any) => (typeof item === "object" && item ? item.otherText || item.value || item.filename || item : item))
          .filter(Boolean)
          .join(", ");
        console.log(`Resolved array for ${qName}:`, resolved);
        return resolved;
      }

      if (typeof answer === "object") {
        if (answer instanceof File) {
          console.log(`Resolved file for ${qName}:`, answer.name);
          return answer.name;
        }
        if (answer.filename) {
          console.log(`Resolved file for ${qName}:`, answer.filename);
          return answer.filename;
        }
        if (answer.otherText || answer.value) {
          console.log(`Resolved other/value for ${qName}:`, answer.otherText || answer.value);
          return answer.otherText || answer.value;
        }
        const matrixAnswers = Object.keys(answers)
          .filter((k) => k.startsWith(`${qName}-`))
          .map((k) => {
            const value = answers[k];
            const parts = k.split("-").slice(1);
            const row = parts[0];
            const col = parts[1] || "";
            if (Array.isArray(value)) return `${row}${col ? `/${col}` : ""}: ${value.join(", ")}`;
            return value ? `${row}${col ? `/${col}` : ""}: ${value}` : "";
          })
          .filter(Boolean);
        const resolvedMatrix = matrixAnswers.join(", ") || "";
        console.log(`Resolved matrix for ${qName}:`, resolvedMatrix);
        return resolvedMatrix;
      }

      const resolved = answer.toString();
      console.log(`Resolved simple value for ${qName}:`, resolved);
      return resolved;
    });
  } catch (error) {
    console.error("Error resolving variables:", error);
    return text;
  }
};

const getDynamicChoices = (question: Question, answers: { [key: string]: any }): string[] => {
  try {
    if (question.rowsFrom || question.columnsFrom || question.carryForwardChoicesFrom) {
      const sourceQuestionName = question.rowsFrom || question.columnsFrom || question.carryForwardChoicesFrom;
      const sourceAnswer = answers[sourceQuestionName];
      console.log(`Getting dynamic choices for ${question.name} from ${sourceQuestionName}:`, sourceAnswer);
      if (Array.isArray(sourceAnswer)) {
        const choices = sourceAnswer
          .filter((item: any) => typeof item === "string" || (item && typeof item === "object" && (item.value || item.filename || item.name)))
          .map((item: any) => (typeof item === "string" ? item : item.otherText || item.value || item.filename || item.name));
        const uniqueChoices = [...new Set(choices)];
        console.log(`Dynamic choices for ${question.name}:`, uniqueChoices);
        return uniqueChoices;
      }
      const choice = sourceAnswer && typeof sourceAnswer === "object" && (sourceAnswer.value || sourceAnswer.filename || sourceAnswer.name)
        ? [sourceAnswer.otherText || sourceAnswer.value || sourceAnswer.filename || sourceAnswer.name]
        : [];
      console.log(`Dynamic choice for ${question.name}:`, choice);
      return choice;
    }
    const choices = (
      question.choices ||
      question.rows ||
      question.columns ||
      question.choicesPerCell ||
      question.rankingOptions ||
      question.constantSumItems ||
      question.draggableItems ||
      question.dropTargets ||
      []
    ).map((item: any) => (typeof item === "string" ? item : item));
    const uniqueChoices = [...new Set(choices)];
    console.log(`Static choices for ${question.name}:`, uniqueChoices);
    return uniqueChoices;
  } catch (error) {
    console.error(`Error getting dynamic choices for ${question.name}:`, error);
    return [];
  }
};

const isValidAnswer = (question: Question, answers: { [key: string]: any }): boolean => {
  const answer = answers[question.name];
  console.log(`Validating answer for ${question.name}:`, answer);
  if (question.type === "checkbox") {
    return Array.isArray(answer) && answer.length > 0;
  }
  if (question.type === "radiogroup" || question.type === "dropdown") {
    return !!answer && typeof answer === "string";
  }
  if (question.type === "matrix") {
    const rows = question.rowsFrom ? getDynamicChoices({ ...question, type: "matrix" }, answers) : question.rows || [];
    return rows.some((row) =>
      Object.keys(answers).some((key) => {
        if (key.startsWith(`${question.name}-${row}`)) {
          const value = answers[key];
          return (question.cellType === "checkbox" || question.choicesPerCell)
            ? Array.isArray(value) && value.length > 0
            : !!value && typeof value === "string";
        }
        return false;
      })
    );
  }
  if (question.type === "matrixrating") {
    const rows = question.rowsFrom ? getDynamicChoices({ ...question, type: "matrixrating" }, answers) : question.rows || [];
    return rows.every((row) => !!answers[`${question.name}-${row}`]);
  }
  if (question.type === "matrixtextbox") {
    const rows = question.rowsFrom ? getDynamicChoices({ ...question, type: "matrixtextbox" }, answers) : question.rows || [];
    const columns = question.columnsFrom ? getDynamicChoices({ ...question, type: "matrixtextbox" }, answers) : question.columns || [];
    return rows.every((row) =>
      columns.some((col) => !!answers[`${question.name}-${row}-${col}`]?.trim())
    );
  }
  if (question.type === "text" || question.type === "textarea") {
    return typeof answer === "string" && answer.trim().length > 0;
  }
  if (question.allowFileUpload || question.type === "file") {
    return answer && (answer instanceof File || (typeof answer === "object" && answer.filename && answer.url));
  }
  if (question.type === "ranking") {
    return Object.values(answer || {}).every((val: any) => val >= 1);
  }
  if (question.type === "constantSum") {
    const total = Object.values(answer || {}).reduce((sum: number, val: any) => sum + (val || 0), 0);
    return total === (question.constantSumTotal || 0);
  }
  if (question.type === "dragDrop") {
    return Array.isArray(answer) && answer.length > 0;
  }
  if (question.type === "slider") {
    return typeof answer === "number" && answer >= (question.minValue || 0) && answer <= (question.maxValue || 100);
  }
  return !!answer;
};

const shouldShowQuestion = (
  question: Question,
  answers: { [key: string]: any },
  questions: Question[],
  index: number
): boolean => {
  if (!question.visibleIf) return true;
  const { question: qName, value, operator = "equals" } = question.visibleIf;
  const answer = answers[qName];
  console.log(`Checking visibility for ${question.name}, visibleIf:`, question.visibleIf, "answer:", answer);
  if (!answer) return false;

  const answerValue = Array.isArray(answer)
    ? answer.map((a: any) => (a && typeof a === "object" ? a.otherText || a.value || a.filename || a.name : a))
    : answer && typeof answer === "object"
    ? answer.otherText || answer.value || answer.filename || answer.name
    : answer;

  switch (operator) {
    case "equals":
      return answerValue === value || (Array.isArray(answerValue) && answerValue.includes(value));
    case "notEquals":
      return answerValue !== value && (!Array.isArray(answerValue) || !answerValue.includes(value));
    case "contains":
      return Array.isArray(answerValue) && answerValue.includes(value);
    case "valueExists":
      return !!answerValue;
    default:
      return true;
  }
};

const SurveyRenderer = forwardRef<SurveyRendererRef, SurveyRendererProps>(
  ({ surveyId: propSurveyId, previewSurvey }, ref) => {
    const params = useParams();
    const router = useRouter();
    const [survey, setSurvey] = useState<Survey | null>(previewSurvey || null);
    const [tempAnswers, setTempAnswers] = useState<{ [key: string]: any }>({});
    const [otherText, setOtherText] = useState<{ [key: string]: string }>({});
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
    const [respondentId] = useState<string>(() => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15)));
    const [responses, setResponses] = useState<Response[]>([]);

    const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

    useEffect(() => {
      console.log("previewSurvey:", JSON.stringify(previewSurvey, null, 2));
      const effectiveSurveyId = propSurveyId || (params.surveyId as string);
      if (!previewSurvey && effectiveSurveyId) {
        const storedSurvey = sessionStorage.getItem(`survey_${effectiveSurveyId}`);
        if (storedSurvey) {
          try {
            const parsedSurvey = JSON.parse(storedSurvey) as Survey;
            setSurvey(parsedSurvey);
            console.log("Parsed survey:", parsedSurvey);
          } catch (error) {
            console.error("Failed to parse survey from sessionStorage:", error);
            setSurvey(null);
            alert("Error loading survey. Please try again.");
          }
        } else {
          console.error("Survey not found in sessionStorage for surveyId:", effectiveSurveyId);
          setSurvey(null);
          alert("Survey not found. Please ensure it was created correctly.");
        }

        const fetchResponses = async () => {
          try {
            const response = await fetch(`${BACKEND_URL}/api/responses/${effectiveSurveyId}`, {
              method: "GET",
              headers: { "Content-Type": "application/json" },
            });
            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.error || "Failed to fetch responses");
            }
            const data = await response.json();
            console.log("Fetched responses:", data);
            setResponses(data);
          } catch (error: any) {
            console.error("Error fetching responses:", error.message);
          }
        };
        fetchResponses();
      }
    }, [propSurveyId, params.surveyId, previewSurvey]);

    useImperativeHandle(ref, () => ({
      reset: () => {
        setTempAnswers({});
        setOtherText({});
        setValidationErrors({});
        setIsSubmitted(false);
      },
    }));

    const saveAllAnswersToBackend = async () => {
      try {
        const effectiveSurveyId = propSurveyId || (params.surveyId as string);
        if (!effectiveSurveyId) {
          throw new Error("Survey ID is missing or undefined");
        }
        if (!survey) {
          throw new Error("No survey loaded");
        }

        const answers = { ...tempAnswers };
        console.log("Prepared answers for submission:", JSON.stringify(answers, null, 2));

        Object.keys(otherText).forEach((qName) => {
          const question = survey.questions.find((q) => q.name === qName);
          if (!question || !otherText[qName]?.trim()) return;

          if (question.type === "checkbox" && Array.isArray(tempAnswers[qName])) {
            answers[qName] = tempAnswers[qName].map((a: string) =>
              a === "Other" ? { value: "Other", otherText: otherText[qName] } : a
            );
          } else if ((question.type === "radiogroup" || question.type === "dropdown") && tempAnswers[qName] === "Other") {
            answers[qName] = { value: "Other", otherText: otherText[qName] };
          }
        });

        const formData = new FormData();
        formData.append("surveyId", effectiveSurveyId);
        formData.append("respondentId", respondentId);
        const nonFileAnswers: { [key: string]: any } = {};
        Object.entries(answers).forEach(([key, value]) => {
          if (value instanceof File) {
            formData.append(key, value);
          } else {
            nonFileAnswers[key] = value;
          }
        });
        formData.append("answers", JSON.stringify(nonFileAnswers));

        console.log("Sending data to backend:", {
          surveyId: effectiveSurveyId,
          respondentId,
          nonFileAnswers,
          files: Object.keys(answers).filter((k) => answers[k] instanceof File),
        });

        const response = await fetch(`${BACKEND_URL}/api/responses`, {
          method: "POST",
          body: formData,
          signal: AbortSignal.timeout(10000),
        });

        const responseData = await response.json().catch(() => ({}));
        console.log("Backend response:", JSON.stringify(responseData, null, 2));

        if (!response.ok) {
          console.error("Backend error:", {
            status: response.status,
            statusText: response.statusText,
            data: responseData,
          });
          throw new Error(responseData.error || responseData.details || `HTTP error ${response.status}: ${response.statusText}`);
        }

        setTempAnswers((prev) => {
          const updated = { ...prev };
          survey.questions.forEach((q) => {
            if ((q.allowFileUpload || q.type === "file") && responseData.response?.answers?.[q.name]) {
              updated[q.name] = responseData.response.answers[q.name];
            }
          });
          return updated;
        });

        const refreshResponses = await fetch(`${BACKEND_URL}/api/responses/${effectiveSurveyId}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        if (refreshResponses.ok) {
          const data = await refreshResponses.json();
          setResponses(data);
        }

        console.log("Successfully saved responses:", responseData);
        return true;
      } catch (error: any) {
        console.error("Submission error:", {
          message: error.message,
          stack: error.stack,
          payload: JSON.stringify({ surveyId: propSurveyId || params.surveyId, respondentId, answers: tempAnswers }, null, 2),
        });
        throw new Error(`Failed to submit survey: ${error.message}`);
      }
    };

    const handleTempAnswerChange = (questionName: string, value: any, isOther: boolean = false, isFile: boolean = false) => {
      const question = survey?.questions.find((q) => q.name === questionName.split("-")[0]);
      if (!question) {
        console.error("Question not found:", questionName);
        return;
      }

      setValidationErrors((prev) => ({ ...prev, [questionName]: "" }));

      if (isFile && (question.allowFileUpload || question.type === "file")) {
        if (question.maxSize && value.size > question.maxSize) {
          setValidationErrors((prev) => ({
            ...prev,
            [questionName]: `File size exceeds ${question.maxSize / 1024 / 1024}MB`,
          }));
          return;
        }
        setTempAnswers((prev) => {
          console.log(`File selected for ${questionName}:`, value.name);
          return { ...prev, [questionName]: value };
        });
      } else if (isOther) {
        setOtherText((prev) => {
          const updated = { ...prev, [questionName]: value };
          console.log(`Updated otherText for ${questionName}:`, updated);
          return updated;
        });
        if (question.type === "checkbox") {
          setTempAnswers((prev) => {
            const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
            const updated = current.some((c: any) => c === "Other" || (typeof c === "object" && c.value === "Other"))
              ? current.map((c: any) => (c === "Other" || (typeof c === "object" && c.value === "Other") ? "Other" : c))
              : [...current, "Other"];
            console.log(`Checkbox 'Other' for ${questionName}:`, updated);
            return { ...prev, [questionName]: updated };
          });
        } else if (question.type === "radiogroup" || question.type === "dropdown") {
          setTempAnswers((prev) => {
            console.log(`Radio/Dropdown 'Other' for ${questionName}:`, "Other");
            return { ...prev, [questionName]: "Other" };
          });
        }
      } else if (questionName.includes("-") && question.type === "matrix") {
        const [, row, col] = questionName.split("-");
        if (question.cellType === "checkbox" || question.choicesPerCell) {
          setTempAnswers((prev) => {
            const key = `${question.name}-${row}-${col}`;
            const current = Array.isArray(prev[key]) ? prev[key] : [];
            const updated = current.includes(value)
              ? current.filter((v: string) => v !== value)
              : [...current, value];
            console.log(`Matrix checkbox answer for ${key}:`, updated);
            return { ...prev, [key]: updated };
          });
        } else {
          setTempAnswers((prev) => {
            const key = `${question.name}-${row}`;
            console.log(`Matrix radio answer for ${key}:`, value);
            return { ...prev, [key]: value || null };
          });
        }
      } else if (questionName.includes("-") && question.type === "matrixtextbox") {
        setTempAnswers((prev) => {
          const newAnswers = { ...prev, [questionName]: value || "" };
          console.log("Updating matrixtextbox:", { key: questionName, value, newAnswers });
          return newAnswers;
        });
      } else if (questionName.includes("-") && question.type === "matrixrating") {
        setTempAnswers((prev) => {
          const newAnswers = { ...prev, [questionName]: value || null };
          console.log("Updating matrixrating:", { key: questionName, value, newAnswers });
          return newAnswers;
        });
      } else if (question.type === "checkbox") {
        setTempAnswers((prev) => {
          const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
          if (value === "None of the Above") {
            console.log(`Checkbox 'None of the Above' for ${questionName}:`, ["None of the Above"]);
            return { ...prev, [questionName]: ["None of the Above"] };
          }
          const updated = current.includes(value)
            ? current.filter((c: string) => c !== value && c !== "None of the Above")
            : [...current.filter((c: string) => c !== "None of the Above"), value];
          console.log(`Checkbox answer for ${questionName}:`, updated);
          return { ...prev, [questionName]: updated };
        });
        if (value !== "Other") {
          setOtherText((prev) => {
            const current = Array.isArray(tempAnswers[questionName]) ? tempAnswers[questionName] : [];
            if (!current.includes("Other")) {
              console.log(`Clearing otherText for ${questionName}`);
              return { ...prev, [questionName]: "" };
            }
            return prev;
          });
        }
      } else if (question.type === "radiogroup" || question.type === "dropdown") {
        setTempAnswers((prev) => {
          console.log(`Answer for ${questionName} (${question.type}):`, value);
          return { ...prev, [questionName]: value };
        });
        if (value !== "Other") {
          setOtherText((prev) => {
            console.log(`Clearing otherText for ${questionName}`);
            return { ...prev, [questionName]: "" };
          });
        }
      } else if (question.type === "text" || question.type === "textarea") {
        setTempAnswers((prev) => {
          console.log(`Answer for ${questionName} (${question.type}):`, value);
          return { ...prev, [questionName]: value };
        });
      } else if (question.type === "slider") {
        setTempAnswers((prev) => {
          const updatedValue = Number(value);
          console.log(`Answer for ${questionName} (${question.type}):`, updatedValue);
          return { ...prev, [questionName]: updatedValue };
        });
      } else if (question.type === "ranking") {
        setTempAnswers((prev) => {
          const rank = parseInt(value);
          if (rank >= 1) {
            console.log(`Ranking answer for ${questionName}:`, { ...prev[questionName], [value]: rank });
            return { ...prev, [questionName]: { ...prev[questionName], [value]: rank } };
          }
          return prev;
        });
      } else if (question.type === "constantSum") {
        setTempAnswers((prev) => {
          const val = parseInt(value);
          if (val >= 0) {
            console.log(`ConstantSum answer for ${questionName}:`, { ...prev[questionName], [value]: val });
            return { ...prev, [questionName]: { ...prev[questionName], [value]: val } };
          }
          return prev;
        });
      } else {
        setTempAnswers((prev) => {
          console.log(`Answer for ${questionName}:`, value);
          return { ...prev, [questionName]: value };
        });
      }
    };

    const handleQuestionSubmit = (question: Question) => {
      if (question.required && !isValidAnswer(question, tempAnswers)) {
        const errorMessage =
          question.type === "checkbox"
            ? Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].includes("Other") && !otherText[question.name]?.trim()
              ? "Please specify your answer for 'Other'."
              : "Please select at least one option."
            : question.type === "radiogroup" || question.type === "dropdown"
            ? tempAnswers[question.name] === "Other" && !otherText[question.name]?.trim()
              ? "Please specify your answer for 'Other'."
              : "Please select an option."
            : question.type === "matrix"
            ? "Please answer at least one row."
            : question.type === "matrixrating"
            ? "Please select a rating for each row."
            : question.type === "matrixtextbox"
            ? "Please fill in at least one cell."
            : question.type === "file" || question.allowFileUpload
            ? "Please select a valid file."
            : question.type === "slider"
            ? "Please select a value."
            : "Please provide a valid answer.";
        setValidationErrors((prev) => ({ ...prev, [question.name]: errorMessage }));
        console.log(`Validation error for ${question.name}:`, errorMessage);
        alert(`Please provide a valid answer for ${question.name}: ${errorMessage}`);
        return;
      }

      let finalAnswer: { [key: string]: any } = {};
      if (question.type === "matrixrating") {
        const rows = getRows(question);
        rows.forEach((row) => {
          const key = `${question.name}-${row}`;
          if (tempAnswers[key]) {
            finalAnswer[key] = tempAnswers[key];
          }
        });
      } else if (question.type === "matrix") {
        const rows = getRows(question);
        const columns = getColumns(question);
        rows.forEach((row) => {
          columns.forEach((col) => {
            const key = (question.cellType === "checkbox" || question.choicesPerCell)
              ? `${question.name}-${row}-${col}`
              : `${question.name}-${row}`;
            if (tempAnswers[key]) {
              finalAnswer[key] = tempAnswers[key];
            }
          });
        });
      } else if (question.type === "matrixtextbox") {
        const rows = getRows(question);
        const columns = getColumns(question);
        rows.forEach((row) => {
          columns.forEach((col) => {
            const key = `${question.name}-${row}-${col}`;
            if (tempAnswers[key]) {
              finalAnswer[key] = tempAnswers[key];
            }
          });
        });
      } else if (otherText[question.name]?.trim() && (question.type === "checkbox" || question.type === "radiogroup" || question.type === "dropdown")) {
        if (question.type === "checkbox" && Array.isArray(tempAnswers[question.name])) {
          finalAnswer[question.name] = tempAnswers[question.name].map((a: any) =>
            a === "Other" ? { value: "Other", otherText: otherText[question.name] } : a
          );
        } else if ((question.type === "radiogroup" || question.type === "dropdown") && tempAnswers[question.name] === "Other") {
          finalAnswer[question.name] = { value: "Other", otherText: otherText[question.name] };
        } else {
          finalAnswer[question.name] = tempAnswers[question.name];
        }
      } else {
        finalAnswer[question.name] = tempAnswers[question.name];
      }

      setTempAnswers((prev) => {
        const updated = { ...prev, ...finalAnswer };
        console.log(`Submitted answer for ${question.name}:`, JSON.stringify(updated, null, 2));
        return updated;
      });
    };

    const handleGlobalSubmit = async () => {
      if (!survey) {
        alert("No survey loaded. Please ensure the survey was created correctly.");
        console.error("Survey is null during submission");
        return;
      }

      const invalidQuestions: { name: string; error: string }[] = [];
      survey.questions.forEach((question) => {
        const isVisible = getVisibleQuestions(tempAnswers).some((q) => q.name === question.name);
        if (question.required && isVisible && !isValidAnswer(question, tempAnswers)) {
          let errorMessage = "";
          if (question.type === "checkbox") {
            if (Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].includes("Other") && !otherText[question.name]?.trim()) {
              errorMessage = "Please specify your answer for 'Other'.";
            } else if (!Array.isArray(tempAnswers[question.name]) || tempAnswers[question.name].length === 0) {
              errorMessage = "Please select at least one option.";
            }
          } else if (question.type === "radiogroup" || question.type === "dropdown") {
            if (tempAnswers[question.name] === "Other" && !otherText[question.name]?.trim()) {
              errorMessage = "Please specify your answer for 'Other'.";
            } else if (!tempAnswers[question.name]) {
              errorMessage = "Please select an option.";
            }
          } else if (question.type === "matrix") {
            const rows = getRows(question);
            console.log(`Checking matrix validation for ${question.name}, rows:`, rows, "tempAnswers:", tempAnswers);
            if (rows.every((row) => !Object.keys(tempAnswers).some((key) => key.startsWith(`${question.name}-${row}`) && tempAnswers[key]))) {
              errorMessage = "Please answer at least one row.";
            }
          } else if (question.type === "matrixrating") {
            const rows = getRows(question);
            if (rows.every((row) => !tempAnswers[`${question.name}-${row}`])) {
              errorMessage = "Please select a rating for each row.";
            }
          } else if (question.type === "matrixtextbox") {
            const rows = getRows(question);
            const columns = getColumns(question);
            if (
              rows.every((row) =>
                columns.every((col) => !tempAnswers[`${question.name}-${row}-${col}`]?.trim())
              )
            ) {
              errorMessage = "Please fill in at least one cell.";
            }
          } else if ((question.type === "file" || question.allowFileUpload) && !tempAnswers[question.name]) {
            errorMessage = "Please select a valid file.";
          } else if (question.type === "slider" && typeof tempAnswers[question.name] !== "number") {
            errorMessage = "Please select a value.";
          } else {
            errorMessage = "Please provide a valid answer.";
          }
          if (errorMessage) {
            invalidQuestions.push({ name: question.name, error: errorMessage });
            setValidationErrors((prev) => ({ ...prev, [question.name]: errorMessage }));
          }
        }
      });

      if (invalidQuestions.length > 0) {
        console.log("Validation errors:", invalidQuestions);
        alert(
          `Please fix the following errors:\n${invalidQuestions
            .map((q) => `${q.name}: ${q.error}`)
            .join("\n")}`
        );
        return;
      }

      try {
        await saveAllAnswersToBackend();
        setIsSubmitted(true);
        alert("Survey submitted successfully!");
      } catch (error: any) {
        alert(`Failed to submit survey: ${error.message}`);
        console.error("Submission failed:", error);
      }
    };

    const handleRestart = () => {
      setTempAnswers({});
      setOtherText({});
      setValidationErrors({});
      setIsSubmitted(false);
    };

    const handleBackToCreator = () => {
      const effectiveSurveyId = propSurveyId || (params.surveyId as string);
      if (effectiveSurveyId && survey) {
        const queryParams = new URLSearchParams({
          surveyId: effectiveSurveyId,
          title: survey.title || "Untitled Survey",
          description: survey.description || "No description provided",
        }).toString();
        router.push(`/surveycreator?${queryParams}`);
      } else {
        console.error("Survey ID or survey data not found");
        alert("Cannot return to Survey Builder: Survey ID or data missing");
      }
    };

    const renderQuestionText = (text: string) => {
      const resolvedText = resolveVariables(text, tempAnswers);
      console.log(`Rendering question text: ${text} -> ${resolvedText}`);
      return resolvedText;
    };

    const renderAnswer = (question: Question, answers: { [key: string]: any }): string => {
      console.log(`Rendering answer for ${question.name}, type: ${question.type}, answers:`, answers);
      if (question.type === "matrix") {
        const entries = Object.entries(answers)
          .filter(([key]) => key.startsWith(`${question.name}-`))
          .map(([key, value]) => {
            const [, row, col] = key.split("-");
            if (Array.isArray(value)) {
              return `${row}/${col}: ${value.join(", ")}`;
            }
            return `${row}/${col}: ${value}`;
          });
        console.log(`Matrix entries for ${question.name}:`, entries);
        return entries.length > 0 ? entries.join(", ") : "Not answered";
      }
      if (question.type === "matrixrating") {
        const entries = Object.entries(answers)
          .filter(([key]) => key.startsWith(`${question.name}-`))
          .map(([key, value]) => {
            const [, row] = key.split("-");
            return `${row}: ${value}`;
          });
        console.log(`Matrixrating entries for ${question.name}:`, entries);
        return entries.length > 0 ? entries.join(", ") : "Not answered";
      }
      if (question.type === "matrixtextbox") {
        const entries = Object.entries(answers)
          .filter(([key]) => key.startsWith(`${question.name}-`))
          .map(([key, value]) => {
            const [, row, column] = key.split("-");
            return `${row}/${column}: ${value}`;
          });
        console.log(`Matrixtextbox entries for ${question.name}:`, entries);
        return entries.length > 0 ? entries.join(", ") : "Not answered";
      }
      if (question.type === "ranking" || question.type === "constantSum") {
        const entries = Object.entries(answers || {});
        if (entries.length === 0) return "Not answered";
        return entries.map(([key, value]) => `${key}: ${value}`).join(", ");
      }
      if (question.type === "checkbox") {
        if (!Array.isArray(answers) || answers.length === 0) return "Not answered";
        return answers
          .map((a: any) => (typeof a === "object" && a.value === "Other" ? a.otherText || "Other" : a))
          .filter(Boolean)
          .join(", ");
      }
      if (question.type === "radiogroup" || question.type === "dropdown") {
        if (!answers) return "Not answered";
        return typeof answers === "object" && answers.value === "Other" ? answers.otherText || "Other" : answers;
      }
      if (question.type === "dragDrop") {
        if (!Array.isArray(answers) || answers.length === 0) return "Not answered";
        return answers.map((a: any) => a?.item || a || "None").join(", ");
      }
      if (question.type === "slider") {
        return answers ? answers.toString() : "Not answered";
      }
      if (question.type === "file" || question.allowFileUpload) {
        return answers instanceof File ? answers.name : answers?.filename || "Not answered";
      }
      return typeof answers === "string" ? answers : JSON.stringify(answers);
    };

    const getColumns = (question: Question): string[] => {
      let columns: string[] = [];
      if (question.type === "matrixrating") {
        const min = question.minValue ?? 1;
        const max = question.maxValue ?? 5;
        if (min !== undefined && max !== undefined) {
          columns = Array.from(
            { length: max - min + 1 },
            (_, i) => (min + i).toString()
          );
        }
      } else {
        columns = getDynamicChoices({ ...question, rows: undefined }, tempAnswers);
      }
      if (columns.length === 0) {
        console.warn(`No columns defined for ${question.name}, using default columns`);
        columns = question.type === "matrixrating" ? ["1", "2", "3", "4", "5"] : ["Column1", "Column2"];
      }
      console.log(`getColumns for ${question.name}:`, columns);
      return columns;
    };

    const getRows = (question: Question): string[] => {
      const rows = getDynamicChoices({ ...question, columns: undefined }, tempAnswers);
      if (rows.length === 0) {
        console.warn(`No rows defined for ${question.name}, using default rows`);
        return ["Row1"];
      }
      console.log(`getRows for ${question.name}:`, rows);
      return rows;
    };

    const getVisibleQuestions = (currentAnswers: { [key: string]: any }) => {
      if (!survey) return [];
      const visible: Question[] = [];
      let skipTo: string | null = null;

      survey.questions.forEach((question, index) => {
        if (skipTo && question.name !== skipTo && skipTo !== "last") {
          return;
        }

        if (shouldShowQuestion(question, currentAnswers, survey.questions, index)) {
          visible.push(question);

          const answer = currentAnswers[question.name];
          if (question.goTo && answer) {
            let answerValue: string | undefined;
            if (question.type === "radiogroup" || question.type === "dropdown") {
              answerValue = typeof answer === "object" && answer.value === "Other" ? answer.otherText || "Other" : answer;
            } else if (question.type === "checkbox" && Array.isArray(answer)) {
              answerValue = answer.includes("Other") ? otherText[question.name] || answer[0] : answer[0];
            } else if ((question.type === "file" || question.allowFileUpload) && answer) {
              answerValue = answer instanceof File ? answer.name : answer.filename;
            } else {
              answerValue = answer;
            }

            if (answerValue && question.goTo[answerValue]) {
              skipTo = question.goTo[answerValue];
            }
          }
        }
      });

      return visible;
    };

    if (!survey || survey.questions.length === 0) {
      return <div className="text-gray-500 text-center">No questions available. Please ensure the survey is loaded correctly.</div>;
    }

    if (isSubmitted) {
      const visibleQuestions = getVisibleQuestions(tempAnswers);
      return (
        <div className="p-4 max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-[var(--primary-color)] mb-4">{renderQuestionText(survey.title)}</h2>
          <p className="text-gray-600 mb-6">{renderQuestionText(survey.description)}</p>
          <div className="text-gray-500 mb-4 text-center">Thank you for completing the survey!</div>
          {visibleQuestions.map((question, index) => (
            <div key={question.name} className="mb-6 p-6 bg-white rounded-lg shadow-md">
              <h3 className="text-lg font-semibold text-[var(--primary-color)] mb-2">
                Q{index + 1}: {renderQuestionText(question.title)}
              </h3>
              <p className="text-gray-700">
                Answer: {renderAnswer(question, tempAnswers)}
              </p>
            </div>
          ))}
          <div className="mt-6">
            <h3 className="text-xl font-semibold text-[var(--primary-color)] mb-4">Previous Responses</h3>
            {responses.length > 0 ? (
              responses.map((response, idx) => (
                <div key={idx} className="mb-4 p-4 bg-gray-100 rounded-lg">
                  <p className="text-gray-700">
                    <strong>Respondent ID:</strong> {response.respondentId}
                  </p>
                  <p className="text-gray-700">
                    <strong>Submitted At:</strong> {new Date(response.submittedAt).toLocaleString()}
                  </p>
                  <p className="text-gray-700">
                    <strong>Answers:</strong>{" "}
                    {Object.keys(response.answers)
                      .map((key) => {
                        const question = survey.questions.find((q) => key.startsWith(q.name));
                        return `${key}: ${renderAnswer(question!, response.answers)}`;
                      })
                      .join(", ")}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-gray-500">No responses found for this survey.</p>
            )}
          </div>
          <div className="flex space-x-4 mt-4">
            <button
              onClick={handleRestart}
              className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
            >
              Restart Survey
            </button>
            {!previewSurvey && (
              <button
                onClick={handleBackToCreator}
                className="bg-gray-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
              >
                Back to Survey Builder
              </button>
            )}
          </div>
        </div>
      );
    }

    const visibleQuestions = getVisibleQuestions(tempAnswers);

    return (
      <div className="p-4 max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold text-[var(--primary-color)] mb-4">{renderQuestionText(survey.title)}</h2>
        <p className="text-gray-600 mb-6">{renderQuestionText(survey.description)}</p>
        {visibleQuestions.map((question, index) => {
          const questionNumber = `Q${index + 1}`;
          const columns = getColumns(question);
          const rows = getRows(question);
          const ratingScale = question.type === "matrixrating" 
            ? Array.from({ length: (question.maxValue || 5) - (question.minValue || 1) + 1 }, 
                (_, i) => (question.minValue || 1) + i
              ).map(String)
            : [];

          return (
            <div key={question.name} className="mb-6 p-6 bg-white rounded-lg shadow-md">
              <h3 className="text-lg font-semibold text-[var(--primary-color)] mb-2">
                {questionNumber}: {renderQuestionText(question.title)}
                {question.required && <span className="text-red-500 ml-1">*</span>}
              </h3>
              {validationErrors[question.name] && (
                <p className="text-red-500 text-sm mb-2">{validationErrors[question.name]}</p>
              )}
              {question.type === "dropdown" && (
                <div className="mt-4">
                  <select
                    name={question.name}
                    value={tempAnswers[question.name] || ""}
                    onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                    className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                  >
                    <option value="">Select an option</option>
                    {getDynamicChoices(question, tempAnswers).map((choice, choiceIndex) => (
                      <option key={`${question.name}-${choice}-${choiceIndex}`} value={choice}>
                        {choice}
                      </option>
                    ))}
                    {question.hasOther && <option value="Other">Other</option>}
                    {question.hasOther && question.carryForwardChoicesFrom && (
                      <option value="None of the Above">None of the Above</option>
                    )}
                  </select>
                  {question.hasOther && tempAnswers[question.name] === "Other" && (
                    <input
                      type="text"
                      value={otherText[question.name] || ""}
                      onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                      className="mt-2 w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                      placeholder="Please specify (required)"
                    />
                  )}
                </div>
              )}
              {question.type === "radiogroup" && (
                <div className="mt-4 space-y-3">
                  {getDynamicChoices(question, tempAnswers).map((choice, choiceIndex) => (
                    <div key={`${question.name}-${choice}-${choiceIndex}`} className="flex flex-col">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name={question.name}
                          value={choice}
                          checked={tempAnswers[question.name] === choice}
                          onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                          className="mr-2 h-4 w-4"
                        />
                        <span className="text-gray-700">{choice}</span>
                      </label>
                      {question.hasOther && choice === "Other" && tempAnswers[question.name] === "Other" && (
                        <input
                          type="text"
                          value={otherText[question.name] || ""}
                          onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                          className="mt-2 ml-6 w-3/4 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                          placeholder="Please specify (required)"
                        />
                      )}
                    </div>
                  ))}
                  {question.hasOther && (
                    <div className="flex flex-col">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name={question.name}
                          value="Other"
                          checked={tempAnswers[question.name] === "Other"}
                          onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                          className="mr-2 h-4 w-4"
                        />
                        <span className="text-gray-700">Other</span>
                      </label>
                      {question.hasOther && tempAnswers[question.name] === "Other" && (
                        <input
                          type="text"
                          value={otherText[question.name] || ""}
                          onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                          className="mt-2 ml-6 w-3/4 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                          placeholder="Please specify (required)"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
              {question.type === "checkbox" && (
                <div className="mt-4 space-y-3">
                  {getDynamicChoices(question, tempAnswers).map((choice, choiceIndex) => (
                    <div key={`${question.name}-${choice}-${choiceIndex}`} className="flex flex-col">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          name={question.name}
                          value={choice}
                          checked={Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].includes(choice)}
                          onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                          className="mr-2 h-4 w-4"
                        />
                        <span className="text-gray-700">{choice}</span>
                      </label>
                      {question.hasOther && choice === "Other" && Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].includes("Other") && (
                        <input
                          type="text"
                          value={otherText[question.name] || ""}
                          onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                          className="mt-2 ml-6 w-3/4 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                          placeholder="Please specify (required)"
                        />
                      )}
                    </div>
                  ))}
                  {question.hasOther && (
                    <div className="flex flex-col">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          name={question.name}
                          value="Other"
                          checked={Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].includes("Other")}
                          onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                          className="mr-2 h-4 w-4"
                        />
                        <span className="text-gray-700">Other</span>
                      </label>
                      {question.hasOther && Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].includes("Other") && (
                        <input
                          type="text"
                          value={otherText[question.name] || ""}
                          onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                          className="mt-2 ml-6 w-3/4 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                          placeholder="Please specify (required)"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
              {question.type === "text" && (
                <input
                  type="text"
                  value={tempAnswers[question.name] || ""}
                  onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                  className="mt-4 w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                />
              )}
              {question.type === "textarea" && (
                <textarea
                  value={tempAnswers[question.name] || ""}
                  onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                  className="mt-4 w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                  rows={4}
                />
              )}
              {question.type === "slider" && (
                <div className="mt-4">
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">{question.minLabel || question.minValue}</span>
                    <span className="text-gray-600">{question.maxLabel || question.maxValue}</span>
                  </div>
                  <input
                    type="range"
                    min={question.minValue || 0}
                    max={question.maxValue || 100}
                    step={question.step || 1}
                    value={tempAnswers[question.name] || question.minValue || 0}
                    onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="text-center mt-2 text-gray-700">
                    Selected: {tempAnswers[question.name] || question.minValue || 0}
                  </div>
                </div>
              )}
              {question.type === "matrix" && (
                <div className="mt-4 overflow-x-auto">
                  {rows.length > 0 && columns.length > 0 ? (
                    <table className="w-full border-collapse">
                      <thead>
                        <tr>
                          <th className="border p-2 bg-gray-100"></th>
                          {columns.map((col) => (
                            <th key={col} className="border p-2 bg-gray-100 text-center">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row}>
                            <td className="border p-2">{row}</td>
                            {columns.map((col) => {
                              const key = (question.cellType === "checkbox" || question.choicesPerCell)
                                ? `${question.name}-${row}-${col}`
                                : `${question.name}-${row}`;
                              const inputType = (question.cellType === "checkbox" || question.choicesPerCell) ? "checkbox" : "radio";
                              const checked = (question.cellType === "checkbox" || question.choicesPerCell)
                                ? Array.isArray(tempAnswers[key]) && tempAnswers[key].includes(col)
                                : tempAnswers[key] === col;
                              console.log(`Rendering matrix input for ${key}, type: ${inputType}, checked: ${checked}`);
                              return (
                                <td key={`${row}-${col}`} className="border p-2 text-center">
                                  <label className="block">
                                    <input
                                      type={inputType}
                                      name={key}
                                      value={col}
                                      checked={checked}
                                      onChange={(e) => handleTempAnswerChange(key, e.target.value)}
                                      className="h-4 w-4"
                                    />
                                  </label>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-red-500 text-sm">
                      Unable to display matrix: {rows.length === 0 ? "No rows available" : "No columns available"}.
                      Please answer the previous question to continue.
                    </p>
                  )}
                </div>
              )}
              {question.type === "matrixtextbox" && (
                <div className="mt-4 overflow-x-auto">
                  {rows.length > 0 && columns.length > 0 ? (
                    <table className="w-full border-collapse">
                      <thead>
                        <tr>
                          <th className="border p-2 bg-gray-100 font-semibold"></th>
                          {columns.map((column) => (
                            <th key={column} className="border p-2 bg-gray-100 font-semibold text-center">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row}>
                            <td className="border p-2 font-medium">{row}</td>
                            {columns.map((column) => (
                              <td key={`${question.name}-${row}-${column}`} className="border p-2">
                                <input
                                  type="text"
                                  value={tempAnswers[`${question.name}-${row}-${column}`] || ""}
                                  onChange={(e) => handleTempAnswerChange(`${question.name}-${row}-${column}`, e.target.value)}
                                  className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                                  placeholder="Enter your answer"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-red-500 text-sm">
                      Unable to display matrix textbox: {rows.length === 0 ? "No rows available" : "No columns available"}.
                      Please answer the previous question to continue.
                    </p>
                  )}
                </div>
              )}
              {question.type === "matrixrating" && (
                <div className="mt-4 overflow-x-auto">
                  {rows.length > 0 && columns.length > 0 ? (
                    <div>
                      <p className="text-sm text-gray-600 mb-2">
                        ({(question.minValue ?? 1)} = {question.minLabel || "Very Poor"}, 
                        {(question.maxValue ?? 5)} = {question.maxLabel || "Excellent"})
                      </p>
                      <table className="w-full border-collapse">
                        <thead>
                          <tr>
                            <th className="border p-2 bg-gray-100 font-semibold"></th>
                            {columns.map((column) => (
                              <th key={column} className="border p-2 bg-gray-100 font-semibold text-center">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row) => (
                            <tr key={row}>
                              <td className="border p-2 font-medium">{row}</td>
                              {columns.map((column) => (
                                <td key={`${question.name}-${row}-${column}`} className="border p-2 text-center">
                                  <label className="inline-flex items-center mr-2">
                                    <input
                                      type="radio"
                                      name={`${question.name}-${row}`}
                                      value={column}
                                      checked={tempAnswers[`${question.name}-${row}`] === column}
                                      onChange={(e) => handleTempAnswerChange(`${question.name}-${row}`, e.target.value)}
                                      className="h-4 w-4"
                                    />
                                  </label>
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-red-500 text-sm">
                      Unable to display matrix rating: {rows.length === 0 ? "No rows available" : "No columns available"}.
                      Please answer the previous question to continue.
                    </p>
                  )}
                </div>
              )}
              {question.type === "ranking" && (
                <div className="mt-4 space-y-3">
                  {getDynamicChoices(question, tempAnswers).map((option, optionIndex) => (
                    <div key={`${question.name}-${option}-${optionIndex}`} className="flex items-center">
                      <input
                        type="number"
                        min="1"
                        value={tempAnswers[question.name]?.[option] || ""}
                        onChange={(e) => handleTempAnswerChange(question.name, { [option]: e.target.value })}
                        className="w-16 p-2 border rounded-md mr-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                      />
                      <span className="text-gray-700">{option}</span>
                    </div>
                  ))}
                </div>
              )}
              {question.type === "constantSum" && (
                <div className="mt-4 space-y-3">
                  {getDynamicChoices(question, tempAnswers).map((item, itemIndex) => (
                    <div key={`${question.name}-${item}-${itemIndex}`} className="flex items-center">
                      <input
                        type="number"
                        min="0"
                        value={tempAnswers[question.name]?.[item] || ""}
                        onChange={(e) => handleTempAnswerChange(question.name, { [item]: e.target.value })}
                        className="w-16 p-2 border rounded-md mr-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                        placeholder="0"
                      />
                      <span className="text-gray-700">{item}</span>
                    </div>
                  ))}
                  <p className="text-sm text-gray-600">
                    Total: {Object.values(tempAnswers[question.name] || {}).reduce((sum: number, val: any) => sum + (parseInt(val) || 0), 0)} /{" "}
                    {question.constantSumTotal}
                  </p>
                </div>
              )}
              {question.type === "dragDrop" && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 font-medium">Draggable Items:</p>
                  <ul className="list-disc pl-5 mt-1">
                    {getDynamicChoices(question, tempAnswers).map((item, itemIndex) => (
                      <li key={`${question.name}-${item}-${itemIndex}`} className="text-gray-700">{item}</li>
                    ))}
                  </ul>
                  <p className="text-sm text-gray-600 font-medium mt-2">Drop Targets:</p>
                  <ul className="list-disc pl-5 mt-1">
                    {question.dropTargets?.map((target, targetIndex) => (
                      <li key={`${question.name}-${target}-${targetIndex}`} className="text-gray-700">{target}</li>
                    ))}
                  </ul>
                </div>
              )}
              {question.type === "html" && (
                <div className="mt-4" dangerouslySetInnerHTML={{ __html: renderQuestionText(question.title) }} />
              )}
              {(question.allowFileUpload || question.type === "file") && (
                <div className="mt-4">
                  <input
                    type="file"
                    accept={question.accept || "*/*"}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleTempAnswerChange(question.name, file, false, true);
                      }
                    }}
                    className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                  />
                  {question.maxSize && (
                    <p className="text-sm text-gray-600 mt-1">
                      Max file size: {question.maxSize / 1024 / 1024}MB
                    </p>
                  )}
                  {tempAnswers[question.name] instanceof File ? (
                    <p className="text-sm text-gray-600 mt-1">
                      Selected: {tempAnswers[question.name].name}
                    </p>
                  ) : tempAnswers[question.name]?.filename ? (
                    <p className="text-sm text-gray-600 mt-1">
                      Uploaded: {tempAnswers[question.name].filename}
                    </p>
                  ) : null}
                </div>
              )}
              <button
                onClick={() => handleQuestionSubmit(question)}
                className="mt-4 bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
              >
                Submit Question
              </button>
            </div>
          );
        })}
        <div className="mt-6">
          <h3 className="text-xl font-semibold text-[var(--primary-color)] mb-4">Previous Responses</h3>
          {responses.length > 0 ? (
            responses.map((response, idx) => (
              <div key={idx} className="mb-4 p-4 bg-gray-100 rounded-lg">
                <p className="text-gray-700">
                  <strong>Respondent ID:</strong> {response.respondentId}
                </p>
                <p className="text-gray-700">
                  <strong>Submitted At:</strong> {new Date(response.submittedAt).toLocaleString()}
                </p>
                <p className="text-gray-700">
                  <strong>Answers:</strong>{" "}
                  {Object.keys(response.answers)
                    .map((key) => {
                      const question = survey.questions.find((q) => key.startsWith(q.name));
                      return `${key}: ${renderAnswer(question!, response.answers)}`;
                    })
                    .join(", ")}
                </p>
              </div>
            ))
          ) : (
            <p className="text-gray-500">No responses found for this survey.</p>
          )}
        </div>
        <div className="flex space-x-4 mt-4">
          <button
            onClick={handleGlobalSubmit}
            className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
          >
            Submit Survey
          </button>
          <button
            onClick={handleRestart}
            className="bg-gray-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
          >
            Restart Survey
          </button>
          {!previewSurvey && (
            <button
              onClick={handleBackToCreator}
              className="bg-gray-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
            >
              Back to Survey Builder
            </button>
          )}
        </div>
      </div>
    );
  }
);

SurveyRenderer.displayName = "SurveyRenderer";

export default SurveyRenderer;