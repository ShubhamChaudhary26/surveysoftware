// components/MultiChoiseAnswer.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import axios from "axios";

const MultiChoiseAnswer: React.FC = () => {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [customOption, setCustomOption] = useState<string>("");
  const [customOptions, setCustomOptions] = useState<string[]>([]);
  const [followUpResponses, setFollowUpResponses] = useState<{ [key: string]: string }>({});
  const [message, setMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [options, setOptions] = useState<{ _id: string; input: string }[]>([]); // Fetch from backend

  const params = useParams();
  const surveyId = params?.id as string;
  const questionId = "6852a4cdae45bbf62020005b"; // Replace with dynamic questionId
  const email = "user@example.com"; // Replace with auth context

  // Fetch options from backend
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const response = await axios.get(
          `http://localhost:5000/api/options/${surveyId}/questions/${questionId}/options`
        );
        setOptions(response.data);
      } catch (error) {
        setMessage("Failed to load options.");
      }
    };
    fetchOptions();
  }, [surveyId, questionId]);

  const allOptions = [...options.map((o) => o.input), ...customOptions];

  const handleOptionToggle = (option: string) => {
    setMessage("");
    setSelectedOptions((prev) =>
      prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]
    );
  };

  const handleAddCustomOption = () => {
    const trimmed = customOption.trim();
    if (!trimmed) {
      setMessage("Enter a valid vehicle name.");
      return;
    }
    if (allOptions.includes(trimmed)) {
      setMessage("Vehicle already listed.");
      return;
    }
    setCustomOptions([...customOptions, trimmed]);
    setSelectedOptions([...selectedOptions, trimmed]);
    setCustomOption("");
    setMessage("Vehicle added!");
  };

  const handleFollowUpResponse = (option: string, response: string) => {
    setFollowUpResponses((prev) => ({ ...prev, [option]: response }));
  };

  const handleSubmit = async () => {
    setMessage("");
    setIsLoading(true);

    if (selectedOptions.length === 0) {
      setMessage("Please select at least one option.");
      setIsLoading(false);
      return;
    }
    const incomplete = selectedOptions.some((option) => !followUpResponses[option]);
    if (incomplete) {
      setMessage("Please provide feedback for all selected options.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await axios.post(`http://localhost:5000/api/answers`, {
        surveyId,
        questionId,
        selectedOptions: selectedOptions.map((option) => ({
          optionId: options.find((o) => o.input === option)?._id || null,
          input: option,
          isCustom: customOptions.includes(option),
          followUpResponse: followUpResponses[option],
        })),
        email,
      });

      setMessage(response.data.message || "Feedback submitted successfully!");
      setSelectedOptions([]);
      setCustomOptions([]);
      setFollowUpResponses({});
      setCustomOption("");
    } catch (error: any) {
      setMessage(error.response?.data?.message || "Failed to submit feedback.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-md mx-auto">
      <h3 className="text-lg font-semibold text-primary mb-6">Which Vehicle(s) Did You Purchase?</h3>

      <div className="mb-6">
        {allOptions.map((option) => (
          <div key={option} className="flex items-center mb-2">
            <input
              type="checkbox"
              id={option}
              value={option}
              checked={selectedOptions.includes(option)}
              onChange={() => handleOptionToggle(option)}
              className="h-4 w-4 input-yellow"
              disabled={isLoading}
            />
            <label htmlFor={option} className="ml-2 text-sm text-gray-700">
              {option} {customOptions.includes(option) ? "(Custom)" : ""}
            </label>
          </div>
        ))}
      </div>

      <div className="mb-6">
        <label htmlFor="custom-option" className="block text-sm font-medium text-gray-700 mb-1">
          Add Your Own Vehicle (Optional)
        </label>
        <div className="flex items-center">
          <input
            id="custom-option"
            type="text"
            value={customOption}
            onChange={(e) => setCustomOption(e.target.value)}
            placeholder="e.g., Kia Seltos"
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 input-yellow"
            disabled={isLoading}
          />
          <button
            onClick={handleAddCustomOption}
            className="ml-2 b1 px-5 py-2 text-white rounded-md hover:b1:hover"
            disabled={isLoading}
          >
            Add
          </button>
        </div>
      </div>

      {selectedOptions.map((option) => (
        <div key={option} className="mb-6">
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            How Was Your Experience with {option}?
          </h4>
          <textarea
            value={followUpResponses[option] || ""}
            onChange={(e) => handleFollowUpResponse(option, e.target.value)}
            placeholder="Share your feedback..."
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 input-yellow"
            rows={4}
            maxLength={500}
            disabled={isLoading}
          />
        </div>
      ))}

      <button
        onClick={handleSubmit}
        className="w-full py-2 px-4 rounded-md text-white b1 hover:b1:hover"
        disabled={isLoading}
      >
        {isLoading ? "Submitting..." : "Submit"}
      </button>

      {message && (
        <p
          className={`mt-4 text-center ${
            message.includes("successfully") ? "text-green-600" : "text-red-600"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
};

export default MultiChoiseAnswer;