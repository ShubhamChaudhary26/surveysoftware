"use client";

import React, { useState, useEffect } from "react";
import { FaPlus, FaTrash } from "react-icons/fa";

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
}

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

interface SingleChoiceFormProps {
  surveyId: string;
  onQuestionAdded?: () => void;
  onCancel?: () => void;
}

const SingleChoiceForm: React.FC<SingleChoiceFormProps> = ({ surveyId, onQuestionAdded, onCancel }) => {
  const [text, setText] = useState<string>("");
  const [required, setRequired] = useState<boolean>(false);
  const [options, setOptions] = useState<InputOption[]>([
    { label: "", value: "", isSelected: false, isVisible: true, isRequired: false },
    { label: "", value: "", isSelected: false, isVisible: true, isRequired: false },
  ]);
  const [error, setError] = useState<string | undefined>(undefined);
  const [success, setSuccess] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Validate options
  const areOptionsValid = () => {
    const valid = options.length >= 2 && options.every((opt) => opt.label.trim().length > 0 && opt.value.trim().length > 0);
    console.log("🔍 Options validation:", { options, valid });
    return valid;
  };

  const addOption = () => {
    setOptions([...options, { label: "", value: "", isSelected: false, isVisible: true, isRequired: false }]);
    console.log("➕ Added new option:", JSON.stringify([...options, { label: "", value: "", isSelected: false, isVisible: true, isRequired: false }], null, 2));
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      const newOptions = options.filter((_, i) => i !== index);
      setOptions(newOptions);
      console.log("🗑️ Removed option at index", index, "New options:", JSON.stringify(newOptions, null, 2));
    }
  };

  const updateOption = (index: number, field: keyof InputOption, value: string) => {
    const newOptions = [...options];
    // Type assertion to avoid "Type 'string' is not assignable to type 'never'"
    (newOptions[index][field] as unknown as string) = value;
    setOptions(newOptions);
    console.log("✏️ Updated option at index", index, "Field:", field, "Value:", value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    setSuccess(undefined);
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
      // Create Question
      const questionPayload = {
        surveyId,
        text,
        type: "MultipleChoiceOne",
        IsRequired: required,
        options: [],
      };
      console.log("📤 Sending question to backend:", JSON.stringify(questionPayload, null, 2));
      const questionResponse = await fetch(`http://localhost:5000/api/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(questionPayload),
        signal: AbortSignal.timeout(5000),
      });

      if (!questionResponse.ok) {
        const errorData = await questionResponse.json();
        console.error("❌ Question creation error:", JSON.stringify(errorData, null, 2));
        throw new Error(errorData.message || `HTTP error! Status: ${questionResponse.status}`);
      }

      const questionData = await questionResponse.json();
      const question = questionData.question;
      console.log("✅ Created question:", JSON.stringify(question, null, 2));

      if (!question._id) {
        throw new Error("Question ID not returned from backend");
      }

      // Create Options
      const optionsPayload = {
        questionId: question._id,
        input: options.map((opt) => ({
          label: opt.label.trim(),
          value: opt.value.trim(),
          isSelected: false,
          isVisible: true,
          isRequired: false,
        })),
        min: 1,
        max: 1,
      };
      console.log("📤 Sending options to backend:", JSON.stringify(optionsPayload, null, 2));
      const optionsResponse = await fetch(`http://localhost:5000/api/options`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(optionsPayload),
        signal: AbortSignal.timeout(5000),
      });

      if (!optionsResponse.ok) {
        const errorData = await optionsResponse.json();
        console.error("❌ Options creation error:", JSON.stringify(errorData, null, 2));
        throw new Error(errorData.message || `HTTP error! Status: ${optionsResponse.status}`);
      }

      const createdOption = await optionsResponse.json();
      console.log("✅ Created options:", JSON.stringify(createdOption, null, 2));

      // Update Question with Option ID
      const updateQuestionResponse = await fetch(`http://localhost:5000/api/questions/${question._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyId,
          text,
          type: "MultipleChoiceOne",
          IsRequired: required,
          options: [createdOption.option._id],
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!updateQuestionResponse.ok) {
        const errorData = await updateQuestionResponse.json();
        console.error("❌ Question update error:", JSON.stringify(errorData, null, 2));
        throw new Error(errorData.message || `HTTP error! Status: ${updateQuestionResponse.status}`);
      }

      console.log("✅ Updated question with options");

      setSuccess("Single Choice question added successfully!");
      setText("");
      setRequired(false);
      setOptions([
        { label: "", value: "", isSelected: false, isVisible: true, isRequired: false },
        { label: "", value: "", isSelected: false, isVisible: true, isRequired: false },
      ]);
      onQuestionAdded?.();
    } catch (err: any) {
      setError(err.message || "Failed to add question/options");
      console.error("❌ Submit error:", err.message, err.stack);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6 max-w-lg w-full">
      <h3 className="text-xl font-bold text-[var(--primary-color)] mb-4">Add Single Choice Question</h3>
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
            placeholder="e.g., What is your favorite color?"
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
    </div>
  );
};

export default SingleChoiceForm;