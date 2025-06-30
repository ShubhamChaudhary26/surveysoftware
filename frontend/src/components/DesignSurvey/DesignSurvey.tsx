"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import LongAnswerForm from "../LongAnswerCard/LongAnswerCard";
import MultiChoiseAnswer from "../MultiChoiseAnswer/MultiChoiseAnswer";
import StarRating from "../StarRating/StarRating";
import QuestionPanel from "../QuestionPanel/QuestionPanel";

// Define interfaces to match backend response
interface InputOption {
  label: string;
  value: string;
  isSelected: boolean;
  isVisible: boolean;
  isRequired: boolean;
}

interface BackendOption {
  _id: string;
  questionId: string;
  input: InputOption[];
  min: number;
  max: number;
  createdAt: string;
  updatedAt: string;
}

interface BackendQuestion {
  _id: string;
  surveyId: string;
  text: string;
  type: string;
  IsRequired: boolean;
  options: BackendOption[];
  createdAt: string;
}

interface QuestionResponse {
  success: boolean;
  questions: BackendQuestion[];
}

const DesignSurvey: React.FC = () => {
  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(null);
  const [activeComponent, setActiveComponent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Fetch questions when surveyId changes (optional, if needed for QuestionPanel)
  const fetchQuestions = async () => {
    if (!selectedSurveyId) {
      console.log("No surveyId selected.");
      return;
    }

    setIsLoading(true);
    try {
      console.log(`Fetching questions for survey ${selectedSurveyId}`);
      const response = await fetch(
        `http://localhost:5000/api/questions/survey/${selectedSurveyId}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        }
      );
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      const data: QuestionResponse = await response.json();
      console.log("Fetched questions:", JSON.stringify(data, null, 2));
      setError(null);
    } catch (err: any) {
      setError(`Failed to fetch questions: ${err.message}`);
      console.error("Fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [selectedSurveyId]);

  const handleQuestionAdded = () => {
    fetchQuestions(); // Refresh questions after adding
  };

  return (
    <div className="flex min-h-screen mt-20">
      <Sidebar
        onSurveySelect={setSelectedSurveyId}
        onComponentSelect={setActiveComponent}
      />
      <div className="flex-1 flex">
        {/* Left side: Question forms */}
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
                {/* {activeComponent === "StarRating" && (
                  <StarRating
                    surveyId={selectedSurveyId}
                    onQuestionAdded={handleQuestionAdded}
                  />
                )} */}
              </div>
            </div>
          ) : (
            <p className="text-gray-500">Please select a survey</p>
          )}
          {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
        </div>
        {/* Right side: QuestionPanel */}
        {selectedSurveyId && (
          <QuestionPanel surveyId={selectedSurveyId} />
        )}
      </div>
    </div>
  );
};

export default DesignSurvey;