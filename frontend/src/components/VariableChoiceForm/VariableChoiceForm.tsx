"use client";

import React, { useState, useEffect, useRef } from "react";

interface Question {
  questionId: string;
  text: string;
  type: "MultipleChoiceOne";
  required: boolean;
  createdAt: string;
  variable?: string;
  variableReference?: string;
  variableLabel?: string;
  answers?: { userId: string; answer: string; timestamp: string }[];
}

interface VariableChoiceFormProps {
  surveyId: string;
  onQuestionAdded?: () => void;
  onCancel?: () => void;
}

const VariableChoiceForm: React.FC<VariableChoiceFormProps> = ({ surveyId, onQuestionAdded, onCancel }) => {
  const [questionType, setQuestionType] = useState<"OpenEnded" | "VariableReference">("OpenEnded");
  const [text, setText] = useState<string>("");
  const [required, setRequired] = useState<boolean>(false);
  const [variableReference, setVariableReference] = useState<string>("");
  const [openQuestionText, setOpenQuestionText] = useState<string>("");
  const [openQuestionRequired, setOpenQuestionRequired] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  // Check for circular references
  const hasCircularReference = (questionId: string, refId: string, questions: Question[]): boolean => {
    const visited = new Set<string>();
    let currentId = refId;

    while (currentId) {
      if (visited.has(currentId)) return true; // Circular reference detected
      if (currentId === questionId) return true; // Self-reference
      visited.add(currentId);
      const question = questions.find((q) => q.questionId === currentId);
      currentId = question?.variableReference || "";
    }
    return false;
  };

  // Fetch Single Choice questions for variable reference
  const fetchQuestions = async (retries = 3, delay = 1000): Promise<void> => {
    if (!surveyId) {
      setError("Invalid survey ID. Please select a survey first.");
      console.error("❌ Invalid surveyId:", surveyId);
      setIsFetching(false);
      return;
    }

    setIsFetching(true);
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`📡 Fetching questions for surveyId: ${surveyId} (Attempt ${attempt})`);
        const response = await fetch(`http://localhost:5000/api/surveys/${surveyId}/questions`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(5000),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const errorMessage = errorData.message || `HTTP error! Status: ${response.status}`;
          console.error("❌ Fetch questions error:", errorMessage);
          throw new Error(errorMessage);
        }

        const data = await response.json();
        console.log("✅ Fetched questions:", JSON.stringify(data, null, 2));
        // Filter MultipleChoiceOne questions, sort by createdAt or questionId
        const singleChoiceQuestions = data
          .filter((q: Question) => q.type.toLowerCase() === "multiplechoiceone")
          .sort((a: Question, b: Question) => {
            if (a.createdAt && b.createdAt) return a.createdAt.localeCompare(b.createdAt);
            return a.questionId.localeCompare(b.questionId); // Fallback to questionId
          });
        console.log("🔍 Filtered and sorted single choice questions:", JSON.stringify(singleChoiceQuestions, null, 2));
        setQuestions(singleChoiceQuestions);
        if (singleChoiceQuestions.length === 0 && questionType === "VariableReference") {
          setError("No Single Choice questions found. Create one first to use variables.");
        } else {
          setError(null);
        }
        setIsFetching(false);
        return;
      } catch (err: any) {
        console.error(`❌ Fetch questions attempt ${attempt} failed:`, err.message, err.stack);
        if (attempt === retries) {
          setError(`Failed to fetch questions after ${retries} attempts: ${err.message}`);
          setIsFetching(false);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  };

  useEffect(() => {
    if (surveyId) fetchQuestions();
  }, [surveyId]);

  // Get question number based on index in sorted questions
  const getQuestionNumber = (questionId: string) => {
    const index = questions.findIndex((q) => q.questionId === questionId);
    return index >= 0 ? index + 1 : null;
  };

  // Handle Import Variable
  const handleImportVariable = () => {
    if (!variableReference) {
      setError("Please select a Single Choice question first.");
      return;
    }
    const questionNumber = getQuestionNumber(variableReference);
    if (!questionNumber) {
      setError("Invalid question selected.");
      return;
    }
    if (hasCircularReference("", variableReference, questions)) {
      setError("Circular reference detected in variable selection.");
      return;
    }
    const variableSyntax = `question${questionNumber}`;
    if (textAreaRef.current) {
      const textarea = textAreaRef.current;
      const startPos = textarea.selectionStart || 0;
      const endPos = textarea.selectionEnd || 0;
      const newText = text.slice(0, startPos) + variableSyntax + text.slice(endPos);
      setText(newText);
      console.log("📝 Inserted variable syntax:", variableSyntax);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = startPos + variableSyntax.length;
        textarea.focus();
      }, 0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    if (questionType === "OpenEnded") {
      if (!openQuestionText.trim()) {
        setError("Question text is required.");
        setIsLoading(false);
        return;
      }

      try {
        console.log("📤 Sending open-ended question to backend:", {
          surveyId,
          text: openQuestionText,
          type: "MultipleChoiceOne",
          required: openQuestionRequired,
        });
        const questionResponse = await fetch(`http://localhost:5000/api/surveys/${surveyId}/questions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: openQuestionText,
            type: "MultipleChoiceOne",
            required: openQuestionRequired,
            options: [], // No options for open-ended
          }),
          signal: AbortSignal.timeout(5000),
        });

        if (!questionResponse.ok) {
          const errorData = await questionResponse.json();
          console.error("❌ Question creation error:", JSON.stringify(errorData, null, 2));
          throw new Error(errorData.message || `HTTP error! Status: ${questionResponse.status}`);
        }

        const question = await questionResponse.json();
        console.log("✅ Created open-ended question:", JSON.stringify(question, null, 2));

        setSuccess("Open-Ended question added successfully!");
        setOpenQuestionText("");
        setOpenQuestionRequired(false);
        onQuestionAdded?.();
        setTimeout(() => fetchQuestions(), 500); // Delay to ensure backend sync
      } catch (err: any) {
        setError(err.message || "Failed to add question. Check backend logs.");
        console.error("❌ POST error:", err.message, err.stack);
      } finally {
        setIsLoading(false);
      }
    } else {
      if (!text.trim()) {
        setError("Question text is required.");
        setIsLoading(false);
        return;
      }

      if ((text.includes("{variable}") || text.match(/question\d+/)) && !variableReference) {
        setError("Please select a Single Choice question to reference for the variable.");
        setIsLoading(false);
        return;
      }

      if (variableReference && hasCircularReference("", variableReference, questions)) {
        setError("Circular reference detected in variable selection.");
        setIsLoading(false);
        return;
      }

      try {
        console.log("📤 Sending variable reference question to backend:", {
          surveyId,
          text,
          type: "MultipleChoiceOne",
          required,
          variableReference,
        });
        const questionResponse = await fetch(`http://localhost:5000/api/surveys/${surveyId}/questions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            type: "MultipleChoiceOne",
            required,
            variableReference,
            options: [], // No options for variable reference
          }),
          signal: AbortSignal.timeout(5000),
        });

        if (!questionResponse.ok) {
          const errorData = await questionResponse.json();
          console.error("❌ Question creation error:", JSON.stringify(errorData, null, 2));
          throw new Error(errorData.message || `HTTP error! Status: ${questionResponse.status}`);
        }

        const question = await questionResponse.json();
        console.log("✅ Created variable reference question:", JSON.stringify(question, null, 2));

        setSuccess("Variable Reference question added successfully!");
        setText("");
        setRequired(false);
        setVariableReference("");
        onQuestionAdded?.();
        setTimeout(() => fetchQuestions(), 500); // Delay to ensure backend sync
      } catch (err: any) {
        setError(err.message || "Failed to add question. Check backend logs.");
        console.error("❌ POST error:", err.message, err.stack);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6 max-w-lg w-full">
      <h3 className="text-xl font-bold text-blue-600 mb-6">
        Add {questionType === "OpenEnded" ? "Open-Ended" : "Variable Reference"} Question
      </h3>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">Question Type</label>
        <select
          value={questionType}
          onChange={(e) => setQuestionType(e.target.value as "OpenEnded" | "VariableReference")}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          disabled={isLoading}
        >
          <option value="OpenEnded">Open-Ended</option>
          <option value="VariableReference">Variable Reference</option>
        </select>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        {questionType === "OpenEnded" ? (
          <div>
            <label htmlFor="openQuestionText" className="block text-sm font-medium text-gray-700">
              Question Text
            </label>
            <textarea
              id="openQuestionText"
              value={openQuestionText}
              onChange={(e) => setOpenQuestionText(e.target.value)}
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              placeholder="e.g., Which mobile brand did you purchase?"
              rows={3}
              disabled={isLoading}
            />
            <div className="flex items-center space-x-2 mt-4">
              <input
                type="checkbox"
                id="openRequired"
                checked={openQuestionRequired}
                onChange={(e) => setOpenQuestionRequired(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={isLoading}
              />
              <label htmlFor="openRequired" className="block text-sm font-medium text-gray-700">
                Required
              </label>
            </div>
          </div>
        ) : (
          <>
            <div className="relative">
              <label htmlFor="questionText" className="block text-sm font-medium text-gray-700">
                Question Text (Use {'{variable}'} or questionX for previous answer)
              </label>
              <textarea
                id="questionText"
                value={text}
                onChange={(e) => setText(e.target.value)}
                ref={textAreaRef}
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="e.g., How was your experience with question1?"
                rows={3}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={handleImportVariable}
                className="absolute bottom-2 right-2 bg-blue-100 text-blue-600 px-3 py-1 rounded-md hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                disabled={isLoading || variableReference === ""}
              >
                Import Variable
              </button>
            </div>
            <div>
              <label htmlFor="variableReference" className="block text-sm font-medium text-gray-700">
                Reference Previous Single Choice Question (Optional for variable)
              </label>
              <select
                id="variableReference"
                value={variableReference}
                onChange={(e) => setVariableReference(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                disabled={isLoading || isFetching || questions.length === 0}
              >
                <option value="">Select a question</option>
                {questions.map((q, index) => (
                  <option key={q.questionId} value={q.questionId}>
                    Question {index + 1}: {q.text}
                  </option>
                ))}
              </select>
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
          </>
        )}

        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        {success && <p className="text-green-600 text-sm mt-2">{success}</p>}

        <div className="flex space-x-2">
          <button
            type="submit"
            disabled={Boolean(isLoading || (questionType === "OpenEnded" ? !openQuestionText.trim() : !text.trim() || ((text.includes("{variable}") || text.match(/question\d+/)) && !variableReference)))}
            className={`flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              isLoading || (questionType === "OpenEnded" ? !openQuestionText.trim() : !text.trim() || ((text.includes("{variable}") || text.match(/question\d+/)) && !variableReference))
                ? "opacity-50 cursor-not-allowed"
                : ""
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