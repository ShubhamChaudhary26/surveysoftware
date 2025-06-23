"use client";

import React, { useState } from "react";
import useSWR from "swr";

interface InputOption {
  label: string;
  value: string;
  isSelected: boolean;
  isVisible: boolean;
  isRequired: boolean;
}

interface Option {
  _id: string;
  questionId: string;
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
  type: "MultipleChoiceOne" | "MultipleChoiceMany" | string;
  IsRequired: boolean;
  options: Option[];
  createdAt: string;
}

interface QuestionResponse {
  success: boolean;
  questions: Question[];
}

interface Response {
  _id: string;
  surveyId: string;
  questionId: string;
  optionId: string | null;
  answerText: string[] | null;
}

interface ResponseResponse {
  success: boolean;
  responses: Response[];
}

interface QuestionPanelProps {
  surveyId: string;
}

const fetcher = async (url: string) => {
  const response = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    const errorData = await response.text();
    console.error("❌ Fetch error:", { status: response.status, errorData });
    throw new Error(errorData || `HTTP error! Status: ${response.status}`);
  }
  return response.json();
};

const QuestionPanel: React.FC<QuestionPanelProps> = ({ surveyId }) => {
  const [selectedOptions, setSelectedOptions] = useState<{ [questionId: string]: string[] }>({});
  const [answers, setAnswers] = useState<{ [questionId: string]: string }>({});
  const [error, setError] = useState<string | undefined>();

  const { data: questionData, error: swrError, mutate, isLoading } = useSWR<QuestionResponse>(
    surveyId ? `http://localhost:5000/api/questions/survey/${surveyId}` : null,
    fetcher,
    {
      refreshInterval: 10000,
      revalidateOnFocus: true,
      dedupingInterval: 2000,
      errorRetryCount: 3,
      errorRetryInterval: 1000,
      onSuccess: (data) => {
        console.log("✅ Fetched questions:", JSON.stringify(data.questions, null, 2));
        setError(undefined);
      },
      onError: (err) => {
        console.error("❌ SWR fetch error:", err.message);
        setError(`Failed to fetch questions: ${err.message}`);
      },
    }
  );

  const { data: responseData } = useSWR<ResponseResponse>(
    surveyId ? `http://localhost:5000/api/responses/survey/${surveyId}` : null,
    fetcher,
    {
      refreshInterval: 10000,
      revalidateOnFocus: true,
      dedupingInterval: 2000,
      errorRetryCount: 3,
      errorRetryInterval: 1000,
    }
  );

  const questions = Array.isArray(questionData?.questions)
    ? questionData.questions.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    : [];
  const responses = Array.isArray(responseData?.responses) ? responseData.responses : [];

  const getQuestionNumber = (questionId: string) => {
    const index = questions
      .filter((q) => q.type.toLowerCase() === "multiplechoiceone")
      .findIndex((q) => q._id === questionId);
    return index >= 0 ? index + 1 : null;
  };

  // Resolve variable in question text (e.g., replace {question1} with answer)
  const resolveQuestionText = (text: string) => {
    return text.replace(/{question(\d+)}/g, (_, number) => {
      const refIndex = parseInt(number) - 1;
      const refQuestion = questions
        .filter((q) => q.type.toLowerCase() === "multiplechoiceone")
        [refIndex];
      if (!refQuestion) return "[Invalid Reference]";
      const response = responses.find((r) => r.questionId === refQuestion._id);
      return response?.answerText?.[0] || "[No Answer]";
    });
  };

  const handleOptionChange = (questionId: string, optionValue: string, type: string) => {
    setError(undefined);
    const cleanValue = optionValue.trim();
    setSelectedOptions((prev) => {
      const currentSelections = prev[questionId] || [];
      const question = questions.find((q) => q._id === questionId);
      const maxSelections = question?.options[0]?.max || 5;
      const minSelections = question?.options[0]?.min || 1;

      if (type === "MultipleChoiceOne") {
        return { ...prev, [questionId]: [cleanValue] };
      } else if (type === "MultipleChoiceMany") {
        let updatedSelections: string[];
        if (currentSelections.includes(cleanValue)) {
          updatedSelections = currentSelections.filter((val) => val !== cleanValue);
        } else if (currentSelections.length < maxSelections) {
          updatedSelections = [...currentSelections, cleanValue];
        } else {
          updatedSelections = currentSelections;
          setError(`Maximum ${maxSelections} selections allowed.`);
          console.warn(`⚠️ Max selections reached: ${questionId}`);
        }
        if (updatedSelections.length < minSelections && question?.IsRequired) {
          setError(`Select at least ${minSelections} option(s).`);
        }
        return { ...prev, [questionId]: updatedSelections };
      }
      return prev;
    });
    console.log(`🔍 Selected option for ${questionId}: ${cleanValue}`);
  };

  const handleSubmitMultipleChoice = async (questionId: string, type: string) => {
    setError(undefined);
    const question = questions.find((q) => q._id === questionId);
    if (!question) {
      setError("Question not found.");
      console.error("❌ Question not found:", questionId);
      return;
    }

    const selections = selectedOptions[questionId] || [];
    if (question.IsRequired && selections.length === 0) {
      setError("Select an option.");
      console.error("❌ No selection:", questionId);
      return;
    }

    if (selections.length === 0) {
      setError("Select an option.");
      console.error("❌ No selection:", questionId);
      return;
    }

    try {
      const option = question.options[0];
      if (!option) {
        throw new Error("No options found.");
      }
      const selectedInput = option.input.find((input) => input.value === selections[0]);
      if (!selectedInput) {
        throw new Error("Selected option not found.");
      }

      console.log(`📤 Submitting: surveyId=${surveyId}, questionId=${questionId}, optionId=${option._id}, answerText=[${selectedInput.label}]`);
      const response = await fetch(`http://localhost:5000/api/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyId,
          questionId,
          optionId: option._id,
          answerText: [selectedInput.label],
          respondentId: "respondent",
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("❌ Submit error:", errorData);
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      console.log("✅ Response submitted");
      setSelectedOptions((prev) => ({ ...prev, [questionId]: [] }));
      mutate();
    } catch (err: any) {
      console.error("❌ Error:", err.message);
      setError(`Failed to submit: ${err.message}`);
    }
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setError(undefined);
    setAnswers((prev) => ({ ...prev, [questionId]: value.trim() }));
  };

  const handleSubmitAnswer = async (questionId: string) => {
    setError(undefined);
    const answer = answers[questionId]?.trim();
    const question = questions.find((q) => q._id === questionId);
    if (!answer && question?.IsRequired) {
      setError("Answer is required.");
      console.error("❌ No answer:", questionId);
      return;
    }

    if (!answer) {
      setError("Enter an answer.");
      console.error("❌ Empty answer:", questionId);
      return;
    }

    try {
      console.log(`📤 Submitting: surveyId=${surveyId}, questionId=${questionId}, answerText=[${answer}]`);
      const response = await fetch(`http://localhost:5000/api/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyId,
          questionId,
          answerText: [answer],
          respondentId: "respondent",
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("❌ Submit error:", errorData);
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      console.log("✅ Response submitted");
      setAnswers((prev) => ({ ...prev, [questionId]: "" }));
      mutate();
    } catch (err: any) {
      console.error("❌ Error:", err.message);
      setError(`Failed to submit: ${err.message}`);
    }
  };

  return (
    <div className="fixed right-0 top-0 h-full w-[700px] bg-white shadow-lg p-6 overflow-y-auto">
      <h2 className="text-xl font-bold text-[var(--primary-color)] mb-4">Survey Questions</h2>
      {isLoading ? (
        <p className="text-gray-500">Loading questions...</p>
      ) : swrError || error ? (
        <p className="text-red-500 text-sm">{error || swrError?.message}</p>
      ) : questions.length === 0 ? (
        <p className="text-gray-500">No questions added yet.</p>
      ) : (
        <div className="space-y-6">
          {questions.map((question, index) => (
            <div key={question._id} className="p-4 bg-gray-100 rounded-md">
              <p className="text-sm font-medium text-gray-800">
                {index + 1}. {resolveQuestionText(question.text)} {question.IsRequired && <span className="text-red-500">*</span>}
              </p>
              <p className="text-xs text-gray-500">
                Type: {question.type === "MultipleChoiceOne" ? "Single Choice" : "Multiple Choice"}
              </p>
              {question.type === "MultipleChoiceOne" && (!question.options[0]?.input || question.options[0].input.length === 0) ? (
                <div className="mt-2">
                  <textarea
                    placeholder="Your answer..."
                    value={answers[question._id] || ""}
                    onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                    className="w-full p-2 border rounded-md border-gray-300 text-sm"
                    rows={2}
                    disabled={isLoading}
                  />
                  <button
                    onClick={() => handleSubmitAnswer(question._id)}
                    className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-blue-700 disabled:bg-gray-400"
                    disabled={question.IsRequired && !answers[question._id]?.trim() || isLoading}
                  >
                    Submit Answer
                  </button>
                </div>
              ) : question.options[0]?.input?.length > 0 ? (
                <div className="mt-2">
                  {question.type === "MultipleChoiceOne" ? (
                    <div className="space-y-2">
                      {question.options[0].input.map((inputOption, idx) => (
                        <label key={`${question._id}-${inputOption.value}-${idx}`} className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name={`question-${question._id}`}
                            value={inputOption.value}
                            checked={selectedOptions[question._id]?.includes(inputOption.value) || false}
                            onChange={() => handleOptionChange(question._id, inputOption.value, question.type)}
                            className="h-4 w-4 border-gray-300 rounded"
                            disabled={!inputOption.isVisible || isLoading}
                          />
                          <span className="text-sm text-gray-700">{inputOption.label || "N/A"}</span>
                        </label>
                      ))}
                      <button
                        onClick={() => handleSubmitMultipleChoice(question._id, question.type)}
                        className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-blue-700 disabled:bg-gray-400"
                        disabled={question.IsRequired && !selectedOptions[question._id]?.length || isLoading}
                      >
                        Submit
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {question.options[0].input.map((inputOption, idx) => (
                        <label key={`${question._id}-${inputOption.value}-${idx}`} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            value={inputOption.value}
                            checked={selectedOptions[question._id]?.includes(inputOption.value) || false}
                            onChange={() => handleOptionChange(question._id, inputOption.value, question.type)}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            disabled={!inputOption.isVisible || isLoading}
                          />
                          <span className="text-sm text-gray-700">{inputOption.label || "N/A"}</span>
                        </label>
                      ))}
                      <button
                        onClick={() => handleSubmitMultipleChoice(question._id, question.type)}
                        className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-blue-700 disabled:bg-gray-400"
                        disabled={question.IsRequired && !selectedOptions[question._id]?.length || isLoading}
                      >
                        Submit
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No options available.</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuestionPanel;