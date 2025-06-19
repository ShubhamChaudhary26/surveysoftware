"use client";

import React, { useState, useEffect } from "react";
import { FaPlus, FaTrash } from "react-icons/fa";

interface OptionInput {
  label: string;
  value: string;
}

interface Question {
  questionId: string;
  text: string;
  type: string;
  required: boolean;
  options: { optionId: string; input: { label: string; value: string }[]; min?: number; max?: number }[];
}

interface MultiChoiseAnswerProps {
  surveyId: string;
  onQuestionAdded?: () => void;
  onCancel?: () => void;
}

const MultiChoiseAnswer: React.FC<MultiChoiseAnswerProps> = ({ surveyId, onQuestionAdded, onCancel }) => {
  const [text, setText] = useState<string>("");
  const [required, setRequired] = useState<boolean>(false);
  const [options, setOptions] = useState<OptionInput[]>([{ label: "", value: "" }, { label: "", value: "" }]);
  const [min, setMin] = useState<number | undefined>(undefined);
  const [max, setMax] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isFetching, setIsFetching] = useState<boolean>(false);

  // Validation function for options
  const areOptionsValid = () => {
    const valid = options.length >= 2 && options.every((opt) => opt.label.trim().length > 0 && opt.value.trim().length > 0);
    console.log("🔍 Options validation:", { options, valid });
    return valid;
  };

  // Fetch questions for the survey
  const fetchQuestions = async () => {
    setIsFetching(true);
    try {
      console.log(`📡 Fetching questions for surveyId: ${surveyId}`);
      const response = await fetch(`http://localhost:5000/api/surveys/${surveyId}/questions`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      console.log("📥 Fetch questions response status:", response.status);
      console.log("📥 Fetch questions response headers:", response.headers.get("content-type"));

      if (!response.ok) {
        const errorData = await response.text();
        console.error("❌ Fetch questions error:", errorData);
        throw new Error(errorData || `HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();
      console.log("✅ Fetched questions:", JSON.stringify(data, null, 2));
      const mcQuestions = data.filter((q: Question) => q.type === "MultipleChoiceOne");
      setQuestions(mcQuestions);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to fetch questions");
      console.error("❌ Fetch questions error:", err.message, err.stack);
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    if (surveyId) fetchQuestions();
  }, [surveyId]);

  const addOption = () => {
    setOptions([...options, { label: "", value: "" }]);
    console.log("➕ Added new option:", JSON.stringify([...options, { label: "", value: "" }], null, 2));
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      const newOptions = options.filter((_, i) => i !== index);
      setOptions(newOptions);
      console.log("🗑️ Removed option at index", index, "New options:", JSON.stringify(newOptions, null, 2));
    }
  };

  const updateOption = (index: number, field: keyof OptionInput, value: string) => {
    const newOptions = [...options];
    newOptions[index][field] = value;
    setOptions(newOptions);
    console.log("✏️ Updated option at index", index, "Field:", field, "Value:", value, "New options:", JSON.stringify(newOptions, null, 2));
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

    if (!areOptionsValid()) {
      setError("At least two options with non-empty labels and values are required.");
      setIsLoading(false);
      return;
    }

    try {
      console.log("📤 Sending question to backend:", { surveyId, text, type: "MultipleChoiceOne", required });
      const questionResponse = await fetch(
        `http://localhost:5000/api/surveys/${surveyId}/questions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, type: "MultipleChoiceOne", required }),
        }
      );

      console.log("📥 Question response status:", questionResponse.status);
      console.log("📥 Question response headers:", questionResponse.headers.get("content-type"));

      if (!questionResponse.ok) {
        const errorData = await questionResponse.text();
        console.error("❌ Question response error:", errorData);
        throw new Error(errorData || `HTTP error! Status: ${questionResponse.status}`);
      }

      const question = await questionResponse.json();
      console.log("✅ Created question:", JSON.stringify(question, null, 2));

      if (!question.questionId) {
        throw new Error("Question ID not returned from backend");
      }

      const optionsPayload = options.map((opt) => ({
        input: [{ label: opt.label.trim(), value: opt.value.trim() }],
        min: min !== undefined && !isNaN(min) ? min : 1,
        max: max !== undefined && !isNaN(max) ? max : 5,
      }));

      console.log("📤 Sending options to backend:", {
        surveyId,
        questionId: question.questionId,
        optionsPayload: JSON.stringify(optionsPayload, null, 2),
      });

      const optionsResponse = await fetch(
        `http://localhost:5000/api/surveys/${surveyId}/questions/${question.questionId}/options`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(optionsPayload),
        }
      );

      console.log("📥 Options response status:", optionsResponse.status);
      console.log("📥 Options response headers:", optionsResponse.headers.get("content-type"));

      if (!optionsResponse.ok) {
        const errorData = await optionsResponse.text();
        console.error("❌ Options response error:", errorData);
        throw new Error(errorData || `HTTP error! Status: ${optionsResponse.status}`);
      }

      const createdOptions = await optionsResponse.json();
      console.log("✅ Created options:", JSON.stringify(createdOptions, null, 2));

      setSuccess("Multiple Choice question added successfully!");
      setText("");
      setRequired(false);
      setOptions([{ label: "", value: "" }, { label: "", value: "" }]);
      setMin(undefined);
      setMax(undefined);
      setQuestions([...questions, { ...question, options: createdOptions.options || createdOptions }]);
      onQuestionAdded?.();
    } catch (err: any) {
      setError(err.message || "Failed to add question/options");
      console.error("❌ Fetch error:", err.message, err.stack);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6 max-w-lg w-full">
      <h3 className="text-xl font-bold text-[var(--primary-color)] mb-4">
        Add Multiple Choice (One Answer) Question
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="questionText" className="block text-sm font-medium text-gray-700">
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

        <div>
          <label className="block text-sm font-medium text-gray-700">Options</label>
          {options.map((option, index) => (
            <div key={index} className="flex space-x-2 mt-2">
              <input
                type="text"
                value={option.label}
                onChange={(e) => updateOption(index, "label", e.target.value)}
                placeholder="Option label"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
                disabled={isLoading}
              />
              <input
                type="text"
                value={option.value}
                onChange={(e) => updateOption(index, "value", e.target.value)}
                placeholder="Option value"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
                disabled={isLoading}
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeOption(index)}
                  className="text-red-500 px-2 hover:text-red-700"
                  disabled={isLoading}
                >
                  <FaTrash />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addOption}
            className="mt-2 text-[var(--primary-color)] underline hover:text-opacity-80"
            disabled={isLoading}
          >
            <FaPlus className="inline mr-1" /> Add Option
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="min" className="block text-sm font-medium text-gray-700">
              Min Value (Optional)
            </label>
            <input
              id="min"
              type="number"
              value={min ?? ""}
              onChange={(e) => setMin(e.target.value ? Number(e.target.value) : undefined)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
              placeholder="Enter min value"
              disabled={isLoading}
            />
          </div>
          <div>
            <label htmlFor="max" className="block text-sm font-medium text-gray-700">
              Max Value (Optional)
            </label>
            <input
              id="max"
              type="number"
              value={max ?? ""}
              onChange={(e) => setMax(e.target.value ? Number(e.target.value) : undefined)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
              placeholder="Enter max value"
              disabled={isLoading}
            />
          </div>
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
          <label htmlFor="required" className="ml-2 block text-sm font-medium text-gray-700">
            Required
          </label>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {success && <p className="text-green-500 text-sm">{success}</p>}

        <div className="flex space-x-4">
          <button
            type="submit"
            disabled={isLoading || !text.trim() || !areOptionsValid()}
            className={`flex-1 bg-[var(--primary-color)] text-white py-2 px-4 rounded-md hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] focus:ring-opacity-50 ${
              isLoading || !text.trim() || !areOptionsValid() ? "opacity-50 cursor-not-allowed" : ""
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

      <div className="mt-6">
        <h4 className="text-lg font-semibold text-[var(--primary-color)] mb-2">
          Multiple Choice Questions
        </h4>
        {isFetching ? (
          <p className="text-gray-500">Loading questions...</p>
        ) : questions.length === 0 ? (
          <p className="text-gray-500">No Multiple Choice questions found for this survey.</p>
        ) : (
          <ul className="space-y-2">
            {questions.map((question) => (
              <li key={question.questionId} className="p-3 bg-gray-100 rounded-md">
                <p className="text-sm font-medium text-gray-800">
                  {question.text} {question.required && <span className="text-red-500">*</span>}
                </p>
                <p className="text-xs text-gray-600">Type: Multiple Choice (One Answer)</p>
                {question.options.length > 0 && (
                  <ul className="ml-4 mt-1 list-disc text-sm text-gray-600">
                    {question.options.flatMap((opt) =>
                      opt.input.map((input, i) => (
                        <li key={`${opt.optionId}-${i}`}>
                          {input.label} ({input.value})
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MultiChoiseAnswer;