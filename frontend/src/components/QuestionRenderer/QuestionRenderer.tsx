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
  carryForwardSelectedFrom?: string;
  carryForwardUnselectedFrom?: string;
  carryForwardChoicesFrom?: string;
  choicesPerCell?: string[];
  rankingOptions?: string[];
  constantSumItems?: string[];
  constantSumTotal?: number;
  draggableItems?: string[];
  dropTargets?: string[];
  cellType?: "radio" | "checkbox";
  hasOther?: boolean;
  hasNone?: boolean;
  allowFileUpload?: boolean;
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
const resolveVariables = (text: string, answers: { [key: string]: any }, questions: Question[], otherText: { [key: string]: string }): string => {
  try {
    console.log("Resolving variables in text:", text, "with answers:", JSON.stringify(answers, null, 2));
    return text.replace(/\{([^}]+)\}/g, (match, variable) => {
      const [qName, choice] = variable.split(":");
      const question = questions.find((q) => q.name === qName);
      if (!question) {
        console.warn(`Question not found for variable: ${variable}`);
        return match;
      }

      const answer = answers[qName];
      if (choice) {
        if (choice === "unselected") {
          let choices = question.choices || [];
          if (question.carryForwardChoicesFrom || question.carryForwardUnselectedFrom) {
            const refQuestion = questions.find((rq) => rq.name === (question.carryForwardChoicesFrom || question.carryForwardUnselectedFrom));
            if (refQuestion?.choices) {
              choices = [...refQuestion.choices];
            } else {
              console.warn(`No choices found for referenced question: ${question.carryForwardChoicesFrom || question.carryForwardUnselectedFrom}`);
              return match;
            }
          }
          let selectedChoices: string[] = [];
          if (question.type === "checkbox") {
            selectedChoices = (answer || []).map((a: any) => (typeof a === "object" ? a.value : a)).filter(Boolean);
          } else if (question.type === "radiogroup" || question.type === "dropdown") {
            selectedChoices = answer && (typeof answer === "object" ? answer.value : answer) ? [answer.value || answer] : [];
          }
          const unselectedChoices = choices.filter((c) => !selectedChoices.includes(c));
          console.log(`Resolved {${variable}}:`, unselectedChoices);
          return unselectedChoices.length > 0 ? unselectedChoices.join(", ") : "None";
        }
        if (choice === "selected") {
          let selectedChoices: string[] = [];
          if (question.type === "checkbox") {
            selectedChoices = (answer || []).map((a: any) => (typeof a === "object" ? a.value : a)).filter(Boolean);
          } else if (question.type === "radiogroup" || question.type === "dropdown") {
            selectedChoices = answer && (typeof answer === "object" ? answer.value : answer) ? [answer.value || answer] : [];
          }
          console.log(`Resolved {${variable}}:`, selectedChoices);
          return selectedChoices.length > 0 ? selectedChoices.join(", ") : "None";
        }
        if (choice === "Other") {
          const otherValue = otherText[qName] || "";
          console.log(`Resolved {${variable}}:`, otherValue);
          return otherValue;
        }
        if (question.type === "checkbox") {
          const selectedChoices = (answer || []).map((a: any) => (typeof a === "object" ? a.value : a)).filter(Boolean);
          const isSelected = selectedChoices.includes(choice);
          console.log(`Resolved {${variable}}:`, isSelected ? choice : "");
          return isSelected ? choice : "";
        }
        if (question.type === "radiogroup" || question.type === "dropdown") {
          const selectedChoice = answer && (typeof answer === "object" ? answer.value : answer);
          const isSelected = selectedChoice === choice;
          console.log(`Resolved {${variable}}:`, isSelected ? choice : "");
          return isSelected ? choice : "";
        }
        console.warn(`Choice "${choice}" not found for variable: ${variable}`);
        return match;
      }
      if (answer !== undefined && answer !== null) {
        let resolvedValue = "";
        if (typeof answer === "object") {
          if (Array.isArray(answer)) {
            resolvedValue = answer.map((a) => (typeof a === "object" ? a.value : a)).join(", ");
          } else {
            resolvedValue = answer.value || answer.toString();
          }
        } else {
          resolvedValue = answer.toString();
        }
        console.log(`Resolved {${variable}}:`, resolvedValue);
        return resolvedValue;
      }
      console.warn(`No answer found for variable: ${variable}`);
      return match;
    });
  } catch (error) {
    console.error("Error resolving variables:", error);
    return text;
  }
};

const SurveyRenderer = forwardRef<SurveyRendererRef, SurveyRendererProps>(
  ({ surveyId: propSurveyId, previewSurvey }, ref) => {
    const params = useParams();
    const router = useRouter();
    
    // ✅ surveyId को properly define करें
    const surveyId = propSurveyId || (params?.surveyId as string) || '';
    
    const [survey, setSurvey] = useState<Survey | null>(previewSurvey || null);
    const [tempAnswers, setTempAnswers] = useState<{ [key: string]: any }>({});
    const [otherText, setOtherText] = useState<{ [key: string]: string }>({});
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
    const [respondentId] = useState<string>(() => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15)));
    const [responses, setResponses] = useState<Response[]>([]);

    const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

    // Debug logging
    useEffect(() => {
      console.log("🔍 Debug surveyId:", {
        propSurveyId,
        paramsData: params,
        extractedSurveyId: surveyId
      });
    }, [surveyId, propSurveyId, params]);

    useImperativeHandle(ref, () => ({
      reset: () => {
        setTempAnswers({});
        setOtherText({});
        setValidationErrors({});
        setIsSubmitted(false);
        setResponses([]);
      },
    }));

    useEffect(() => {
      const loadSurvey = async () => {
        if (previewSurvey) {
          setSurvey(previewSurvey);
          return;
        }

        if (!surveyId) return;

        try {
          const storedSurvey = sessionStorage.getItem(`survey_${surveyId}`);
          if (storedSurvey) {
            setSurvey(JSON.parse(storedSurvey));
            return;
          }

          // Original surveyId extract करें backend call के लिए
          const originalSurveyId = surveyId.includes('_') ? surveyId.split('_')[0] : surveyId;
          const response = await fetch(`${BACKEND_URL}/api/surveys/${originalSurveyId}`);
          
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const surveyData = await response.json();
          setSurvey(surveyData);
        } catch (error) {
          console.error("Error loading survey:", error);
          setSurvey(null);
        }
      };

      loadSurvey();
    }, [surveyId, previewSurvey, BACKEND_URL]);

    useEffect(() => {
      const loadResponses = async () => {
        if (!surveyId) return;

        try {
          // Original surveyId extract करें
          const originalSurveyId = surveyId.includes('_') ? surveyId.split('_')[0] : surveyId;
          const response = await fetch(`${BACKEND_URL}/api/surveys/${originalSurveyId}/responses`);
          
          if (response.ok) {
            const data = await response.json();
            setResponses(data.data || []);
          }
        } catch (error) {
          console.error("Error loading responses:", error);
        }
      };

      loadResponses();
    }, [surveyId, BACKEND_URL]);

const saveAllAnswersToBackend = async (answers: { [key: string]: any }) => {
  try {
    console.log("🚀 Starting saveAllAnswersToBackend");
    console.log("📝 Current surveyId:", surveyId);
    console.log("📦 Answers to save:", answers);
    
    if (!surveyId) {
      console.error("❌ surveyId is undefined or empty");
      throw new Error("Survey ID is not defined");
    }
    
    const originalSurveyId = surveyId.includes('_') ? surveyId.split('_')[0] : surveyId;
    console.log("🔧 Original surveyId:", originalSurveyId);
    
    if (!originalSurveyId) {
      console.error("❌ originalSurveyId is undefined after extraction");
      throw new Error("Original Survey ID could not be extracted");
    }

    const apiUrl = `${BACKEND_URL}/api/surveys/${originalSurveyId}/responses`;
    console.log("📡 Making API call to:", apiUrl);
    
    const requestBody = {
      surveyId: originalSurveyId,
      respondentId,
      answers,
      submittedAt: new Date().toISOString(),
    };
    
    console.log("📤 Request body:", requestBody);
    
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    console.log("📥 Response status:", response.status);
    console.log("📥 Response headers:", response.headers);
    
    // Response text को first check करें
    const responseText = await response.text();
    console.log("📥 Response text:", responseText);
    
    if (!response.ok) {
      console.error("❌ HTTP Error:", response.status, response.statusText);
      
      // Check if response is HTML (error page)
      if (responseText.includes('<!DOCTYPE') || responseText.includes('<html>')) {
        throw new Error(`Server returned HTML instead of JSON. Status: ${response.status}. Check if backend is running and API endpoint exists.`);
      }
      
      // Try to parse as JSON
      try {
        const errorData = JSON.parse(responseText);
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      } catch (parseError) {
        throw new Error(`HTTP error! status: ${response.status}. Response: ${responseText.substring(0, 200)}...`);
      }
    }

    // Try to parse successful response
    try {
      const result = JSON.parse(responseText);
      console.log("✅ Survey response saved successfully:", result);
      return result;
    } catch (parseError) {
      console.error("❌ Failed to parse success response:", parseError);
      throw new Error(`Invalid JSON response: ${responseText.substring(0, 200)}...`);
    }
    
  } catch (error: any) {
    console.error("💥 Error saving survey response:", error);
    throw new Error(`Failed to submit survey: ${error.message}`);
  }
};


    const getDynamicChoices = (question: Question, answers: { [key: string]: any }): string[] => {
      let choices: string[] = [];
      
      if (question.carryForwardChoicesFrom) {
        const refQuestion = survey?.questions.find((q) => q.name === question.carryForwardChoicesFrom);
        if (refQuestion?.choices) {
          choices = [...refQuestion.choices];
        }
      } else if (question.carryForwardUnselectedFrom) {
        const refQuestion = survey?.questions.find((q) => q.name === question.carryForwardUnselectedFrom);
        if (refQuestion?.choices) {
          const refAnswer = answers[question.carryForwardUnselectedFrom];
          let selectedChoices: string[] = [];
          if (Array.isArray(refAnswer)) {
            selectedChoices = refAnswer.map((a: any) => (typeof a === "object" ? a.value : a)).filter(Boolean);
          } else if (refAnswer && typeof refAnswer === "object") {
            selectedChoices = [refAnswer.value].filter(Boolean);
          } else if (refAnswer) {
            selectedChoices = [refAnswer];
          }
          choices = refQuestion.choices.filter((c) => !selectedChoices.includes(c));
        }
      } else if (question.carryForwardSelectedFrom) {
        const refQuestion = survey?.questions.find((q) => q.name === question.carryForwardSelectedFrom);
        if (refQuestion?.choices) {
          const refAnswer = answers[question.carryForwardSelectedFrom];
          let selectedChoices: string[] = [];
          if (Array.isArray(refAnswer)) {
            selectedChoices = refAnswer.map((a: any) => (typeof a === "object" ? a.value : a)).filter(Boolean);
          } else if (refAnswer && typeof refAnswer === "object") {
            selectedChoices = [refAnswer.value].filter(Boolean);
          } else if (refAnswer) {
            selectedChoices = [refAnswer];
          }
          choices = selectedChoices;
        }
      } else {
        choices = question.choices || [];
      }

      if (question.hasNone && !choices.includes("None of the Above")) {
        choices.push("None of the Above");
      }
      if (question.hasOther && !choices.includes("Other")) {
        choices.push("Other");
      }

      return choices;
    };

    const shouldShowQuestion = (question: Question, answers: { [key: string]: any }): boolean => {
      if (!question.visibleIf) return true;

      const { question: refQuestionName, value, operator } = question.visibleIf;
      const refAnswer = answers[refQuestionName];

      if (!refAnswer) return false;

      switch (operator) {
        case "equals":
          if (Array.isArray(refAnswer)) {
            return refAnswer.some((a: any) => (typeof a === "object" ? a.value : a) === value);
          }
          return (typeof refAnswer === "object" ? refAnswer.value : refAnswer) === value;
        case "notEquals":
          if (Array.isArray(refAnswer)) {
            return !refAnswer.some((a: any) => (typeof a === "object" ? a.value : a) === value);
          }
          return (typeof refAnswer === "object" ? refAnswer.value : refAnswer) !== value;
        case "contains":
          if (Array.isArray(refAnswer)) {
            return refAnswer.some((a: any) => (typeof a === "object" ? a.value : a).includes(value));
          }
          return (typeof refAnswer === "object" ? refAnswer.value : refAnswer).includes(value);
        case "valueExists":
          return refAnswer !== undefined && refAnswer !== null && refAnswer !== "";
        default:
          return true;
      }
    };

    const isValidAnswer = (question: Question, answers: { [key: string]: any }): boolean => {
      if (!question.required) return true;

      const answer = answers[question.name];
      
      if (question.type === "checkbox") {
        return Array.isArray(answer) && answer.length > 0;
      }
      
      if (question.type === "file") {
        return answer && (answer.filename || answer.length > 0);
      }
      
      if (question.type === "matrix" || question.type === "matrixrating" || question.type === "matrixtextbox") {
        const rows = question.rows || [];
        if (rows.length === 0) return !question.required;
        return rows.every((row) => answer?.[row] !== undefined && answer[row] !== "");
      }
      
      if (question.type === "ranking") {
        const options = question.rankingOptions || [];
        return Array.isArray(answer) && answer.length === options.length;
      }
      
      if (question.type === "constantSum") {
        const items = question.constantSumItems || [];
        const total = question.constantSumTotal || 100;
        if (!answer || typeof answer !== "object") return false;
        const sum = Object.values(answer).reduce((acc: number, val: any) => acc + (Number(val) || 0), 0);
        return sum === total && items.every((item) => answer[item] !== undefined);
      }
      
      if (question.type === "dragDrop") {
        const targets = question.dropTargets || [];
        return targets.every((target) => answer?.[target] !== undefined);
      }
      
      return answer !== undefined && answer !== null && answer !== "";
    };

    const handleTempAnswerChange = (questionName: string, value: any, isOther: boolean = false, isFile: boolean = false) => {
      if (isOther) {
        setOtherText((prev) => ({ ...prev, [questionName]: value }));
        return;
      }

      setTempAnswers((prev) => {
        const newAnswers = { ...prev };
        const question = survey?.questions.find((q) => q.name === questionName);
        
        if (!question) return prev;

        if (question.type === "checkbox") {
          const currentAnswers = newAnswers[questionName] || [];
          const isSelected = currentAnswers.some((a: any) => (typeof a === "object" ? a.value : a) === value);
          
          if (isSelected) {
            newAnswers[questionName] = currentAnswers.filter((a: any) => (typeof a === "object" ? a.value : a) !== value);
          } else {
            newAnswers[questionName] = [...currentAnswers, { value }];
          }
        } else if (question.type === "matrix" || question.type === "matrixrating" || question.type === "matrixtextbox") {
          const [row, column] = value.split(":");
          newAnswers[questionName] = { ...(newAnswers[questionName] || {}), [row]: column };
        } else if (question.type === "ranking") {
          newAnswers[questionName] = value;
        } else if (question.type === "constantSum") {
          const [item, amount] = value.split(":");
          newAnswers[questionName] = { ...(newAnswers[questionName] || {}), [item]: Number(amount) };
        } else if (question.type === "dragDrop") {
          const [item, target] = value.split(":");
          newAnswers[questionName] = { ...(newAnswers[questionName] || {}), [target]: item };
        } else if (isFile) {
          newAnswers[questionName] = value;
        } else {
          newAnswers[questionName] = { value };
        }

        setValidationErrors((prevErrors) => {
          const newErrors = { ...prevErrors };
          if (isValidAnswer(question, newAnswers)) {
            delete newErrors[questionName];
          }
          return newErrors;
        });

        return newAnswers;
      });
    };

    const handleQuestionSubmit = async (question: Question) => {
      if (!isValidAnswer(question, tempAnswers)) {
        setValidationErrors((prev) => ({ ...prev, [question.name]: "This question is required." }));
        return;
      }

      try {
        await saveAllAnswersToBackend({ [question.name]: tempAnswers[question.name] });
        alert("Answer saved successfully!");
      } catch (error: any) {
        alert(`Error saving answer: ${error.message}`);
      }
    };

    const handleGlobalSubmit = async () => {
      if (!survey) return;

      const visibleQuestions = survey.questions.filter((q) => shouldShowQuestion(q, tempAnswers));
      const requiredQuestions = visibleQuestions.filter((q) => q.required);
      const invalidQuestions = requiredQuestions.filter((q) => !isValidAnswer(q, tempAnswers));

      if (invalidQuestions.length > 0) {
        const errors: { [key: string]: string } = {};
        invalidQuestions.forEach((q) => {
          errors[q.name] = "This question is required.";
        });
        setValidationErrors(errors);
        alert(`Please answer all required questions: ${invalidQuestions.map((q) => q.name).join(", ")}`);
        return;
      }

      try {
        await saveAllAnswersToBackend(tempAnswers);
        setIsSubmitted(true);
        alert("Survey submitted successfully!");
      } catch (error: any) {
        alert(`Error submitting survey: ${error.message}`);
      }
    };

    const handleRestart = () => {
      setTempAnswers({});
      setOtherText({});
      setValidationErrors({});
      setIsSubmitted(false);
    };

    const renderQuestion = (question: Question, index: number) => {
      if (!shouldShowQuestion(question, tempAnswers)) return null;

      const resolvedTitle = resolveVariables(question.title, tempAnswers, survey?.questions || [], otherText);
      const currentAnswer = tempAnswers[question.name];
      const error = validationErrors[question.name];

      return (
        <div key={question.name} className="mb-8 p-6 border border-gray-200 rounded-lg shadow-sm bg-white">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">
              {index + 1}. {resolvedTitle}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </h3>
          </div>

          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

          {question.type === "dropdown" && (
            <div>
              <select
                value={currentAnswer?.value || ""}
                onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select an option</option>
                {getDynamicChoices(question, tempAnswers).map((choice, idx) => (
                  <option key={idx} value={choice}>
                    {choice}
                  </option>
                ))}
              </select>
              {currentAnswer?.value === "Other" && (
                <input
                  type="text"
                  value={otherText[question.name] || ""}
                  onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                  placeholder="Please specify..."
                  className="w-full mt-2 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          )}

          {question.type === "radiogroup" && (
            <div className="space-y-2">
              {getDynamicChoices(question, tempAnswers).map((choice, idx) => (
                <label key={idx} className="flex items-center space-x-3">
                  <input
                    type="radio"
                    name={question.name}
                    value={choice}
                    checked={currentAnswer?.value === choice}
                    onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                    className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span className="text-gray-700">{choice}</span>
                </label>
              ))}
              {currentAnswer?.value === "Other" && (
                <input
                  type="text"
                  value={otherText[question.name] || ""}
                  onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                  placeholder="Please specify..."
                  className="w-full mt-2 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          )}

          {question.type === "checkbox" && (
            <div className="space-y-2">
              {getDynamicChoices(question, tempAnswers).map((choice, idx) => (
                <label key={idx} className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    value={choice}
                    checked={currentAnswer?.some((a: any) => (typeof a === "object" ? a.value : a) === choice)}
                    onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-gray-700">{choice}</span>
                </label>
              ))}
              {currentAnswer?.some((a: any) => (typeof a === "object" ? a.value : a) === "Other") && (
                <input
                  type="text"
                  value={otherText[question.name] || ""}
                  onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                  placeholder="Please specify..."
                  className="w-full mt-2 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          )}

          {question.type === "text" && (
            <input
              type="text"
              value={currentAnswer?.value || ""}
              onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your answer..."
            />
          )}

          {question.type === "textarea" && (
            <textarea
              value={currentAnswer?.value || ""}
              onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your answer..."
              rows={4}
            />
          )}

          {question.type === "slider" && (
            <div className="space-y-4">
              <div className="flex justify-between text-sm text-gray-600">
                <span>{question.minLabel || question.minValue}</span>
                <span>{question.maxLabel || question.maxValue}</span>
              </div>
              <input
                type="range"
                min={question.minValue}
                max={question.maxValue}
                step={question.step}
                value={currentAnswer?.value || question.minValue}
                onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="text-center text-lg font-semibold">
                {currentAnswer?.value || question.minValue}
              </div>
            </div>
          )}

          {question.type === "file" && (
            <div>
              <input
                type="file"
                accept={question.accept}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (question.maxSize && file.size > question.maxSize) {
                      alert(`File size must be less than ${question.maxSize / 1024 / 1024}MB`);
                      return;
                    }
                    handleTempAnswerChange(question.name, file, false, true);
                  }
                }}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {currentAnswer && (
                <p className="mt-2 text-sm text-gray-600">
                  Selected: {currentAnswer.name || "File selected"}
                </p>
              )}
            </div>
          )}

          {question.type === "html" && (
            <div dangerouslySetInnerHTML={{ __html: question.title }} />
          )}

          {/* Matrix Questions */}
          {(question.type === "matrix" || question.type === "matrixrating" || question.type === "matrixtextbox") && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr>
                    <th className="border border-gray-300 p-2 bg-gray-50"></th>
                    {(question.columns || []).map((col, idx) => (
                      <th key={idx} className="border border-gray-300 p-2 bg-gray-50 text-sm">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(question.rows || []).map((row, rowIdx) => (
                    <tr key={rowIdx}>
                      <td className="border border-gray-300 p-2 bg-gray-50 font-medium text-sm">
                        {row}
                      </td>
                      {(question.columns || []).map((col, colIdx) => (
                        <td key={colIdx} className="border border-gray-300 p-2 text-center">
                          {question.type === "matrixtextbox" ? (
                            <input
                              type="text"
                              value={currentAnswer?.[row] || ""}
                              onChange={(e) => handleTempAnswerChange(question.name, `${row}:${e.target.value}`)}
                              className="w-full p-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          ) : (
                            <input
                              type={question.cellType === "checkbox" ? "checkbox" : "radio"}
                              name={question.cellType === "radio" ? row : undefined}
                              value={col}
                              checked={currentAnswer?.[row] === col}
                              onChange={(e) => handleTempAnswerChange(question.name, `${row}:${col}`)}
                              className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                            />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Ranking Questions */}
          {question.type === "ranking" && (
            <div className="space-y-2">
              <p className="text-sm text-gray-600 mb-4">
                Drag and drop to rank items from most preferred (top) to least preferred (bottom)
              </p>
              <div className="space-y-2">
                {(currentAnswer || question.rankingOptions || []).map((option: string, idx: number) => (
                  <div
                    key={idx}
                    className="p-3 bg-gray-50 border border-gray-300 rounded-lg cursor-move"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", idx.toString())}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const fromIdx = parseInt(e.dataTransfer.getData("text/plain"));
                      const toIdx = idx;
                      const newRanking = [...(currentAnswer || question.rankingOptions || [])];
                      const [moved] = newRanking.splice(fromIdx, 1);
                      newRanking.splice(toIdx, 0, moved);
                      handleTempAnswerChange(question.name, newRanking);
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span>{option}</span>
                      <span className="text-sm text-gray-500">#{idx + 1}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Constant Sum Questions */}
          {question.type === "constantSum" && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Distribute {question.constantSumTotal} points among the following items:
              </p>
              {(question.constantSumItems || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="flex-1">{item}</span>
                  <input
                    type="number"
                    min="0"
                    max={question.constantSumTotal}
                    value={currentAnswer?.[item] || 0}
                    onChange={(e) => handleTempAnswerChange(question.name, `${item}:${e.target.value}`)}
                    className="w-20 p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
              <div className="flex items-center justify-between font-semibold border-t pt-2">
                <span>Total:</span>
                <span>
                  {Object.values(currentAnswer || {}).reduce((sum: number, val: any) => sum + (Number(val) || 0), 0)} / {question.constantSumTotal}
                </span>
              </div>
            </div>
          )}

          {/* Drag and Drop Questions */}
          {question.type === "dragDrop" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">Draggable Items</h4>
                  <div className="space-y-2">
                    {(question.draggableItems || []).map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-blue-50 border border-blue-300 rounded-lg cursor-move"
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", item)}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Drop Targets</h4>
                  <div className="space-y-2">
                    {(question.dropTargets || []).map((target, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg min-h-[60px] flex items-center justify-center"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const item = e.dataTransfer.getData("text/plain");
                          handleTempAnswerChange(question.name, `${item}:${target}`);
                        }}
                      >
                        {currentAnswer?.[target] || `Drop here: ${target}`}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          
        </div>
      );
    };

    const formatAnswer = (answer: any, question: Question): string => {
      if (!answer) return "No answer";
      
      if (question.type === "checkbox") {
        return Array.isArray(answer) ? answer.map((a: any) => typeof a === "object" ? a.value : a).join(", ") : "No answer";
      }
      
      if (question.type === "matrix" || question.type === "matrixrating" || question.type === "matrixtextbox") {
        return Object.entries(answer).map(([row, col]) => `${row}: ${col}`).join(", ");
      }
      
      if (question.type === "ranking") {
        return Array.isArray(answer) ? answer.join(" > ") : "No answer";
      }
      
      if (question.type === "constantSum") {
        return Object.entries(answer).map(([item, value]) => `${item}: ${value}`).join(", ");
      }
      
      if (question.type === "dragDrop") {
        return Object.entries(answer).map(([target, item]) => `${target}: ${item}`).join(", ");
      }
      
      if (question.type === "file") {
        return answer.filename || "File uploaded";
      }
      
      return typeof answer === "object" ? answer.value || JSON.stringify(answer) : answer.toString();
    };

    if (!survey) {
      return (
        <div className="p-4 max-w-3xl mx-auto">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Loading Survey...</h2>
            <p className="text-gray-600">Please wait while we load the survey.</p>
          </div>
        </div>
      );
    }

    if (isSubmitted) {
      return (
        <div className="p-4 max-w-3xl mx-auto mt-20">
          <div className="text-center bg-green-50 border border-green-200 rounded-lg p-8">
            <h2 className="text-2xl font-bold text-green-800 mb-4">Survey Submitted Successfully!</h2>
            <p className="text-green-700 mb-6">Thank you for your participation.</p>
            <button
              onClick={handleRestart}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Take Survey Again
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="p-4 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">{survey.title}</h1>
          <p className="text-gray-600">{survey.description}</p>
        </div>

        <div className="space-y-6">
          {survey.questions.map((question, index) => renderQuestion(question, index))}
        </div>

        <div className="mt-8 flex justify-center space-x-4">
          <button
            onClick={handleGlobalSubmit}
            className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
          >
            Submit Survey
          </button>
          <button
            onClick={handleRestart}
            className="px-8 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold"
          >
            Restart Survey
          </button>
        </div>

        {responses.length > 0 && (
          <div className="mt-12 bg-gray-50 p-6 rounded-lg">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Previous Responses</h3>
            <div className="space-y-4">
              {responses.slice(0, 5).map((response, idx) => (
                <div key={idx} className="bg-white p-4 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-500 mb-2">
                    Submitted: {new Date(response.submittedAt).toLocaleString()}
                  </p>
                  <div className="space-y-1">
                    {Object.entries(response.answers).map(([questionName, answer]) => {
                      const question = survey.questions.find((q) => q.name === questionName);
                      return (
                        <div key={questionName} className="text-sm">
                          <span className="font-medium">{question?.title || questionName}:</span>{" "}
                          <span className="text-gray-700">{formatAnswer(answer, question!)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

SurveyRenderer.displayName = "SurveyRenderer";

export default SurveyRenderer;
