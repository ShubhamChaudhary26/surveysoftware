"use client";

import React, { useState, useEffect } from "react";

interface Question {
  questionId: string;
  text: string;
  type: string;
  required: boolean;
  options: { optionId: string; input: { label: string; value: string }[]; min?: number; max?: number }[];
}

interface LongAnswerFormProps {
  surveyId: string;
  onQuestionAdded?: () => void;
  onCancel?: () => void; // Added for consistency with other components
}

const LongAnswerForm: React.FC<LongAnswerFormProps> = ({ surveyId, onQuestionAdded, onCancel }) => {
  const [text, setText] = useState<string>("");
  const [required, setRequired] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isFetching, setIsFetching] = useState<boolean>(false);

  // Fetch questions for the survey
  const fetchQuestions = async () => {
    setIsFetching(true);
    try {
      console.log(`Fetching questions for surveyId: ${surveyId}`);
      const response = await fetch(`http://localhost:5000/api/surveys/${surveyId}/questions`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      console.log("Fetch questions response status:", response.status);
      console.log("Fetch questions response headers:", response.headers.get("content-type"));

      if (!response.ok) {
        const errorData = await response.text();
        console.error("Fetch questions error:", errorData);
        throw new Error(errorData || `HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();
      console.log("Fetched questions:", data);
      // Filter for Long Answer questions only
      const longAnswerQuestions = data.filter((q: Question) => q.type === "open");
      setQuestions(longAnswerQuestions);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to fetch questions");
      console.error("Fetch questions error:", err.message, err.stack);
    } finally {
      setIsFetching(false);
    }
  };

  // Fetch questions when component mounts or surveyId changes
  useEffect(() => {
    if (surveyId) fetchQuestions();
  }, [surveyId]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    // Validate inputs
    if (!text.trim()) {
      setError("Question text is required.");
      setIsLoading(false);
      return;
    }

    try {
      // Create the question
      console.log("Sending question to backend:", { surveyId, text, type: "open", required });
      const questionResponse = await fetch(
        `http://localhost:5000/api/surveys/${surveyId}/questions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, type: "open", required }),
        }
      );

      console.log("Question response status:", questionResponse.status);
      console.log("Question response headers:", questionResponse.headers.get("content-type"));

      if (!questionResponse.ok) {
        const errorData = await questionResponse.text();
        console.error("Question response error:", errorData);
        throw new Error(errorData || `HTTP error! Status: ${questionResponse.status}`);
      }

      const question = await questionResponse.json();
      console.log("Created question:", question);

      setSuccess("Question added successfully!");
      setText("");
      setRequired(false);
      // Update questions list locally
      setQuestions([...questions, question]);
      onQuestionAdded?.();
    } catch (err: any) {
      setError(err.message || "Failed to add question");
      console.error("Fetch error:", err.message, err.stack);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6 max-w-lg w-full">
      <h3 className="text-xl font-bold text-[var(--primary-color)] mb-4">
        Add Long Answer Question
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="questionText"
            className="block text-sm font-medium text-gray-700"
          >
            Question Text
          </label>
          <textarea
            id="questionText"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
            placeholder="Enter your question"
            rows={3}
            disabled={isLoading}
          />
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="required"
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
            className="h-4 w-4 text-[var(--primary-color)] focus:ring-[var(--primary-color)] border-gray-300 rounded"
            disabled={isLoading}
          />
          <label
            htmlFor="required"
            className="ml-2 block text-sm font-medium text-gray-700"
          >
            Required
          </label>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {success && <p className="text-green-500 text-sm">{success}</p>}

        <div className="flex space-x-4">
          <button
            type="submit"
            disabled={isLoading}
            className={`flex-1 bg-[var(--primary-color)] text-white py-2 px-4 rounded-md hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] focus:ring-opacity-50 ${
              isLoading ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {isLoading ? "Adding..." : "Add Question"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none"
            disabled={isLoading}
          >
            Cancel
          </button>
        </div>
      </form>

      {/* Display fetched questions */}
      <div className="mt-6">
        <h4 className="text-lg font-semibold text-[var(--primary-color)] mb-2">
          Long Answer Questions
        </h4>
        {isFetching ? (
          <p className="text-gray-500">Loading questions...</p>
        ) : questions.length === 0 ? (
          <p className="text-gray-500">No Long Answer questions found for this survey.</p>
        ) : (
          <ul className="space-y-2">
            {questions.map((question) => (
              <li
                key={question.questionId}
                className="p-3 bg-gray-100 rounded-md"
              >
                <p className="text-sm font-medium text-gray-800">
                  {question.text} {question.required && <span className="text-red-500">*</span>}
                </p>
                <p className="text-xs text-gray-600">Type: Long Answer</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default LongAnswerForm;