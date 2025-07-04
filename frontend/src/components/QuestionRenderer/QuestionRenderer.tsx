
"use client";

import React, { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { useParams, useRouter } from "next/navigation";
import { Survey, Question, resolveVariables, getDynamicChoices, isValidAnswer, shouldShowQuestion } from "../logicUtils";

interface QuestionRendererProps {
  surveyId?: string;
  previewSurvey?: Survey;
}

const QuestionRenderer = forwardRef(({ surveyId: propSurveyId, previewSurvey }: QuestionRendererProps, ref) => {
  const params = useParams();
  const router = useRouter();
  const [survey, setSurvey] = useState<Survey | null>(previewSurvey || null);
  const [answers, setAnswers] = useState<{ [key: string]: any }>({});
  const [tempAnswers, setTempAnswers] = useState<{ [key: string]: any }>({});
  const [otherText, setOtherText] = useState<{ [key: string]: string }>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [fileError, setFileError] = useState<{ [key: string]: string }>({});

  // Fetch survey from sessionStorage if not provided
  useEffect(() => {
    const effectiveSurveyId = propSurveyId || (params.surveyId as string);
    if (!previewSurvey && effectiveSurveyId) {
      const storedSurvey = sessionStorage.getItem(`survey_${effectiveSurveyId}`);
      if (storedSurvey) {
        setSurvey(JSON.parse(storedSurvey));
      } else {
        console.error("Survey not found in sessionStorage");
      }
    }
  }, [propSurveyId, params.surveyId, previewSurvey]);

  // Expose reset method
  useImperativeHandle(ref, () => ({
    reset: () => {
      setAnswers({});
      setTempAnswers({});
      setOtherText({});
      setFileError({});
      setIsSubmitted(false);
    },
  }));

  // Handle answer changes
  const handleTempAnswerChange = (questionName: string, value: any, isOther: boolean = false) => {
    const question = survey?.questions.find((q) => q.name === questionName.split("-")[0]);
    if (!question) return;

    if (isOther) {
      setOtherText((prev) => ({ ...prev, [questionName]: value }));
      if (question.type === "checkbox") {
        setTempAnswers((prev) => {
          const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
          const updated = current.some((c: any) => c?.value === "Other")
            ? current.map((c: any) => (c?.value === "Other" ? { value: "Other", otherText: value } : c))
            : [...current, { value: "Other", otherText: value }];
          return { ...prev, [questionName]: updated };
        });
      } else {
        setTempAnswers((prev) => ({ ...prev, [questionName]: { value: "Other", otherText: value } }));
      }
    } else if (questionName.includes("-") && question.type === "matrix") {
      const [, row, col] = questionName.split("-");
      if (question.cellType === "checkbox") {
        setTempAnswers((prev) => {
          const current = Array.isArray(prev[`${question.name}-${row}-${col}`]) ? prev[`${question.name}-${row}-${col}`] : [];
          const updated = current.includes(value)
            ? current.filter((v: string) => v !== value)
            : [...current, value];
          return { ...prev, [`${question.name}-${row}-${col}`]: updated };
        });
      } else {
        setTempAnswers((prev) => ({ ...prev, [`${question.name}-${row}`]: value }));
      }
    } else if (question.type === "checkbox") {
      setTempAnswers((prev) => {
        const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
        if (value === "None of the above") {
          return { ...prev, [questionName]: [{ value: "None of the above" }] };
        }
        const updated = current.some((c: any) => c?.value === value)
          ? current.filter((c: any) => c?.value !== value && c?.value !== "None of the above")
          : [...current.filter((c: any) => c?.value !== "None of the above"), { value }];
        return { ...prev, [questionName]: updated };
      });
      if (value !== "Other") {
        setOtherText((prev) => {
          const current = Array.isArray(tempAnswers[questionName]) ? tempAnswers[questionName] : [];
          if (!current.some((c: any) => c?.value === "Other")) {
            return { ...prev, [questionName]: "" };
          }
          return prev;
        });
      }
    } else if (question.type === "radiogroup") {
      setTempAnswers((prev) => ({ ...prev, [questionName]: { value } }));
      if (value !== "Other") {
        setOtherText((prev) => ({ ...prev, [questionName]: "" }));
      }
    } else if (question.type === "file") {
      // Handle file upload
      const file = value as File;
      if (!file) {
        setTempAnswers((prev) => ({ ...prev, [questionName]: undefined }));
        setFileError((prev) => ({ ...prev, [questionName]: "" }));
        return;
      }

      const validTypes = question.accept?.split(",") || ["image/jpeg", "image/png", "video/mp4"];
      if (!validTypes.includes(file.type)) {
        setFileError((prev) => ({ ...prev, [questionName]: "Invalid file type. Please upload a JPG, PNG, or MP4 file." }));
        return;
      }

      if (file.size > (question.maxSize || 20 * 1024 * 1024)) {
        setFileError((prev) => ({ ...prev, [questionName]: "File size exceeds 20 MB limit." }));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const base64String = e.target?.result as string;
        setTempAnswers((prev) => ({ ...prev, [questionName]: base64String }));
        setFileError((prev) => ({ ...prev, [questionName]: "" }));
      };
      reader.onerror = () => {
        setFileError((prev) => ({ ...prev, [questionName]: "Error reading file. Please try again." }));
      };
      reader.readAsDataURL(file);
    } else {
      setTempAnswers((prev) => ({ ...prev, [questionName]: value }));
    }
  };

  // Handle question submission
  const handleQuestionSubmit = (question: Question) => {
    if (question.required && !isValidAnswer(question, tempAnswers[question.name])) {
      alert(`Please provide a valid answer for ${question.name}${question.type === "checkbox" || question.type === "radiogroup" ? ". For 'Other', please specify your answer." : question.type === "file" ? ". Please upload a valid file." : "."}`);
      return;
    }

    let finalAnswer = tempAnswers[question.name];
    if (otherText[question.name]?.trim() && (question.type === "checkbox" || question.type === "radiogroup")) {
      if (question.type === "checkbox" && Array.isArray(tempAnswers[question.name])) {
        finalAnswer = tempAnswers[question.name].map((a: any) =>
          a?.value === "Other" ? { value: "Other", otherText: otherText[question.name] } : a
        );
      } else if (question.type === "radiogroup" && tempAnswers[question.name]?.value === "Other") {
        finalAnswer = { value: "Other", otherText: otherText[question.name] };
      }
    }

    setAnswers((prev) => ({ ...prev, [question.name]: finalAnswer }));
  };

  // Handle survey submission
  const handleGlobalSubmit = () => {
    const invalidQuestions = survey?.questions.filter(
      (question) =>
        question.required &&
        getVisibleQuestions(tempAnswers).some((q) => q.name === question.name) &&
        !isValidAnswer(question, tempAnswers[question.name])
    );

    if (invalidQuestions && invalidQuestions.length > 0) {
      alert(
        `Please provide valid answers for the following required questions: ${invalidQuestions
          .map((q) => q.name)
          .join(", ")}.${invalidQuestions.some((q) => q.type === "checkbox" || q.type === "radiogroup") ? " For 'Other', please specify your answer." : invalidQuestions.some((q) => q.type === "file") ? " For file questions, please upload a valid file." : ""}`
      );
      return;
    }

    const finalAnswers = { ...tempAnswers };
    Object.keys(otherText).forEach((qName) => {
      const question = survey?.questions.find((q) => q.name === qName);
      if (!question || !otherText[qName]?.trim()) return;

      if (question.type === "checkbox" && Array.isArray(tempAnswers[qName])) {
        finalAnswers[qName] = tempAnswers[qName].map((a: any) =>
          a?.value === "Other" ? { value: "Other", otherText: otherText[qName] } : a
        );
      } else if (question.type === "radiogroup" && tempAnswers[qName]?.value === "Other") {
        finalAnswers[qName] = { value: "Other", otherText: otherText[qName] };
      }
    });

    setAnswers(finalAnswers);
    setIsSubmitted(true);
  };

  // Handle survey restart
  const handleRestart = () => {
    setAnswers({});
    setTempAnswers({});
    setOtherText({});
    setFileError({});
    setIsSubmitted(false);
  };

  // Navigate back to survey creator with query parameters
  const handleBackToCreator = () => {
    const effectiveSurveyId = propSurveyId || (params.surveyId as string);
    if (effectiveSurveyId && survey) {
      const queryParams = new URLSearchParams({
        surveyId: effectiveSurveyId,
        title: survey.title || "Untitled Survey",
        description: survey.description || "No description provided",
      }).toString();
      router.push(`/surveycreator?${queryParams}`);
    } else {
      console.error("Survey ID or survey data not found");
    }
  };

  // Render question text
  const renderQuestionText = (text: string) => {
    try {
      return resolveVariables(text, tempAnswers);
    } catch (error) {
      console.error("Error resolving variables:", error);
      return text;
    }
  };

  // Get columns for matrix
  const getColumns = (question: Question): string[] => {
    return question.columnsFrom ? getDynamicChoices(question, tempAnswers) : question.columns || [];
  };

  // Get rows for matrix
  const getRows = (question: Question): string[] => {
    return question.rowsFrom ? getDynamicChoices({ ...question, type: "matrix", rows: undefined }, tempAnswers) : question.rows || [];
  };

  // Get visible questions
  const getVisibleQuestions = (currentAnswers: { [key: string]: any }) => {
    if (!survey) return [];
    const visible: Question[] = [];
    let skipTo: string | null = null;

    survey.questions.forEach((question, index) => {
      if (skipTo && question.name !== skipTo && skipTo !== "last") {
        return;
      }

      if (shouldShowQuestion(question, currentAnswers, survey.questions, index)) {
        visible.push(question);

        const answer = currentAnswers[question.name];
        if (question.goTo && answer) {
          let answerValue: string | undefined;
          if (question.type === "radiogroup") {
            answerValue = answer?.value === "Other" ? "Other" : answer?.value;
          } else if (question.type === "checkbox" && Array.isArray(answer)) {
            answerValue = answer.some((a: any) => a?.value === "Other") ? "Other" : answer[0]?.value;
          } else if (question.type === "file") {
            answerValue = answer ? "Uploaded" : undefined;
          } else {
            answerValue = answer;
          }

          if (answerValue && question.goTo[answerValue]) {
            skipTo = question.goTo[answerValue];
          }
        }
      }
    });

    return visible;
  };

  if (!survey || survey.questions.length === 0) {
    return <div className="text-gray-500 text-center">No questions available.</div>;
  }

  if (isSubmitted) {
    return (
      <div className="p-4 max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold text-[var(--primary-color)] mb-4">{renderQuestionText(survey.title)}</h2>
        <p className="text-gray-600 mb-6">{renderQuestionText(survey.description)}</p>
        <div className="text-gray-500 mb-4 text-center">Thank you for completing the survey!</div>
        <div className="flex space-x-4 mt-4">
          <button
            onClick={handleRestart}
            className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
          >
            Restart Survey
          </button>
          <button
            onClick={handleBackToCreator}
            className="bg-gray-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
          >
            Back to Survey Builder
          </button>
        </div>
      </div>
    );
  }

  const visibleQuestions = getVisibleQuestions(tempAnswers);

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-[var(--primary-color)] mb-4">{renderQuestionText(survey.title)}</h2>
      <p className="text-gray-600 mb-6">{renderQuestionText(survey.description)}</p>
      {visibleQuestions.map((question, index) => {
        const questionNumber = `Q${index + 1}`;
        const columns = getColumns(question);
        const rows = getRows(question);

        return (
          <div key={question.name} className="mb-6 p-4 bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-[var(--primary-color)] mb-2">
              {questionNumber}: {renderQuestionText(question.title)}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </h3>
            {question.type === "radiogroup" && (
              <div className="mt-4 space-y-3">
                {getDynamicChoices(question, tempAnswers).map((choice) => (
                  <div key={choice} className="flex flex-col">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name={question.name}
                        value={choice}
                        checked={tempAnswers[question.name]?.value === choice}
                        onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                        className="mr-2 h-4 w-4"
                      />
                      <span className="text-gray-700">{choice}</span>
                    </label>
                    {choice === "Other" && question.hasOther && tempAnswers[question.name]?.value === "Other" && (
                      <input
                        type="text"
                        value={otherText[question.name] || ""}
                        onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                        className="mt-2 ml-6 w-3/4 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                        placeholder="Please specify"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
            {question.type === "checkbox" && (
              <div className="mt-4 space-y-3">
                {getDynamicChoices(question, tempAnswers).map((choice) => (
                  <div key={choice} className="flex flex-col">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name={question.name}
                        value={choice}
                        checked={Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].some((a: any) => a?.value === choice)}
                        onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                        className="mr-2 h-4 w-4"
                      />
                      <span className="text-gray-700">{choice}</span>
                    </label>
                    {choice === "Other" && question.hasOther && Array.isArray(tempAnswers[question.name]) && tempAnswers[question.name].some((a: any) => a?.value === "Other") && (
                      <input
                        type="text"
                        value={otherText[question.name] || ""}
                        onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                        className="mt-2 ml-6 w-3/4 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                        placeholder="Please specify"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
            {question.type === "text" && (
              <input
                type="text"
                value={tempAnswers[question.name] || ""}
                onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                className="mt-4 w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              />
            )}
            {question.type === "textarea" && (
              <textarea
                value={tempAnswers[question.name] || ""}
                onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                className="mt-4 w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                rows={4}
              />
            )}
            {question.type === "matrix" && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="border p-2 bg-gray-100"></th>
                      {columns.map((col) => (
                        <th key={col} className="border p-2 bg-gray-100 text-center">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length > 0 ? (
                      rows.map((row) => (
                        <tr key={row}>
                          <td className="border p-2">{row}</td>
                          {columns.map((col) => (
                            <td key={`${row}-${col}`} className="border p-2 text-center">
                              <label className="block">
                                <input
                                  type={question.cellType || "radio"}
                                  name={question.cellType === "radio" ? `${question.name}-${row}` : `${question.name}-${row}-${col}`}
                                  value={col}
                                  checked={
                                    question.cellType === "checkbox"
                                      ? Array.isArray(tempAnswers[`${question.name}-${row}-${col}`]) &&
                                        tempAnswers[`${question.name}-${row}-${col}`]?.includes(col)
                                      : tempAnswers[`${question.name}-${row}`] === col
                                  }
                                  onChange={(e) => handleTempAnswerChange(
                                    question.cellType === "radio" ? `${question.name}-${row}` : `${question.name}-${row}-${col}`,
                                    e.target.value
                                  )}
                                  className="mr-2 h-4 w-4"
                                />
                              </label>
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={columns.length + 1} className="border p-2 text-center text-gray-500">
                          Please answer the previous question to continue.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
            {question.type === "ranking" && (
              <div className="mt-4 space-y-3">
                {question.rankingOptions?.map((option) => (
                  <div key={option} className="flex items-center">
                    <input
                      type="number"
                      min="1"
                      value={tempAnswers[question.name]?.[option] || ""}
                      onChange={(e) => {
                        const rank = parseInt(e.target.value);
                        if (rank >= 1) {
                          handleTempAnswerChange(question.name, { ...tempAnswers[question.name], [option]: rank });
                        }
                      }}
                      className="w-16 p-2 border rounded-md mr-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                    />
                    <span className="text-gray-700">{option}</span>
                  </div>
                ))}
              </div>
            )}
            {question.type === "constantSum" && (
              <div className="mt-4 space-y-3">
                {question.constantSumItems?.map((item) => (
                  <div key={item} className="flex items-center">
                    <input
                      type="number"
                      min="0"
                      value={tempAnswers[question.name]?.[item] || ""}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        if (value >= 0) {
                          handleTempAnswerChange(question.name, { ...tempAnswers[question.name], [item]: value });
                        }
                      }}
                      className="w-16 p-2 border rounded-md mr-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                    />
                    <span className="text-gray-700">{item}</span>
                  </div>
                ))}
                <p className="text-sm text-gray-600">
                  Total: {Object.values(tempAnswers[question.name] || {}).reduce((sum: number, val: number) => sum + (val || 0), 0)} /{" "}
                  {question.constantSumTotal}
                </p>
              </div>
            )}
            {question.type === "dragDrop" && (
              <div className="mt-4">
                <p className="text-sm text-gray-600 font-medium">Draggable Items:</p>
                <ul className="list-disc pl-5 mt-1">
                  {question.draggableItems?.map((item) => (
                    <li key={item} className="text-gray-700">{item}</li>
                  ))}
                </ul>
                <p className="text-sm text-gray-600 font-medium mt-2">Drop Targets:</p>
                <ul className="list-disc pl-5 mt-1">
                  {question.dropTargets?.map((target) => (
                    <li key={target} className="text-gray-700">{target}</li>
                  ))}
                </ul>
              </div>
            )}
            {question.type === "html" && (
              <div className="mt-4" dangerouslySetInnerHTML={{ __html: renderQuestionText(question.title) }} />
            )}
            {question.type === "file" && (
              <div className="mt-4">
                <input
                  type="file"
                  accept={question.accept || "image/jpeg,image/png,video/mp4"}
                  onChange={(e) => handleTempAnswerChange(question.name, e.target.files?.[0])}
                  className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                />
                {fileError[question.name] && (
                  <p className="text-red-500 text-sm mt-2">{fileError[question.name]}</p>
                )}
                {tempAnswers[question.name] && !fileError[question.name] && (
                  <p className="text-green-500 text-sm mt-2">File selected successfully.</p>
                )}
              </div>
            )}
            {/* <button
              onClick={() => handleQuestionSubmit(question)}
              className="mt-4 bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
            >
              Submit
            </button> */}
          </div>
        );
      })}
      <div className="flex space-x-4 mt-4">
        <button
          onClick={handleGlobalSubmit}
          className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
        >
          Submit Survey
        </button>
        <button
          onClick={handleRestart}
          className="bg-gray-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
        >
          Restart
        </button>
        <button
          onClick={handleBackToCreator}
          className="bg-gray-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
        >
          Back to Survey Builder
        </button>
      </div>
    </div>
  );
});

QuestionRenderer.displayName = "QuestionRenderer";

export default QuestionRenderer;
