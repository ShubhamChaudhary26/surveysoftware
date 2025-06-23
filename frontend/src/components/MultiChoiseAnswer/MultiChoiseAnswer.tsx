"use client";

import React, { useState, useEffect, useRef } from "react";
import { FaPlus, FaTrash } from "react-icons/fa";

interface InputOption {
  label: string;
  value: string;
}

interface Option {
  optionId: string;
  input: InputOption[];
  min: number;
  max: number;
  selected: boolean;
  isCustom: boolean;
}

interface Question {
  questionId: string;
  text: string;
  type: "open" | "MultipleChoiceOne" | "MultipleChoiceMany";
  required: boolean;
  options?: Option[];
  createdAt?: string;
  variable?: string;
  variableReference?: string;
  variableLabel?: string;
}

interface MultiChoiseAnswerProps {
  surveyId: string;
  onQuestionAdded?: () => void;
  onCancel?: () => void;
}

const MultiChoiseAnswer: React.FC<MultiChoiseAnswerProps> = ({
  surveyId,
  onQuestionAdded,
  onCancel,
}) => {
  const [text, setText] = useState<string>("");
  const [questionType, setQuestionType] = useState<"MultipleChoiceOne" | "MultipleChoiceMany">("MultipleChoiceOne");
  const [displayType, setDisplayType] = useState<"radio" | "checkbox" | "dropdown">("radio");
  const [required, setRequired] = useState<boolean>(false);
  const [options, setOptions] = useState<InputOption[]>([
    { label: "", value: "" },
    { label: "", value: "" },
  ]);
  const [min, setMin] = useState<number | undefined>();
  const [max, setMax] = useState<number | undefined>();
  const [variableReference, setVariableReference] = useState<string>("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [success, setSuccess] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [referenceQuestions, setReferenceQuestions] = useState<Question[]>([]);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  // Enforce display type based on question type
  useEffect(() => {
    if (questionType === "MultipleChoiceOne") {
      setDisplayType("radio");
    } else {
      setDisplayType(displayType === "radio" ? "checkbox" : displayType);
    }
  }, [questionType, displayType]);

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
  const fetchQuestions = async (retries = 3, delay = 1000) => {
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
        const response = await fetch(
          `http://localhost:5000/api/surveys/${surveyId}/questions`,
          {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(5000),
          }
        );

        if (!response.ok) {
          const errorData = await response.text();
          console.error("❌ Fetch questions error:", { status: response.status, statusText: response.statusText, errorData });
          throw new Error(errorData || `HTTP error! Status: ${response.status}`);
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
        setReferenceQuestions(singleChoiceQuestions);
        if (singleChoiceQuestions.length === 0) {
          setError("No Single Choice questions found. Create one first to use variables.");
        } else {
          setError(undefined);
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
    console.log("🔍 Survey ID:", surveyId);
    if (surveyId) fetchQuestions();
  }, [surveyId]);

  // Get question number based on index in sorted referenceQuestions
  const getQuestionNumber = (questionId: string) => {
    const index = referenceQuestions.findIndex((q) => q.questionId === questionId);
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
    if (hasCircularReference("", variableReference, referenceQuestions)) {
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

  // Validate options
  const areOptionsValid = () => {
    const valid =
      options.length >= 2 &&
      options.every((opt) => opt.label.trim().length > 0 && opt.value.trim().length > 0);
    console.log("🔍 Options validation:", { options, valid });
    return valid;
  };

  const addOption = () => {
    setOptions([...options, { label: "", value: "" }]);
    console.log(
      "➕ Added new option:",
      JSON.stringify([...options, { label: "", value: "" }], null, 2)
    );
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      const newOptions = options.filter((_, i) => i !== index);
      setOptions(newOptions);
      console.log(
        "🗑️ Removed option at index",
        index,
        "New options:",
        JSON.stringify(newOptions, null, 2)
      );
    }
  };

  const updateOption = (index: number, field: keyof InputOption, value: string) => {
    const newOptions = [...options];
    newOptions[index][field] = value;
    setOptions(newOptions);
    console.log(
      "✏️ Updated option at index",
      index,
      "Field:",
      field,
      "Value:",
      value
    );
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

    if ((text.includes("{variable}") || text.match(/question\d+/g)) && !variableReference) {
      setError("Please select a Single Choice question to reference for the variable.");
      setIsLoading(false);
      return;
    }

    if (variableReference && hasCircularReference("", variableReference, referenceQuestions)) {
      setError("Circular reference detected in variable selection.");
      setIsLoading(false);
      return;
    }

    try {
      const questionPayload = {
        text,
        type: questionType,
        required,
        ...(variableReference && { variableReference }),
      };
      console.log("📤 Sending question to backend:", {
        surveyId,
        questionPayload: JSON.stringify(questionPayload, null, 2),
      });
      const questionResponse = await fetch(
        `http://localhost:5000/api/surveys/${surveyId}/questions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(questionPayload),
          signal: AbortSignal.timeout(5000),
        }
      );

      if (!questionResponse.ok) {
        const errorData = await questionResponse.text();
        console.error("❌ Question response error:", { status: questionResponse.status, statusText: questionResponse.statusText, errorData });
        throw new Error(errorData || `HTTP error! Status: ${questionResponse.status}`);
      }

      const question = await questionResponse.json();
      console.log("✅ Created question:", JSON.stringify(question, null, 2));

      if (!question.questionId) {
        throw new Error("Question ID not returned from backend");
      }

      const optionsPayload = {
        input: options.map((opt) => ({
          label: opt.label.trim(),
          value: opt.value.trim(),
        })),
        min: min !== undefined && !isNaN(min) ? min : 1,
        max:
          questionType === "MultipleChoiceOne"
            ? 1
            : max !== undefined && !isNaN(max)
            ? max
            : options.length,
        selected: false,
        isCustom: false,
      };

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
          signal: AbortSignal.timeout(5000),
        }
      );

      if (!optionsResponse.ok) {
        const errorData = await optionsResponse.text();
        console.error("❌ Options response error:", { status: optionsResponse.status, statusText: optionsResponse.statusText, errorData });
        throw new Error(errorData || `HTTP error! Status: ${optionsResponse.status}`);
      }

      const createdOptions = await optionsResponse.json();
      console.log("✅ Created options:", JSON.stringify(createdOptions, null, 2));

      setSuccess("Question added successfully!");
      setText("");
      setRequired(false);
      setOptions([{ label: "", value: "" }, { label: "", value: "" }]);
      setMin(undefined);
      setMax(undefined);
      setVariableReference("");
      onQuestionAdded?.();
      setTimeout(() => fetchQuestions(), 500); // Delay to ensure backend sync
    } catch (err: any) {
      setError(err.message || "Failed to add question/options");
      console.error("❌ Submit error:", err.message, err.stack);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6 max-w-lg w-full">
      <h3 className="text-xl font-bold text-[var(--primary-color)] mb-4">
        Add Multiple Choice Question
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="questionType" className="block text-sm font-medium text-gray-700">
            Question Type
          </label>
          <select
            id="questionType"
            value={questionType}
            onChange={(e) =>
              setQuestionType(e.target.value as "MultipleChoiceOne" | "MultipleChoiceMany")
            }
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
            disabled={isLoading}
          >
            <option value="MultipleChoiceOne">Multiple Choice (One Answer)</option>
            <option value="MultipleChoiceMany">Multiple Choice (Many Answers)</option>
          </select>
        </div>

        <div>
          <label htmlFor="displayType" className="block text-sm font-medium text-gray-700">
            Display As
          </label>
          <select
            id="displayType"
            value={displayType}
            onChange={(e) =>
              setDisplayType(e.target.value as "radio" | "checkbox" | "dropdown")
            }
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
            disabled={isLoading || questionType === "MultipleChoiceOne"}
          >
            {questionType === "MultipleChoiceOne" && (
              <option value="radio">Radio Buttons</option>
            )}
            {questionType === "MultipleChoiceMany" && (
              <option value="checkbox">Checkboxes</option>
            )}
          </select>
        </div>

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
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
            placeholder="e.g., How was your experience with question1?"
            rows={3}
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={handleImportVariable}
            className="absolute bottom-2 right-2 bg-blue-100 text-blue-600 px-3 py-1 rounded-md hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] text-sm"
            disabled={isLoading || variableReference === ""}
          >
            Import Variable
          </button>
        </div>

        <div>
          <label
            htmlFor="variableReference"
            className="block text-sm font-medium text-gray-700"
          >
            Reference Previous Single Choice Question (Optional for variable)
          </label>
          <select
            id="variableReference"
            value={variableReference}
            onChange={(e) => setVariableReference(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
            disabled={isLoading || isFetching || referenceQuestions.length === 0}
            style={{ display: "block", visibility: "visible", opacity: 1 }}
          >
            <option value="">Select a question</option>
            {referenceQuestions.map((q, index) => (
              <option key={q.questionId} value={q.questionId}>
                Question {index + 1}: {q.text}
              </option>
            ))}
          </select>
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
              Min Selections (Optional)
            </label>
            <input
              id="min"
              type="number"
              value={min ?? ""}
              onChange={(e) =>
                setMin(e.target.value ? Number(e.target.value) : undefined)
              }
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
              placeholder="Enter min"
              disabled={isLoading || questionType === "MultipleChoiceOne"}
            />
          </div>
          <div>
            <label htmlFor="max" className="block text-sm font-medium text-gray-700">
              Max Selections (Optional)
            </label>
            <input
              id="max"
              type="number"
              value={max ?? ""}
              onChange={(e) =>
                setMax(e.target.value ? Number(e.target.value) : undefined)
              }
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] sm:text-sm"
              placeholder="Enter max"
              disabled={isLoading || questionType === "MultipleChoiceOne"}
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
            disabled={
              (isLoading ||
              !text.trim() ||
              !areOptionsValid() ||
              ((text.includes("{variable}") || text.match(/question\d+/g)) && variableReference === "")) ?? undefined
            }
            className={`flex-1 bg-[var(--primary-color)] text-white py-2 px-4 rounded-md hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] focus:ring-opacity-50 ${
              isLoading ||
              !text.trim() ||
              !areOptionsValid() ||
              ((text.includes("{variable}") || text.match(/question\d+/g)) && variableReference === "")
                ? "opacity-50 cursor-not-allowed"
                : ""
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

export default MultiChoiseAnswer;