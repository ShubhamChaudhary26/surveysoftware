// components/LongAnswerForm.tsx
"use client";

import { useState } from "react";
import axios from "axios";
import { useParams } from "next/navigation";

export default function LongAnswerForm() {
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const params = useParams();
  const surveyId = params?.id as string;
  const questionId = "<LongAnswer Question ID>"; // Create new LongAnswer question
  const email = "user@example.com"; // Replace with auth context

  const handleSubmit = async () => {
    setMessage("");
    setIsLoading(true);

    if (!answer.trim()) {
      setMessage("Please enter an answer.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await axios.post(`http://localhost:5000/api/answers`, {
        surveyId,
        questionId,
        answer,
        email,
      });
      setMessage(response.data.message || "Answer submitted successfully!");
      setAnswer("");
    } catch (error: any) {
      setMessage(error.response?.data?.message || "Failed to submit answer.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-4 w-[900px] bg-white border border-gray-300 rounded-lg shadow-sm">
      {message && (
        <div
          className={`text-center ${
            message.includes("successfully") ? "text-green-600" : "text-red-600"
          } mb-2`}
        >
          {message}
        </div>
      )}
      <h2 className="text-2xl font-semibold text-primary mb-2">Long Answer Question</h2>
      <div className="flex items-start space-x-3">
        <div className="flex-1">
          <textarea
            className="w-full h-32 p-3 border border-gray-300 rounded-md bg-white text-primary placeholder:text-gray-500 focus:outline-none resize-none"
            placeholder="Enter your answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={2000}
            disabled={isLoading}
          />
          <div className="text-sm text-gray-500 mt-1">{answer.length}/2000</div>
        </div>
        <button
          onClick={handleSubmit}
          className="mt-1 px-4 py-2 bg-blue-600 text-white rounded-md transition-colors"
          disabled={isLoading}
        >
          {isLoading ? "Submitting..." : "Submit Answer"}
        </button>
      </div>
    </div>
  );
}