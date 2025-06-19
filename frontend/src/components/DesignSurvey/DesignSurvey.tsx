"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import LongAnswerForm from "../LongAnswerCard/LongAnswerCard";
import MultiChoiseAnswer from "../MultiChoiseAnswer/MultiChoiseAnswer";
import StarRating from "../StarRating/StarRating";

interface Question {
  questionId: string;
  text: string;
  type: string;
  required: boolean;
  options: { optionId: string; input: { label: string; value: string }[] }[];
}

const DesignSurvey: React.FC = () => {
  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(null);
  const [activeComponent, setActiveComponent] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Fetch questions when surveyId changes
  const fetchQuestions = async () => {
    if (!selectedSurveyId) return;

    try {
      console.log(`Fetching questions for survey ${selectedSurveyId}`);
      const response = await fetch(
        `http://localhost:5000/api/surveys/${selectedSurveyId}/questions`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        }
      );
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      const data = await response.json();
      console.log("Fetched questions:", data);
      setQuestions(data);
    } catch (err: any) {
      setError("Failed to fetch questions");
      console.error("Fetch error:", err);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [selectedSurveyId]);

  const handleQuestionAdded = () => {
    fetchQuestions(); // Refresh questions after adding
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar
        onSurveySelect={setSelectedSurveyId}
        onComponentSelect={setActiveComponent}
      />
      <div className="flex-1 p-6">
        {selectedSurveyId ? (
          <div className="space-y-6">
            {/* Render selected form */}
            <div>
              {activeComponent === "LongAnswer" && (
                <LongAnswerForm
                  surveyId={selectedSurveyId}
                  onQuestionAdded={handleQuestionAdded}
                />
              )}
              {activeComponent === "MultiChoice" && (
                <MultiChoiseAnswer
                  surveyId={selectedSurveyId}
                  onQuestionAdded={handleQuestionAdded}
                />
              )}
              
            </div>
            {/* Display added questions */}
            <div>
              <h2 className="text-xl font-bold text-[var(--primary-color)] mb-4">
                Added Questions
              </h2>
              {questions.length > 0 ? (
                <ul className="space-y-4">
                  {questions.map((question) => (
                    <li
                      key={question.questionId}
                      className="bg-gray-100 p-4 rounded-md"
                    >
                      <p className="font-medium">{question.text}</p>
                      <p className="text-sm text-gray-500">
                        Type: {question.type} {question.required && "(Required)"}
                      </p>
                      {question.options.length > 0 && (
                        <ul className="ml-4 mt-2 text-sm text-gray-600 list-disc">
                          {question.options.flatMap((opt) =>
                            opt.input.map((i) => (
                              <li key={`${opt.optionId}-${i.value}`}>
                                {i.label}
                              </li>
                            ))
                          )}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500">No questions added yet</p>
              )}
            </div>
          </div>
        ) : (
          <p className="text-gray-500">Select a survey to add questions</p>
        )}
        {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
      </div>
    </div>
  );
};

export default DesignSurvey;