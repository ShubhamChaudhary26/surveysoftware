"use client";

import React, { useState, useEffect, useRef } from "react";

interface Question {
  _id: string;
  surveyId: string;
  text: string;
  type: "MultipleChoiceOne" | "MultipleChoiceMany" | string;
  IsRequired: boolean;
  options: string[];
  createdAt: string;
}

interface QuestionResponse {
  success: boolean;
  questions: Question[];
}

interface VariableChoiceFormProps {
  surveyId: string;
  onQuestionAdded?: () => void;
  onCancel?: () => void;
}

const VariableChoiceForm: React.FC<VariableChoiceFormProps> = ({ surveyId, onQuestionAdded, onCancel }) => {
  const [text, setText] = useState<string>("");
  const [required, setRequired] = useState<boolean>(false);
  const [referenceQuestionId, setReferenceQuestionId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  // Fetch questions for survey
  const fetchQuestions = async (retries = 3, delay = 1000): Promise<void> => {
    if (!surveyId) {
      setError("Invalid survey ID.");
      console.error("❌ Invalid surveyId:", surveyId);
      setIsFetching(false);
      return;
    }

    setIsFetching(true);
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`📡 Fetching questions for surveyId: ${surveyId} (Attempt ${attempt})`);
        const response = await fetch(`http://localhost:5000/api/questions/survey/${surveyId}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(5000),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `HTTP error! Status: ${response.status}`);
        }

        const data: QuestionResponse = await response.json();
        console.log("✅ Fetched questions:", JSON.stringify(data.questions, null, 2));
        const singleChoiceQuestions = data.questions
          .filter((q: Question) => q.type.toLowerCase() === "multiplechoiceone")
          .sort((a: Question, b: Question) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        setQuestions(singleChoiceQuestions);
        setError(null);
        setIsFetching(false);
        return;
      } catch (err: any) {
        console.error(`❌ Fetch attempt ${attempt} failed:`, err.message);
        if (attempt === retries) {
          setError(`Failed to fetch questions: ${err.message}`);
          setIsFetching(false);
        }
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  };

  useEffect(() => {
    if (surveyId) fetchQuestions();
  }, [surveyId]);

  // Get question number for variable syntax (e.g., question1)
  const getQuestionNumber = (questionId: string) => {
    const index = questions.findIndex((q) => q._id === questionId);
    return index >= 0 ? index + 1 : null;
  };

  // Handle inserting variable syntax
  const handleInsertVariable = () => {
    if (!referenceQuestionId) {
      setError("Select a reference question first.");
      return;
    }
    const questionNumber = getQuestionNumber(referenceQuestionId);
    if (!questionNumber) {
      setError("Invalid question selected.");
      return;
    }
    const variableSyntax = `question${questionNumber}`;
    if (textAreaRef.current) {
      const textarea = textAreaRef.current;
      const start = textarea.selectionStart || 0;
      const end = textarea.selectionEnd || 0;
      const newText = text.slice(0, start) + `{${variableSyntax}}` + text.slice(end);
      setText(newText);
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + variableSyntax.length + 2;
      console.log("📝 Inserted variable:", variableSyntax);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    if (!text.trim()) {
      setError("Question text is required.");
      setIsLoading(false);
      return;
    }

    if (text.includes("{question") && !referenceQuestionId) {
      setError("Select a reference question for the variable.");
      setIsLoading(false);
      return;
    }

    try {
      console.log("📤 Sending question:", { surveyId, text, type: "MultipleChoiceOne", IsRequired: required });
      const questionResponse = await fetch(`http://localhost:5000/api/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyId,
          text, // Save questionX syntax in text
          type: "MultipleChoiceOne",
          IsRequired: required,
          options: [],
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!questionResponse.ok) {
        const errorData = await questionResponse.json();
        console.error("❌ Question creation error:", JSON.stringify(errorData, null, 2));
        throw new Error(errorData.message || `HTTP error! Status: ${questionResponse.status}`);
      }

      const question = await questionResponse.json();
      console.log("✅ Created question:", JSON.stringify(question, null, 2));

      setSuccess("Question added successfully!");
      setText("");
      setRequired(false);
      setReferenceQuestionId("");
      onQuestionAdded?.();
      setTimeout(() => fetchQuestions(), 500);
    } catch (err: any) {
      setError(err.message || "Failed to add question.");
      console.error("❌ POST error:", err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6 max-w-lg w-full">
      <h3 className="text-xl font-bold text-blue-600 mb-6">Add Variable Question</h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="referenceQuestion" className="block text-sm font-medium text-gray-700">
            Reference Question
          </label>
          <select
            id="referenceQuestion"
            value={referenceQuestionId}
            onChange={(e) => setReferenceQuestionId(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            disabled={isLoading || isFetching}
          >
            <option value="">Select a question</option>
            {questions.map((q, index) => (
              <option key={q._id} value={q._id}>
                Question {index + 1}: {q.text}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="questionText" className="block text-sm font-medium text-gray-700">
            Question Text
          </label>
          <div className="relative">
            <textarea
              id="questionText"
              ref={textAreaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              placeholder="e.g., How satisfied are you with {question1}?"
              rows={3}
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={handleInsertVariable}
              className="absolute bottom-2 right-2 bg-blue-100 text-blue-600 px-3 py-1 rounded-md hover:bg-blue-200 text-sm"
              disabled={isLoading || !referenceQuestionId}
            >
              Insert Variable
            </button>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="required"
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            disabled={isLoading}
          />
          <label htmlFor="required" className="block text-sm font-medium text-gray-700">
            Required
          </label>
        </div>
        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        {success && <p className="text-green-600 text-sm mt-2">{success}</p>}
        <div className="flex space-x-2">
          <button
            type="submit"
            disabled={isLoading || !text.trim()}
            className={`flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              isLoading || !text.trim() ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {isLoading ? "Adding..." : "Add Question"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-300 text-gray-600 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none"
            disabled={isLoading}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default VariableChoiceForm;