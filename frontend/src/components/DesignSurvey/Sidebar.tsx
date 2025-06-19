"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LongAnswerForm from "../LongAnswerCard/LongAnswerCard";
import MultiChoiseAnswer from "../MultiChoiseAnswer/MultiChoiseAnswer";
import StarRating from "../StarRating/StarRating";

interface Survey {
  _id: string;
  name: string;
  description?: string;
}

const Sidebar: React.FC = () => {
  const [activeComponent, setActiveComponent] = useState<string | null>(null);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Fetch surveys on mount and when newSurvey query param is present
  useEffect(() => {
    let isMounted = true;

    const fetchSurveys = async () => {
      try {
        console.log("Fetching surveys...");
        const response = await fetch("http://localhost:5000/api/surveys", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const data = await response.json();
        console.log("Fetched surveys:", data);
        if (isMounted) {
          setSurveys(data);
          setError(null);
          // Clear query param after fetching to prevent repeated triggers
          if (searchParams.get("newSurvey")) {
            router.replace("/designsurvey");
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setError("Failed to fetch surveys. Check console for details.");
          console.error("Fetch error:", err);
        }
      }
    };

    fetchSurveys();

    return () => {
      isMounted = false;
    };
  }, [searchParams, router]);

  const handleSurveySelect = (surveyId: string) => {
    setSelectedSurveyId(surveyId);
    setActiveComponent(null);
  };

  const handleComponentToggle = (component: string) => {
    if (!selectedSurveyId) {
      setError("Please select a survey first");
      return;
    }
    setActiveComponent(activeComponent === component ? null : component);
    setError(null);
  };

  return (
    <div className="flex">
      {/* Sidebar Panel */}
      <div className="w-84 bg-sidebar p-4 border-r min-h-screen overflow-y-auto">
        {/* Create Survey Link */}
        <div className="mb-6">
          <h2 className="text-size-header text-primary font-bold mb-2">
            SURVEYS
          </h2>
          
        </div>

        {/* Surveys List */}
        <div className="mb-6">
          <h3 className="text-size-small text-primary font-bold mb-2">
            YOUR SURVEYS
          </h3>
          {surveys.length > 0 ? (
            surveys.map((survey) => (
              <SidebarButton
                key={survey._id}
                label={survey.name}
                icon="existing-surveys"
                onClick={() => handleSurveySelect(survey._id)}
                isActive={selectedSurveyId === survey._id}
              />
            ))
          ) : (
            <p className="text-primary text-size-body">No surveys available</p>
          )}
        </div>

        {/* Question Types */}
        <div className="mb-6 border-t border-default pt-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-size-header text-primary font-bold">
              QUESTION TYPES
            </h2>
            <button
              onClick={() => handleComponentToggle("LongAnswer")}
              className="text-white bg-[var(--primary-color)] px-3 py-1 rounded-md"
            >
              +
            </button>
          </div>
          <div className="space-y-2">
            <SidebarButton
              label="Multiple Choice (One Answer)"
              icon="multiple-choice-one"
              onClick={() => handleComponentToggle("MultiChoice")}
            />
            <SidebarButton
              label="Multiple Choice (Many Answers)"
              icon="multiple-choice-many"
            />
            <SidebarButton label="Dropdown (One Answer)" icon="dropdown-one" />
            <SidebarButton label="Dropdown (Many Answers)" icon="dropdown-many" />
            <SidebarButton label="Image Selection" icon="image-selection" />
            <SidebarButton label="Rating Scale" icon="rating-scale" />
            <SidebarButton
              label="Star Rating"
              icon="star-rating"
              onClick={() => handleComponentToggle("StarRating")}
            />
            <SidebarButton label="NPS" icon="nps" />
            <SidebarButton label="Slider Scale" icon="slider-scale" />
            <SidebarButton label="Continuous Sum" icon="continuous-sum" />
            <SidebarButton label="Ranking" icon="ranking" />
            <SidebarButton label="Boolean (Yes/No)" icon="boolean" />
            <SidebarButton
              label="Matrix Choice (One Answer)"
              icon="matrix-choice-one"
            />
            <SidebarButton
              label="Matrix Choice (Many Answers)"
              icon="matrix-choice-many"
            />
            <SidebarButton
              label="Matrix Rating Scale"
              icon="matrix-rating-scale"
            />
            <SidebarButton label="Matrix Star Rating" icon="matrix-star-rating" />
            <SidebarButton label="Matrix Dropdown" icon="matrix-dropdown" />
            <SidebarButton label="Matrix Grid" icon="matrix-grid" />
            <SidebarButton label="Short Answer" icon="short-answer" />
            <SidebarButton
              label="Long Answer"
              icon="long-answer"
              onClick={() => handleComponentToggle("LongAnswer")}
            />
            <SidebarButton label="Number" icon="number" />
            <SidebarButton label="Email" icon="email" />
            <SidebarButton label="Date/Time" icon="date-time" />
            <SidebarButton label="Multiple Textboxes" icon="multiple-textboxes" />
            <SidebarButton label="Full Name" icon="full-name" />
            <SidebarButton label="Contact Information" icon="contact-info" />
            <SidebarButton label="Signature" icon="signature" />
            <SidebarButton label="File Upload" icon="file-upload" />
            <SidebarButton
              label="Heading/Description"
              icon="heading-description"
            />
          </div>
        </div>

        {/* Question Bank */}
        <div className="mb-6 border-t border-default pt-4">
          <h3 className="text-size-small text-primary font-bold mb-2">
            QUESTION BANK
          </h3>
          <SidebarButton label="Template Gallery" icon="template-gallery" />
          <SidebarButton label="Existing Surveys" icon="existing-surveys" />
          <SidebarButton
            label="Bulk Question Builder"
            icon="bulk-question-builder"
          />
        </div>

        {/* Trash */}
        <div className="border-t border-default pt-4">
          <h3 className="text-size-small text-primary font-bold mb-2">
            TRASHED ITEMS
          </h3>
          <SidebarButton label="Trash" icon="trash" />
        </div>

        {/* Error Message */}
        {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
      </div>

      {/* Right Side Form Panel */}
      <div className="flex-1 p-6">
        {selectedSurveyId ? (
          <>
            {activeComponent === "LongAnswer" && (
              <LongAnswerForm surveyId={selectedSurveyId} />
            )}
            {activeComponent === "MultiChoice" && (
              <MultiChoiseAnswer surveyId={selectedSurveyId} />
            )}
            
          </>
        ) : (
          <p className="text-gray-500">Select a survey to add questions</p>
        )}
      </div>
    </div>
  );
};

const SidebarButton = ({
  label,
  icon,
  onClick,
  isActive = false,
}: {
  label: string;
  icon?: string;
  onClick?: () => void;
  isActive?: boolean;
}) => {
  const renderIcon = () => {
    switch (icon) {
      case "multiple-choice-one":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 5h6m-6 6h6m-6 6h6M5 5h.01M5 11h.01M5 17h.01"
            />
          </svg>
        );
      case "multiple-choice-many":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 9h8m-8 4h8m-8 4h8M4 9h.01M4 13h.01M4 17h.01"
            />
          </svg>
        );
      case "dropdown-one":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 9l6 6 6-6"
            />
          </svg>
        );
      case "dropdown-many":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 9l6 6 6-6m-6-6v12"
            />
          </svg>
        );
      case "image-selection":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4-4 4 4 4-4 4 4M4 8h16M4 4h16v16H4z"
            />
          </svg>
        );
      case "rating-scale":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 12h18M3 6h18M3 18h18"
            />
          </svg>
        );
      case "star-rating":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.783-.57-.38-1.81.588-1.81h4.915a1 1 0 00.95-.69l1.519-4.674z"
            />
          </svg>
        );
      case "nps":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 12h14M5 12l4-4m-4 4l4 4"
            />
          </svg>
        );
      case "slider-scale":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 12"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 6h18m-12 0v-3m0 6v3"
            />
          </svg>
        );
      case "continuous-sum":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 6v6m0 0v6m0-6h6m-6 0H6"
            />
          </svg>
        );
      case "ranking":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 6h18M3 12h12M3 18h6"
            />
          </svg>
        );
      case "boolean":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-3-3v6"
            />
          </svg>
        );
      case "matrix-choice-one":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4h6v6H4zm10 0h6v6h-6zm-10 10h6v6H4zm10 0h6v6h-6z"
            />
          </svg>
        );
      case "matrix-choice-many":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4h6v6H4zm10 0h6v6h-6zm-10 10h6v6H4zm10 0h6v6h-6zM7 7h.01M17 7h.01M7 17h.01M17 17h.01"
            />
          </svg>
        );
      case "matrix-rating-scale":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4h16v16H4zm4 4h8m-8 4h8m-8 4h8"
            />
          </svg>
        );
      case "matrix-star-rating":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4h16v16H4zm8 4l1.5 4.5L18 12l-4.5 3 1.5 4.5"
            />
          </svg>
        );
      case "matrix-dropdown":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4h16v16H4zm6 8l2 2 2-2"
            />
          </svg>
        );
      case "matrix-grid":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4h16v16H4zm0 4h16M4 12h16M4 16h16M8 4v16m4-16v16m4-16v16"
            />
          </svg>
        );
      case "short-answer":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 10h10"
            />
          </svg>
        );
      case "long-answer":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4h16v12H4zM4 8h16M4 12h16"
            />
          </svg>
        );
      case "number":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 3v2m0 4v2m0 4v2m0 4v2M15 3v2m0 4v2m0 4v2m0 4v2"
            />
          </svg>
        );
      case "email":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 8l9-5 9 5v11a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"
            />
          </svg>
        );
      case "date-time":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        );
      case "multiple-textboxes":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h8m0 4h8m-8 4h8m-16 4h8"
            />
          </svg>
        );
      case "full-name":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4a4 4 0 110 8 4 4 0 010-8zm-6 12a6 6 0 0112 0H6z"
            />
          </svg>
        );
      case "contact-info":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 5h18M9 3v2m6-2v2M9 19l-2 2m8-2l2 2m-10-2h10"
            />
          </svg>
        );
      case "signature":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 12c2 2 4 2 6 0s4-2 6 0 4 2 6 0"
            />
          </svg>
        );
      case "file-upload":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v4h16v-4M12 4v12m-4-4l4-4 4 4"
            />
          </svg>
        );
      case "heading-description":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 6h18M3 10h12M3 14h18M3 18h12"
            />
          </svg>
        );
      case "template-gallery":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 8h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zm-12 6h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z"
            />
          </svg>
        );
      case "existing-surveys":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 7h18M3 11h12M3 15h18M3 19h12"
            />
          </svg>
        );
      case "bulk-question-builder":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16m-16 4h10m0 4h6m-16 4h12"
            />
          </svg>
        );
      case "trash":
        return (
          <svg
            className="h-5 w-5 icon-default"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5-4h4m-4 0a1 1 0 00-1 1v1h6V3a1 1 0 00-1-1h-4z"
            />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <button
      className={`w-full text-left px-3 py-2 rounded hover:bg-gray-200 flex items-center space-x-2 text-primary text-size-body ${
        isActive ? "bg-gray-300" : ""
      }`}
      onClick={onClick}
    >
      {renderIcon()}
      <span>{label}</span>
    </button>
  );
};

export default Sidebar;