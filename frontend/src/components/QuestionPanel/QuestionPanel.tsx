"use client";

import React, { useState, useEffect } from "react";

interface InputOption {
  label: string;
  value: string;
  isSelected: boolean;
  isVisible: boolean;
  isRequired: boolean;
}

interface Option {
  input: InputOption[];
  min: number;
  max: number;
  createdAt: string;
  updatedAt: string;
}

interface Question {
  _id: string;
  surveyId: string;
  text: string;
  name: string;
  type: "MultipleChoiceOne" | "LongAnswer";
  isRequired: boolean;
  options: Option[];
  variableReference?: string;
  goTo?: { [key: string]: string };
  visibleIf?: { question: string; value?: string };
  createdAt: string;
}

interface Response {
  surveyId: string;
  questionId: string;
  optionId: string | null;
  answerText: string[];
  respondentId: string;
}

interface QuestionPanelProps {
  surveyId: string;
}

const getNextQuestion = (currentAnswer: string, currentQuestion: Question, questions: Question[]): number | null => {
  if (currentQuestion.goTo && currentAnswer in currentQuestion.goTo) {
    const targetName = currentQuestion.goTo[currentAnswer];
    const index = questions.findIndex((q) => q.name === targetName);
    return index !== -1 ? index : null;
  }
  return null;
};

const shouldShowQuestion = (question: Question, answers: { [questionId: string]: string[] }): boolean => {
  if (!question.visibleIf) return true;

  const condition = question.visibleIf;
  const value = answers[condition.question]?.[0];

  if (condition.value) return value === condition.value;
  return true;
};

const resolveVariables = (
  text: string,
  answers: { [questionId: string]: string[] },
  questions: Question[]
): string => {
  return text.replace(/{question(\d+)}/g, (_, number) => {
    const refIndex = parseInt(number) - 1;
    const refQuestion = questions
      .filter((q) => q.type.toLowerCase() === "multiplechoiceone")
      [refIndex];
    if (!refQuestion) {
      console.warn(`Invalid reference for question number ${number}`);
      return "[Invalid Reference]";
    }
    const answer = answers[refQuestion._id]?.[0] || "[No Answer]";
    return answer;
  });
};

const QuestionPanel: React.FC<QuestionPanelProps> = ({ surveyId }) => {
  const [questions, setQuestions] = useState<Question[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`survey-${surveyId}-questions`);
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const [selectedOptions, setSelectedOptions] = useState<{ [questionId: string]: string[] }>({});
  const [answers, setAnswers] = useState<{ [questionId: string]: string }>({});
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [error, setError] = useState<string | undefined>();
  const [success, setSuccess] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [surveyComplete, setSurveyComplete] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`survey-${surveyId}-questions`);
      if (saved) {
        setQuestions(JSON.parse(saved));
      }
    }
  }, [surveyId]);

  const getQuestionOptions = (question: Question): InputOption[] => {
    if (question.options?.length && question.options[0]?.input?.length) {
      return question.options[0].input;
    }
    if (question.variableReference) {
      const refQuestion = questions.find((q) => q._id === question.variableReference);
      if (refQuestion?.options?.length && refQuestion.options[0]?.input?.length) {
        return refQuestion.options[0].input;
      }
      return [];
    }
    return [];
  };

  const getOptionId = (question: Question): string | null => {
    return question.options?.length ? question._id + "-opt" : null;
  };

  const handleOptionChange = (questionId: string, optionValue: string) => {
    setError(undefined);
    const cleanValue = optionValue.trim();
    setSelectedOptions((prev) => ({ ...prev, [questionId]: [cleanValue] }));
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setError(undefined);
    setAnswers((prev) => ({ ...prev, [questionId]: value.trim() }));
  };

  const submitAllResponses = async () => {
    setIsLoading(true);
    setError(undefined);
    setSuccess(undefined);

    // Filter questions that should be answered (visible and required)
    const visibleQuestions = questions.filter((q) => shouldShowQuestion(q, selectedOptions));
    const responses: Response[] = visibleQuestions
      .map((question) => {
        const questionId = question._id;
        const isMultipleChoice = question.type === "MultipleChoiceOne";
        const selections = selectedOptions[questionId] || [];
        const answer = answers[questionId]?.trim() || "";
        const options = isMultipleChoice ? getQuestionOptions(question) : [];

        // Skip if required question is unanswered
        if (question.isRequired && isMultipleChoice && selections.length === 0) {
          console.warn(`Missing answer for required question: ${question.text}`);
          return null;
        }
        if (question.isRequired && !isMultipleChoice && !answer) {
          console.warn(`Missing answer for required question: ${question.text}`);
          return null;
        }

        return {
          surveyId,
          questionId,
          optionId: isMultipleChoice ? getOptionId(question) : null,
          answerText: isMultipleChoice
            ? options.filter((input) => selections.includes(input.value)).map((input) => input.label)
            : answer ? [answer] : [],
          respondentId: "respondent-" + Date.now(), // Unique respondent ID
        };
      })
      .filter((r): r is Response => r !== null && r.answerText?.length > 0);

    if (responses.length === 0) {
      setError("No valid responses to submit. Ensure all required questions are answered.");
      setIsLoading(false);
      setSurveyComplete(false); // Allow retry
      return;
    }

    console.log("Submitting responses:", JSON.stringify(responses, null, 2));

    try {
      const response = await fetch(`http://localhost:5000/api/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(responses),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to submit responses.");
      }

      setSuccess("Survey responses submitted successfully!");
      setSelectedOptions({});
      setAnswers({});
      setCurrentIndex(0);
      setSurveyComplete(false);
      // Optionally clear questions
      // localStorage.removeItem(`survey-${surveyId}-questions`);
      // setQuestions([]);
    } catch (err: any) {
      setError(`Failed to submit responses: ${err.message}. Please try again.`);
      console.error("Submission error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitResponse = (questionId: string, type: string) => {
    setError(undefined);
    setSuccess(undefined);
    setIsLoading(true);

    const question = questions.find((q) => q._id === questionId);
    if (!question) {
      setError("Question not found.");
      setIsLoading(false);
      return;
    }

    if (type === "MultipleChoiceOne") {
      const selections = selectedOptions[questionId] || [];
      if (question.isRequired && selections.length === 0) {
        setError("Please select an option.");
        setIsLoading(false);
        return;
      }

      const options = getQuestionOptions(question);
      if (!options.length) {
        setError("No valid options available for this question.");
        setIsLoading(false);
        return;
      }

      const selectedInputs = options.filter((input) => selections.includes(input.value));
      if (selections.length > 0 && selectedInputs.length === 0) {
        setError("Selected option not found.");
        setIsLoading(false);
        return;
      }

      setSelectedOptions((prev) => ({ ...prev, [questionId]: selections }));

      const currentAnswer = selections[0] || "";
      const nextIndex = getNextQuestion(currentAnswer, question, questions);
      let targetIndex = nextIndex !== null ? nextIndex : currentIndex + 1;

      while (targetIndex < questions.length && !shouldShowQuestion(questions[targetIndex], selectedOptions)) {
        targetIndex++;
      }

      if (targetIndex >= questions.length) {
        setSurveyComplete(true);
        submitAllResponses();
      } else {
        setCurrentIndex(targetIndex);
        setSuccess("Response recorded!");
      }
    } else if (type === "LongAnswer") {
      const answer = answers[questionId]?.trim();
      if (!answer && question.isRequired) {
        setError("Answer is required.");
        setIsLoading(false);
        return;
      }

      setAnswers((prev) => ({ ...prev, [questionId]: answer || "" }));
      let targetIndex = currentIndex + 1;
      while (targetIndex < questions.length && !shouldShowQuestion(questions[targetIndex], selectedOptions)) {
        targetIndex++;
      }

      if (targetIndex >= questions.length) {
        setSurveyComplete(true);
        submitAllResponses();
      } else {
        setCurrentIndex(targetIndex);
        setSuccess("Response recorded!");
      }
    }

    setIsLoading(false);
  };

  return (
    <div className="mt-10 right-0 top-0 h-[120vh] w-[700px] bg-white p-6 overflow-y-auto z-50" aria-live="polite">
      <h2 className="text-xl font-bold text-[var(--primary-color)] mb-4">Survey</h2>
      {isLoading ? (
        <div className="flex justify-center">
          <svg className="animate-spin h-5 w-5 text-[var(--primary-color)]" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
        </div>
      ) : error ? (
        <p className="text-red-500 text-sm" role="alert">{error}</p>
      ) : questions.length === 0 ? (
        <p className="text-gray-500">No questions available. Please add questions first.</p>
      ) : surveyComplete ? (
        <div>
          <p className="text-green-500 text-sm">Survey Complete! Responses submitted.</p>
          {error && (
            <button
              onClick={submitAllResponses}
              className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-opacity-90"
            >
              Retry Submission
            </button>
          )}
        </div>
      ) : !shouldShowQuestion(questions[currentIndex], selectedOptions) ? (
        <p className="text-gray-500">No more questions to show.</p>
      ) : (
        <div className="space-y-6">
          <div className="p-4 bg-gray-100 rounded-md">
            <p className="text-sm font-medium text-gray-800">
              {currentIndex + 1}. {resolveVariables(questions[currentIndex].text, selectedOptions, questions)}{" "}
              {questions[currentIndex].isRequired && <span className="text-red-500">*</span>}
            </p>
            <p className="text-xs text-gray-500">
              Type: {questions[currentIndex].type === "MultipleChoiceOne" ? "Single Choice" : "Long Answer"}
            </p>
            {questions[currentIndex].type === "LongAnswer" || !getQuestionOptions(questions[currentIndex]).length ? (
              <div className="mt-2">
                <textarea
                  placeholder="Your answer..."
                  value={answers[questions[currentIndex]._id] || ""}
                  onChange={(e) => handleAnswerChange(questions[currentIndex]._id, e.target.value)}
                  className="w-full p-2 border rounded-md border-gray-300 text-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] disabled:opacity-50"
                  rows={4}
                  disabled={isLoading}
                />
                <button
                  onClick={() => handleSubmitResponse(questions[currentIndex]._id, questions[currentIndex].type)}
                  className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={questions[currentIndex].isRequired && !answers[questions[currentIndex]._id]?.trim() || isLoading}
                >
                  Submit Answer
                </button>
              </div>
            ) : (
              <div className="mt-2">
                <div className="space-y-2">
                  {getQuestionOptions(questions[currentIndex]).map((inputOption, idx) => (
                    <label
                      key={`${questions[currentIndex]._id}-${inputOption.value}-${idx}`}
                      className="flex items-center space-x-2"
                    >
                      <input
                        type="radio"
                        name={`question-${questions[currentIndex]._id}`}
                        value={inputOption.value}
                        checked={selectedOptions[questions[currentIndex]._id]?.includes(inputOption.value) || false}
                        onChange={() => handleOptionChange(questions[currentIndex]._id, inputOption.value)}
                        className="h-4 w-4 border-gray-300 rounded focus:ring-[var(--primary-color)] disabled:opacity-50"
                        disabled={!inputOption.isVisible || isLoading}
                      />
                      <span className="text-sm text-gray-700">{inputOption.label || "N/A"}</span>
                    </label>
                  ))}
                  {getQuestionOptions(questions[currentIndex]).length === 0 && (
                    <p className="text-red-500 text-sm">No options available for this question.</p>
                  )}
                  <button
                    onClick={() => handleSubmitResponse(questions[currentIndex]._id, questions[currentIndex].type)}
                    className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={questions[currentIndex].isRequired && !selectedOptions[questions[currentIndex]._id]?.length || isLoading}
                  >
                    Submit
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {success && <p className="text-green-500 text-sm mt-4" role="status">{success}</p>}
      {error && <p className="text-red-500 text-sm mt-4" role="alert">{error}</p>}
    </div>
  );
};

export default QuestionPanel;