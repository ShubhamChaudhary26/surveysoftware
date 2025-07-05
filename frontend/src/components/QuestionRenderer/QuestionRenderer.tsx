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
  accept?: string; // For file type, e.g., "image/*,.pdf"
  maxSize?: number; // For file type, max size in bytes
}

interface Survey {
  surveyId: string;
  title: string;
  description: string;
  questions: Question[];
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
        if (answer.filename) {
          console.log(`Resolved file for ${qName}:`, answer.filename);
          return answer.filename; // File upload
        }
        if (answer.otherText || answer.value) {
          console.log(`Resolved other/value for ${qName}:`, answer.otherText || answer.value);
          return answer.otherText || answer.value;
        }
        const matrixAnswers = Object.keys(answers)
          .filter((k) => k.startsWith(`${qName}-`))
          .map((k) => {
            const value = answers[k];
            const row = k.split("-")[1];
            if (Array.isArray(value)) return `${row}: ${value.join(", ")}`;
            return value ? `${row}: ${value}` : "";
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
          .filter((item: any) => typeof item === "string" || (item && typeof item === "object" && (item.value || item.filename)))
          .map((item: any) => (typeof item === "string" ? item : item.otherText || item.value || item.filename));
        const uniqueChoices = [...new Set(choices)];
        console.log(`Dynamic choices for ${question.name}:`, uniqueChoices);
        return uniqueChoices;
      }
      const choice = sourceAnswer && typeof sourceAnswer === "object" && (sourceAnswer.value || sourceAnswer.filename)
        ? [sourceAnswer.otherText || sourceAnswer.value || sourceAnswer.filename]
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
  if (question.type === "radiogroup") {
    return !!answer;
  }
  if (question.type === "matrix") {
    const rows = question.rowsFrom ? getDynamicChoices({ ...question, type: "matrix" }, answers) : question.rows || [];
    return rows.some((row) =>
      Object.keys(answers).some((key) => {
        if (key.startsWith(`${question.name}-${row}`)) {
          const value = answers[key];
          return (question.cellType === "checkbox" || question.choicesPerCell)
            ? Array.isArray(value) && value.length > 0
            : !!value;
        }
        return false;
      })
    );
  }
  if (question.type === "text" || question.type === "textarea") {
    return typeof answer === "string" && answer.trim().length > 0;
  }
  if (question.type === "file") {
    return answer && typeof answer === "object" && answer.filename && answer.url;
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
    ? answer.map((a: any) => (a && typeof a === "object" ? a.otherText || a.value || a.filename : a))
    : answer && typeof answer === "object"
    ? answer.otherText || answer.value || answer.filename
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

    const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

    useEffect(() => {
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

    const uploadFile = async (file: File, questionName: string): Promise<{ filename: string; url: string } | null> => {
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("questionName", questionName);
        formData.append("respondentId", respondentId);

        const response = await fetch(`${BACKEND_URL}/api/upload`, {
          method: "POST",
          body: formData,
          signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) {
          const text = await response.text();
          throw new Error(`HTTP error ${response.status}: ${text}`);
        }

        const responseData = await response.json();
        console.log(`File uploaded for ${questionName}:`, responseData);
        return { filename: file.name, url: responseData.url };
      } catch (error: any) {
        console.error(`Error uploading file for ${questionName}:`, error);
        setValidationErrors((prev) => ({ ...prev, [questionName]: `File upload failed: ${error.message}` }));
        return null;
      }
    };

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
        Object.keys(otherText).forEach((qName) => {
          const question = survey.questions.find((q) => q.name === qName);
          if (!question || !otherText[qName]?.trim()) return;

          if (question.type === "checkbox" && Array.isArray(tempAnswers[qName])) {
            answers[qName] = tempAnswers[qName].map((a: string) =>
              a === "Other" ? otherText[qName] : a
            );
          } else if (question.type === "radiogroup" && tempAnswers[qName] === "Other") {
            answers[qName] = otherText[qName];
          }
        });

        const cleanedAnswers = Object.fromEntries(
          Object.entries(answers).filter(([_, value]) => value !== null && value !== undefined && (!Array.isArray(value) || value.length > 0))
        );

        const payload = {
          surveyId: effectiveSurveyId,
          respondentId,
          answers: cleanedAnswers,
          submittedAt: new Date().toISOString(),
        };

        console.log("Sending answers to backend:", JSON.stringify(payload, null, 2));
        const response = await fetch(`${BACKEND_URL}/api/responses`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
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

        console.log("Successfully saved responses:", cleanedAnswers);
        return true;
      } catch (error: any) {
        console.error("Submission error:", {
          message: error.message,
          stack: error.stack,
          payload: JSON.stringify({ surveyId: propSurveyId || params.surveyId, respondentId, answers: tempAnswers }, null, 2)
        });
        throw new Error(`Failed to submit survey: ${error.message}`);
      }
    };

    const handleTempAnswerChange = (questionName: string, value: any, isOther: boolean = false) => {
      const question = survey?.questions.find((q) => q.name === questionName.split("-")[0]);
      if (!question) {
        console.error("Question not found:", questionName);
        return;
      }

      setValidationErrors((prev) => ({ ...prev, [questionName]: "" }));

      if (isOther) {
        setOtherText((prev) => {
          const updated = { ...prev, [questionName]: value };
          console.log(`Updated otherText for ${questionName}:`, updated);
          return updated;
        });
        if (question.type === "checkbox") {
          setTempAnswers((prev) => {
            const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
            const updated = current.includes("Other")
              ? current.map((c: string) => (c === "Other" ? "Other" : c))
              : [...current, "Other"];
            console.log(`Checkbox 'Other' for ${questionName}:`, updated);
            return { ...prev, [questionName]: updated };
          });
        } else if (question.type === "radiogroup") {
          setTempAnswers((prev) => {
            console.log(`Radio 'Other' for ${questionName}:`, value);
            return { ...prev, [questionName]: "Other" };
          });
        }
      } else if (question.type === "file" && value instanceof File) {
        if (question.maxSize && value.size > question.maxSize) {
          setValidationErrors((prev) => ({
            ...prev,
            [questionName]: `File size exceeds ${question.maxSize / 1024 / 1024}MB`,
          }));
          return;
        }
        uploadFile(value, questionName).then((fileData) => {
          if (fileData) {
            setTempAnswers((prev) => {
              console.log(`File answer for ${questionName}:`, fileData);
              return { ...prev, [questionName]: fileData };
            });
          }
        });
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
      } else if (question.type === "checkbox") {
        setTempAnswers((prev) => {
          const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
          if (value === "None of the above") {
            console.log(`Checkbox 'None of the above' for ${questionName}:`, [value]);
            return { ...prev, [questionName]: [value] };
          }
          const updated = current.includes(value)
            ? current.filter((c: string) => c !== value && c !== "None of the above")
            : [...current.filter((c: string) => c !== "None of the above"), value];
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
      } else if (question.type === "radiogroup") {
        setTempAnswers((prev) => {
          console.log(`Radio answer for ${questionName}:`, value);
          return { ...prev, [questionName]: value };
        });
        if (value !== "Other") {
          setOtherText((prev) => {
            console.log(`Clearing otherText for ${questionName}`);
            return { ...prev, [questionName]: "" };
          });
        }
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
          question.type === "checkbox" || question.type === "radiogroup"
            ? tempAnswers[question.name]?.includes("Other") && !otherText[question.name]?.trim()
              ? "Please specify your answer for 'Other'."
              : "Please select at least one option."
            : question.type === "matrix"
            ? "Please answer at least one row."
            : question.type === "file"
            ? "Please upload a valid file."
            : "Please provide a valid answer.";
        setValidationErrors((prev) => ({ ...prev, [question.name]: errorMessage }));
        console.log(`Validation error for ${question.name}:`, errorMessage);
        alert(`Please provide a valid answer for ${question.name}: ${errorMessage}`);
        return;
      }

      let finalAnswer = tempAnswers[question.name];
      if (otherText[question.name]?.trim() && (question.type === "checkbox" || question.type === "radiogroup")) {
        if (question.type === "checkbox" && Array.isArray(tempAnswers[question.name])) {
          finalAnswer = tempAnswers[question.name].map((a: string) =>
            a === "Other" ? otherText[question.name] : a
          );
        } else if (question.type === "radiogroup" && tempAnswers[question.name] === "Other") {
          finalAnswer = otherText[question.name];
        }
      }

      setTempAnswers((prev) => {
        const updated = { ...prev, [question.name]: finalAnswer };
        console.log(`Submitted answer for ${question.name}:`, updated);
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
          if ((question.type === "radiogroup" || question.type === "checkbox") && tempAnswers[question.name]?.includes("Other") && !otherText[question.name]?.trim()) {
            errorMessage = "Please specify your answer for 'Other'.";
          } else if (question.type === "checkbox" && (!Array.isArray(tempAnswers[question.name]) || tempAnswers[question.name].length === 0)) {
            errorMessage = "Please select at least one option.";
          } else if (question.type === "radiogroup" && !tempAnswers[question.name]) {
            errorMessage = "Please select an option.";
          } else if (question.type === "matrix") {
            const rows = getRows(question);
            console.log(`Checking matrix validation for ${question.name}, rows:`, rows, "tempAnswers:", tempAnswers);
            if (rows.every((row) => !Object.keys(tempAnswers).some((key) => key.startsWith(`${question.name}-${row}`) && tempAnswers[key]))) {
              errorMessage = "Please answer at least one row.";
            }
          } else if (question.type === "file") {
            errorMessage = "Please upload a valid file.";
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

    const getColumns = (question: Question): string[] => {
      return getDynamicChoices({ ...question, rows: undefined }, tempAnswers);
    };

    const getRows = (question: Question): string[] => {
      return getDynamicChoices({ ...question, columns: undefined }, tempAnswers);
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
            if (question.type === "radiogroup") {
              answerValue = answer === "Other" ? otherText[question.name] || "Other" : answer;
            } else if (question.type === "checkbox" && Array.isArray(answer)) {
              answerValue = answer.includes("Other") ? otherText[question.name] || "Other" : answer[0];
            } else if (question.type === "file" && answer && answer.filename) {
              answerValue = answer.filename;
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
            </div>
          ))}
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
      <div className="p-4 max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold text-[var(--primary-color)] mb-4">{renderQuestionText(survey.title)}</h2>
        <p className="text-gray-600 mb-6">{renderQuestionText(survey.description)}</p>
        {visibleQuestions.map((question, index) => {
          const questionNumber = `Q${index + 1}`;
          const columns = getColumns(question);
          const rows = getRows(question);

          return (
            <div key={question.name} className="mb-6 p-6 bg-white rounded-lg shadow-md">
              <h3 className="text-lg font-semibold text-[var(--primary-color)] mb-2">
                {questionNumber}: {renderQuestionText(question.title)}
                {question.required && <span className="text-red-500 ml-1">*</span>}
              </h3>
              {validationErrors[question.name] && (
                <p className="text-red-500 text-sm mb-2">{validationErrors[question.name]}</p>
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
                      {choice === "Other" && question.hasOther && tempAnswers[question.name] === "Other" && (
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
                      {choice === "Other" && question.hasOther && Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].includes("Other") && (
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
              {question.type === "file" && (
                <div className="mt-4">
                  <input
                    type="file"
                    accept={question.accept || "*/*"}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleTempAnswerChange(question.name, file);
                      }
                    }}
                    className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                  />
                  {question.maxSize && (
                    <p className="text-sm text-gray-600 mt-1">
                      Max file size: {question.maxSize / 1024 / 1024}MB
                    </p>
                  )}
                  {tempAnswers[question.name]?.filename && (
                    <p className="text-sm text-gray-600 mt-1">
                      Uploaded: {tempAnswers[question.name].filename}
                    </p>
                  )}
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
                              const key = (question.cellType === "checkbox" || question.choicesPerCell) ? `${question.name}-${row}-${col}` : `${question.name}-${row}`;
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
              <button
                onClick={() => handleQuestionSubmit(question)}
                className="mt-4 bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
              >
                Submit Question
              </button>
            </div>
          );
        })}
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