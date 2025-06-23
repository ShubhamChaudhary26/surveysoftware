"use client";

import React, { useState } from "react";
import useSWR from "swr";

interface InputOption {
  label: string;
  value: string;
}

interface Option {
  optionId: string;
  input: InputOption[];
  min?: number;
  max?: number;
  selected: boolean;
}

interface Question {
  questionId: string;
  text: string;
  type: "MultipleChoiceOne" | "MultipleChoiceMany";
  required: boolean;
  options: Option[];
  createdAt: string;
  variable?: string;
  variableLabel?: string;
  variableReference?: string;
  answers?: { userId: string; answer: string; timestamp: string }[];
}

interface QuestionPanelProps {
  surveyId: string;
  onQuestionAdded?: number;
}

const fetcher = async (url: string) => {
  const response = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    const errorData = await response.text();
    console.error("❌ Fetch questions error:", { status: response.status, statusText: response.statusText, errorData });
    throw new Error(errorData || `HTTP error! Status: ${response.status}`);
  }
  return response.json();
};

const QuestionPanel: React.FC<QuestionPanelProps> = ({ surveyId, onQuestionAdded }) => {
  const [selectedOptions, setSelectedOptions] = useState<{ [questionId: string]: string[] }>({});
  const [answers, setAnswers] = useState<{ [questionId: string]: string }>({});
  const [error, setError] = useState<string | undefined>(undefined);

  // Use SWR to fetch questions
  const { data, error: swrError, mutate, isLoading } = useSWR<Question[]>(
    surveyId ? `http://localhost:5000/api/surveys/${surveyId}/questions` : null,
    fetcher,
    {
      refreshInterval: 10000, // Auto-refresh every 10 seconds
      revalidateOnFocus: true,
      dedupingInterval: 2000,
      errorRetryCount: 3,
      errorRetryInterval: 1000,
      onSuccess: (data) => {
        console.log("✅ Fetched questions:", JSON.stringify(data, null, 2));
        setError(undefined);
      },
      onError: (err) => {
        console.error("❌ SWR fetch error:", err.message, err.stack);
        setError(`Failed to fetch questions: ${err.message}`);
      },
    }
  );

  // Sort questions by createdAt when data changes
  const questions = data
    ? data.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    : [];

  // Get question number based on index in sorted questions
  const getQuestionNumber = (questionId: string) => {
    const index = questions
      .filter((q) => q.type.toLowerCase() === "multiplechoiceone")
      .findIndex((q) => q.questionId === questionId);
    return index >= 0 ? index + 1 : null;
  };

  const handleOptionChange = (questionId: string, optionLabel: string, type: string) => {
    setError(undefined);
    const cleanLabel = optionLabel.trim();
    setSelectedOptions((prev) => {
      const currentSelections = prev[questionId] || [];
      if (type === "MultipleChoiceOne") {
        return { ...prev, [questionId]: [cleanLabel] };
      } else if (type === "MultipleChoiceMany") {
        const question = questions.find((q) => q.questionId === questionId);
        const maxSelections = question?.options[0]?.max || question?.options[0]?.input.length || 5;
        let updatedSelections: string[];
        if (currentSelections.includes(cleanLabel)) {
          updatedSelections = currentSelections.filter((val) => val !== cleanLabel);
        } else if (currentSelections.length < maxSelections) {
          updatedSelections = [...currentSelections, cleanLabel];
        } else {
          updatedSelections = currentSelections;
          setError(`Maximum ${maxSelections} selections allowed.`);
          console.warn(`⚠️ Max selections reached for questionId: ${questionId}`);
        }
        return { ...prev, [questionId]: updatedSelections };
      }
      return prev;
    });
    console.log(`🔍 Selected option for questionId ${questionId}: ${cleanLabel}`);
  };

  const handleSubmitMultipleChoice = async (questionId: string, type: string) => {
    setError(undefined);
    const question = questions.find((q) => q.questionId === questionId);
    if (!question) {
      setError("Question not found.");
      console.error("❌ Question not found for ID:", questionId);
      return;
    }

    const selections = selectedOptions[questionId] || [];
    if (question.required && selections.length === 0) {
      setError("Please select at least one option for this required question.");
      console.error("❌ No options selected for required questionId:", questionId);
      return;
    }

    try {
      console.log(`📤 Submitting response for surveyId: ${surveyId}, questionId: ${questionId}, selectedValues: ${JSON.stringify(selections)}`);
      const response = await fetch(`http://localhost:5000/api/surveys/${surveyId}/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          selectedValues: selections,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("❌ Submit response error:", { status: response.status, statusText: response.statusText, errorData });
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      console.log("✅ Response submitted successfully");
      setSelectedOptions((prev) => ({ ...prev, [questionId]: [] }));
      mutate(); // Revalidate questions
    } catch (err: any) {
      console.error("❌ Submit error:", err.message, err.stack);
      setError(`Failed to submit response: ${err.message}`);
    }
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setError(undefined);
    setAnswers((prev) => ({ ...prev, [questionId]: value.trim() }));
  };

  const handleSubmitAnswer = async (questionId: string) => {
    setError(undefined);
    const answer = answers[questionId];
    if (!answer && questions.find((q) => q.questionId === questionId)?.required) {
      setError("Please provide an answer for this required question.");
      console.error("❌ No answer provided for required questionId:", questionId);
      return;
    }

    try {
      console.log(`📤 Submitting response for surveyId: ${surveyId}, questionId: ${questionId}, selectedValues: [${answer}]`);
      const response = await fetch(`http://localhost:5000/api/surveys/${surveyId}/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          selectedValues: [answer],
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("❌ Submit response error:", { status: response.status, statusText: response.statusText, errorData });
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      console.log("✅ Response submitted successfully");
      setAnswers((prev) => ({ ...prev, [questionId]: "" }));
      mutate(); // Revalidate questions
    } catch (err: any) {
      console.error("❌ Submit error:", err.message, err.stack);
      setError(`Failed to submit response: ${err.message}`);
    }
  };

  const renderQuestionText = (question: Question) => {
    if (question.variableReference && (question.text.includes("{variable}") || question.text.match(/question\d+/))) {
      const referencedQuestion = questions.find((q) => q.questionId === question.variableReference);
      const questionNumber = getQuestionNumber(question.variableReference);
      const variableSyntax = questionNumber ? `question${questionNumber}` : "N/A";

      if (!referencedQuestion) {
        console.warn(`⚠️ Referenced question not found for questionId ${question.questionId}`);
        return question.text.replace(/{variable}|question\d+/g, variableSyntax);
      }

      // Get the question number from the text (e.g., question1 -> 1)
      const match = question.text.match(/question(\d+)/);
      const textQuestionNumber = match ? parseInt(match[1], 10) : null;
      // Verify if the referenced question's position matches the question number
      const expectedNumber = questionNumber;
      // Get the variable value from variableLabel or latest answer
      const variableValue = referencedQuestion.variableLabel || referencedQuestion.answers?.[0]?.answer;

      if (question.text.includes("{variable}")) {
        return question.text.replace("{variable}", variableValue || variableSyntax);
      } else if (textQuestionNumber && textQuestionNumber === expectedNumber) {
        return question.text.replace(/question\d+/g, variableValue || variableSyntax);
      } else {
        console.warn(`⚠️ Question number mismatch for questionId ${question.questionId}: expected question${expectedNumber}, found question${textQuestionNumber}`);
        return question.text.replace(/question\d+/g, variableSyntax);
      }
    }
    // Handle {{questionN-variable-selected}} syntax
    const variableMatch = question.text.match(/{{question(\d+)-variable-selected}}/);
    if (variableMatch) {
      const questionNumber = parseInt(variableMatch[1], 10);
      const singleChoiceQuestions = questions
        .filter((q) => q.type.toLowerCase() === "multiplechoiceone")
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      const targetQuestion = singleChoiceQuestions[questionNumber - 1];
      if (targetQuestion) {
        const selectedValue = targetQuestion.answers?.[0]?.answer || targetQuestion.variableLabel || `question${questionNumber}`;
        return question.text.replace(`{{question${questionNumber}-variable-selected}}`, selectedValue);
      } else {
        console.warn(`⚠️ Question ${questionNumber} not found for variable substitution`);
        return question.text.replace(`{{question${questionNumber}-variable-selected}}`, `question${questionNumber}`);
      }
    }
    return question.text;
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
            <div key={question.questionId} className="p-4 bg-gray-100 rounded-md">
              <p className="text-sm font-medium text-gray-800">
                {index + 1}. {renderQuestionText(question)} {question.required && <span className="text-red-500">*</span>}
              </p>
              <p className="text-xs text-gray-500">
                Type: {question.type === "MultipleChoiceOne" ? (question.variableReference ? "Variable Reference" : question.options.length === 0 ? "Open-Ended" : "Single Choice") : "Multiple Choice"}
              </p>
              {question.type === "MultipleChoiceOne" && question.options.length === 0 ? (
                <div className="mt-2">
                  <textarea
                    placeholder="Your answer..."
                    value={answers[question.questionId] || ""}
                    onChange={(e) => handleAnswerChange(question.questionId, e.target.value)}
                    className="w-full p-2 border rounded-md border-gray-300 text-sm"
                    rows={2}
                    disabled={isLoading}
                  />
                  <button
                    onClick={() => handleSubmitAnswer(question.questionId)}
                    className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-blue-700 disabled:bg-gray-400"
                    disabled={question.required && !answers[question.questionId]?.trim() || isLoading}
                  >
                    Submit Answer
                  </button>
                </div>
              ) : question.options.length > 0 ? (
                <div className="mt-2">
                  {question.options[0]?.input?.length > 0 ? (
                    question.type === "MultipleChoiceOne" ? (
                      <div className="space-y-2">
                        {question.options[0].input.map((inputOption, idx) => (
                          <label key={`${question.questionId}-${inputOption.value}-${idx}`} className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name={`question-${question.questionId}`}
                              value={inputOption.value}
                              checked={selectedOptions[question.questionId]?.includes(inputOption.label.trim()) || false}
                              onChange={() => handleOptionChange(question.questionId, inputOption.label, question.type)}
                              className="h-4 w-4 border-gray-300 rounded"
                              disabled={!inputOption.label || isLoading}
                            />
                            <span className="text-sm text-gray-700">{inputOption.label || "N/A"}</span>
                          </label>
                        ))}
                        <button
                          onClick={() => handleSubmitMultipleChoice(question.questionId, question.type)}
                          className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-blue-700 disabled:bg-gray-400"
                          disabled={question.required && !selectedOptions[question.questionId]?.length || isLoading}
                        >
                          Submit
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {question.options[0].input.map((inputOption, idx) => (
                          <label key={`${question.questionId}-${inputOption.value}-${idx}`} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              value={inputOption.value}
                              checked={selectedOptions[question.questionId]?.includes(inputOption.label.trim()) || false}
                              onChange={() => handleOptionChange(question.questionId, inputOption.label, question.type)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              disabled={!inputOption.label || isLoading}
                            />
                            <span className="text-sm text-gray-700">{inputOption.label || "N/A"}</span>
                          </label>
                        ))}
                        <button
                          onClick={() => handleSubmitMultipleChoice(question.questionId, question.type)}
                          className="mt-2 px-4 py-1 bg-[var(--primary-color)] text-white rounded-md text-sm hover:bg-blue-700 disabled:bg-gray-400"
                          disabled={question.required && !selectedOptions[question.questionId]?.length || isLoading}
                        >
                          Submit
                        </button>
                      </div>
                    )
                  ) : (
                    <p className="text-sm text-gray-500">No valid options available.</p>
                  )}
                </div>
              ) : null}
              {question.answers && question.answers.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-700">Database Answers:</p>
                  <ul className="list-disc pl-5 text-xs text-gray-600">
                    {question.answers.map((answer, idx) => (
                      <li key={idx}>
                        {answer.answer} (by: {answer.userId || "Unknown"}, {new Date(answer.timestamp).toLocaleString()})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuestionPanel;