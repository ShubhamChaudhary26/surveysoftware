"use client";

import React, { useState, useEffect } from "react";
import { FaPlus, FaTrash } from "react-icons/fa";

interface InputOption {
  label: string;
  value: string;
  isSelected: boolean;
  isVisible: boolean;
  isRequired: boolean;
  goTo?: string;
}

interface Question {
  _id: string;
  surveyId: string;
  text: string;
  name: string;
  type: "MultipleChoiceOne" | "LongAnswer";
  isRequired: boolean;
  options: { input: InputOption[] }[];
  goTo?: { [key: string]: string };
  visibleIf?: { question: string; value?: string };
  createdAt: string;
}

interface SingleChoiceFormProps {
  surveyId: string;
  onQuestionAdded?: (question: Question) => void;
  onCancel?: () => void;
}

const SingleChoiceForm: React.FC<SingleChoiceFormProps> = ({ surveyId, onQuestionAdded, onCancel }) => {
  const [text, setText] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [type, setType] = useState<"MultipleChoiceOne" | "LongAnswer">("MultipleChoiceOne");
  const [isRequired, setIsRequired] = useState<boolean>(false);
  const [options, setOptions] = useState<InputOption[]>([
    { label: "", value: "", isSelected: false, isVisible: true, isRequired: false, goTo: "" },
    { label: "", value: "", isSelected: false, isVisible: true, isRequired: false, goTo: "" },
  ]);
  const [visibleIf, setVisibleIf] = useState<{ question: string; value: string } | null>(null);
  const [error, setError] = useState<string | undefined>(undefined);
  const [success, setSuccess] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Load existing questions from localStorage
  const [existingQuestions, setExistingQuestions] = useState<Question[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`survey-${surveyId}-questions`);
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(`survey-${surveyId}-questions`, JSON.stringify(existingQuestions));
    }
  }, [existingQuestions, surveyId]);

  const areOptionsValid = (): boolean => {
    if (type === "LongAnswer") return true;
    const labels = options.map((opt) => opt.label.trim());
    const values = options.map((opt) => opt.value.trim());
    const hasDuplicates = new Set(labels).size !== labels.length || new Set(values).size !== values.length;
    const goToValid = options.every((opt) => !opt.goTo || existingQuestions.some((q) => q.name === opt.goTo));
    return (
      options.length >= 2 &&
      labels.every((l) => l.length > 0) &&
      values.every((v) => v.length > 0) &&
      !hasDuplicates &&
      goToValid
    );
  };

  const isVisibleIfValid = (): boolean => {
    if (!visibleIf) return true;
    return (
      Boolean(visibleIf.question) &&
      existingQuestions.some((q) => q.name === visibleIf.question) &&
      visibleIf.value.trim().length > 0
    );
  };

  const addOption = () => {
    setOptions([...options, { label: "", value: "", isSelected: false, isVisible: true, isRequired: false, goTo: "" }]);
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index: number, field: keyof InputOption, value: string) => {
    setOptions((prev) => prev.map((opt, i) => (i === index ? { ...opt, [field]: value } : opt)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    setSuccess(undefined);
    setIsLoading(true);

    if (!text.trim() || !name.trim()) {
      setError("Question text and unique name are required.");
      setIsLoading(false);
      return;
    }

    if (existingQuestions.some((q) => q.name === name.trim())) {
      setError("Question name must be unique.");
      setIsLoading(false);
      return;
    }

    if (type === "MultipleChoiceOne" && !areOptionsValid()) {
      setError("At least two unique options with non-empty labels and values are required. Ensure goTo targets exist.");
      setIsLoading(false);
      return;
    }

    if (!isVisibleIfValid()) {
      setError("Invalid visibleIf condition: Select an existing question and provide a valid value.");
      setIsLoading(false);
      return;
    }

    const goTo = type === "MultipleChoiceOne" ? options.reduce((acc, opt) => {
      if (opt.goTo) acc[opt.value] = opt.goTo;
      return acc;
    }, {} as { [key: string]: string }) : undefined;

    const newQuestion: Question = {
      _id: `local-${Date.now()}`,
      surveyId,
      text: text.trim(),
      name: name.trim(),
      type,
      isRequired,
      options: type === "MultipleChoiceOne" ? [
        {
          input: options.map((opt) => ({
            label: opt.label.trim(),
            value: opt.value.trim(),
            isSelected: false,
            isVisible: true,
            isRequired: false,
          })),
        },
      ] : [],
      goTo: Object.keys(goTo || {}).length > 0 ? goTo : undefined,
      visibleIf: visibleIf ? { question: visibleIf.question, value: visibleIf.value } : undefined,
      createdAt: new Date().toISOString(),
    };

    setExistingQuestions((prev) => [...prev, newQuestion]);
    setSuccess("Question added successfully!");
    setText("");
    setName("");
    setType("MultipleChoiceOne");
    setIsRequired(false);
    setOptions([
      { label: "", value: "", isSelected: false, isVisible: true, isRequired: false, goTo: "" },
      { label: "", value: "", isSelected: false, isVisible: true, isRequired: false, goTo: "" },
    ]);
    setVisibleIf(null);
    onQuestionAdded?.(newQuestion);
    setIsLoading(false);
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6 max-w-lg w-full">
      <h3 className="text-xl font-bold text-[var(--primary-color)] mb-4">Add Question</h3>
      <form onSubmit={handleSubmit} className="space-y-4" aria-live="polite">
        <div>
          <label htmlFor="questionText" className="block text-sm font-medium text-gray-700">
            Question Text
          </label>
          <textarea
            id="questionText"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm disabled:opacity-50"
            placeholder="e.g., What is your favorite color?"
            rows={3}
            disabled={isLoading}
          />
        </div>
        <div>
          <label htmlFor="questionName" className="block text-sm font-medium text-gray-700">
            Question Name (Unique ID)
          </label>
          <input
            id="questionName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm disabled:opacity-50"
            placeholder="e.g., q1"
            disabled={isLoading}
          />
        </div>
        <div>
          <label htmlFor="questionType" className="block text-sm font-medium text-gray-700">
            Question Type
          </label>
          <select
            id="questionType"
            value={type}
            onChange={(e) => setType(e.target.value as "MultipleChoiceOne" | "LongAnswer")}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm disabled:opacity-50"
            disabled={isLoading}
          >
            <option value="MultipleChoiceOne">Single Choice</option>
            <option value="LongAnswer">Long Answer</option>
          </select>
        </div>
        {type === "MultipleChoiceOne" && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700">Options</label>
              {options.map((option, index) => (
                <div key={index} className="flex space-x-2 mt-2">
                  <input
                    type="text"
                    value={option.label}
                    onChange={(e) => updateOption(index, "label", e.target.value)}
                    placeholder="Option label"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm disabled:opacity-50"
                    disabled={isLoading}
                  />
                  <input
                    type="text"
                    value={option.value}
                    onChange={(e) => updateOption(index, "value", e.target.value)}
                    placeholder="Option value"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm disabled:opacity-50"
                    disabled={isLoading}
                  />
                  <select
                    value={option.goTo || ""}
                    onChange={(e) => updateOption(index, "goTo", e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm disabled:opacity-50"
                    disabled={isLoading || !existingQuestions.length}
                  >
                    <option value="">No jump</option>
                    {existingQuestions.map((q) => (
                      <option key={q._id} value={q.name}>
                        {q.text}
                      </option>
                    ))}
                  </select>
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(index)}
                      className="text-red-500 px-2 hover:text-red-700 disabled:opacity-50"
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
                className="mt-2 text-[var(--primary-color)] underline hover:text-opacity-80 disabled:opacity-50"
                disabled={isLoading}
              >
                <FaPlus className="inline mr-1" /> Add Option
              </button>
            </div>
          </>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700">Show If (Optional)</label>
          <div className="flex space-x-2">
            <select
              value={visibleIf?.question || ""}
              onChange={(e) => {
                const questionValue = e.target.value;
                if (questionValue === "") {
                  setVisibleIf(null);
                } else {
                  setVisibleIf((prev) => ({
                    question: questionValue,
                    value: prev?.value || "",
                  }));
                }
              }}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm disabled:opacity-50"
              disabled={isLoading || !existingQuestions.length}
            >
              <option value="">Select a question</option>
              {existingQuestions.map((q) => (
                <option key={q._id} value={q.name}>
                  {q.text}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={visibleIf?.value || ""}
              onChange={(e) => {
                const valueValue = e.target.value;
                setVisibleIf((prev) => {
                  if (!prev?.question) return null;
                  return {
                    question: prev.question,
                    value: valueValue,
                  };
                });
              }}
              placeholder="Value (e.g., yes)"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm disabled:opacity-50"
              disabled={isLoading || !Boolean(visibleIf?.question)}
            />
          </div>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="required"
            checked={isRequired}
            onChange={(e) => setIsRequired(e.target.checked)}
            className="h-4 w-4 text-[var(--primary-color)] focus:ring-[var(--primary-color)] border-gray-300 rounded disabled:opacity-50"
            disabled={isLoading}
          />
          <label htmlFor="required" className="ml-2 block text-sm font-medium text-gray-700">
            Required
          </label>
        </div>
        {error && <p className="text-red-500 text-sm" role="alert">{error}</p>}
        {success && <p className="text-green-500 text-sm" role="status">{success}</p>}
        {isLoading && (
          <div className="flex justify-center">
            <svg className="animate-spin h-5 w-5 text-[var(--primary-color)]" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          </div>
        )}
        <div className="flex space-x-4">
          <button
            type="submit"
            disabled={
              isLoading ||
              text.trim().length === 0 ||
              name.trim().length === 0 ||
              (type === "MultipleChoiceOne" && !areOptionsValid()) ||
              !isVisibleIfValid()
            }
            className="flex-1 bg-[var(--primary-color)] text-white py-2 px-4 rounded-md hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Adding..." : "Add Question"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none disabled:opacity-50"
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