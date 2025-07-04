
"use client";

import React, { useState, forwardRef, useImperativeHandle } from "react";
import { Survey, Question, resolveVariables, getDynamicChoices, isValidAnswer, shouldShowQuestion } from "../logicUtils";

interface SurveyRendererProps {
  surveyId: string;
  previewSurvey: Survey;
}

const SurveyRenderer = forwardRef(({ surveyId, previewSurvey }: SurveyRendererProps, ref) => {
  const [answers, setAnswers] = useState<{ [key: string]: any }>({});
  const [tempAnswers, setTempAnswers] = useState<{ [key: string]: any }>({});
  const [otherText, setOtherText] = useState<{ [key: string]: string }>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  useImperativeHandle(ref, () => ({
    reset: () => {
      setAnswers({});
      setTempAnswers({});
      setOtherText({});
      setIsSubmitted(false);
    },
  }));

  const handleTempAnswerChange = (questionName: string, value: any, isOther: boolean = false) => {
    const question = previewSurvey.questions.find((q) => q.name === questionName.split("-")[0]);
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
          const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
          const updated = current.includes(value)
            ? current.filter((v: string) => v !== value)
            : [...current, value];
          return { ...prev, [questionName]: updated };
        });
      } else {
        setTempAnswers((prev) => ({ ...prev, [questionName]: value }));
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
    } else {
      setTempAnswers((prev) => ({ ...prev, [questionName]: value }));
    }
  };

  const handleQuestionSubmit = (question: Question) => {
    if (question.required && !isValidAnswer(question, tempAnswers[question.name])) {
      alert(`Please provide a valid answer for ${question.name}${question.type === "checkbox" || question.type === "radiogroup" ? ". For 'Other', please specify your answer." : "."}`);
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

  const handleGlobalSubmit = () => {
    const invalidQuestions = previewSurvey.questions.filter(
      (question) =>
        question.required &&
        getVisibleQuestions(tempAnswers).some((q) => q.name === question.name) &&
        !isValidAnswer(question, tempAnswers[question.name])
    );

    if (invalidQuestions.length > 0) {
      alert(
        `Please provide valid answers for the following required questions: ${invalidQuestions
          .map((q) => q.name)
          .join(", ")}.${invalidQuestions.some((q) => q.type === "checkbox" || q.type === "radiogroup") ? " For 'Other', please specify your answer." : ""}`
      );
      return;
    }

    const finalAnswers = { ...tempAnswers };
    Object.keys(otherText).forEach((qName) => {
      const question = previewSurvey.questions.find((q) => q.name === qName);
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

  const handleRestart = () => {
    setAnswers({});
    setTempAnswers({});
    setOtherText({});
    setIsSubmitted(false);
  };

  const renderQuestionText = (text: string) => {
    try {
      return resolveVariables(text, tempAnswers);
    } catch (error) {
      console.error("Error resolving variables:", error);
      return text;
    }
  };

  const getColumns = (question: Question): string[] => {
    return question.columnsFrom ? getDynamicChoices(question, tempAnswers) : question.columns || [];
  };

  const getRows = (question: Question): string[] => {
    return question.rowsFrom ? getDynamicChoices({ ...question, type: "matrix", rows: undefined }, tempAnswers) : question.rows || [];
  };

  const getGoToInfo = (question: Question): string => {
    if (!question.goTo || Object.keys(question.goTo).length === 0) return "";
    return Object.entries(question.goTo)
      .map(([choice, target]) => `${choice} → ${target}`)
      .join(", ");
  };

  const renderAnswer = (question: Question, answer: any): string => {
    if (!answer) return "Not answered";
    if (question.type === "matrix") {
      const entries = Object.entries(answer || {});
      if (entries.length === 0) return "Not answered";
      return entries
        .map(([key, value]) => {
          const [_, row, col] = key.split("-");
          if (question.cellType === "checkbox" && Array.isArray(value)) {
            return `${row}/${col}: ${value.join(", ")}`;
          }
          return `${row}/${col}: ${value}`;
        })
        .join(", ");
    }
    if (question.type === "ranking" || question.type === "constantSum") {
      const entries = Object.entries(answer || {});
      if (entries.length === 0) return "Not answered";
      return entries.map(([key, value]) => `${key}: ${value}`).join(", ");
    }
    if (question.type === "checkbox") {
      if (!Array.isArray(answer) || answer.length === 0) return "Not answered";
      return answer
        .map((a: any) => (a?.value === "Other" ? a?.otherText || "Other" : a?.value || "None"))
        .filter(Boolean)
        .join(", ");
    }
    if (question.type === "radiogroup") {
      if (!answer?.value) return "Not answered";
      return answer?.value === "Other" ? answer?.otherText || "Other" : answer?.value;
    }
    if (question.type === "dragDrop") {
      if (!Array.isArray(answer) || answer.length === 0) return "Not answered";
      return answer.map((a: any) => a?.item || a || "None").join(", ");
    }
    return typeof answer === "string" ? answer : JSON.stringify(answer);
  };

  const getLogicDescription = (question: Question): string => {
    const descriptions: string[] = [];
    if (question.visibleIf?.question) {
      descriptions.push(
        `Show if ${question.visibleIf.question} ${question.visibleIf.operator} "${question.visibleIf.value || "any value"}"`
      );
    }
    if (question.goTo && Object.keys(question.goTo).length > 0) {
      descriptions.push(`Go To: ${getGoToInfo(question)}`);
    }
    if (question.columnsFrom) {
      const refAnswer = tempAnswers[question.columnsFrom] || [];
      const choices = Array.isArray(refAnswer)
        ? refAnswer.map((a: any) => a?.otherText || a?.value || "None").join(", ")
        : refAnswer?.otherText || refAnswer?.value || "None";
      descriptions.push(`Carryforward Columns from ${question.columnsFrom}: ${choices || "No answers yet"}`);
    }
    if (question.rowsFrom) {
      const refAnswer = tempAnswers[question.rowsFrom] || [];
      const choices = Array.isArray(refAnswer)
        ? refAnswer.map((a: any) => a?.otherText || a?.value || "None").join(", ")
        : refAnswer?.otherText || refAnswer?.value || "None";
      descriptions.push(`Carryforward Rows from ${question.rowsFrom}: ${choices || "No answers yet"}`);
    }
    if (question.carryForwardChoicesFrom) {
      const refAnswer = tempAnswers[question.carryForwardChoicesFrom] || [];
      const choices = Array.isArray(refAnswer)
        ? refAnswer.map((a: any) => a?.otherText || a?.value || "None").join(", ")
        : refAnswer?.otherText || refAnswer?.value || "None";
      descriptions.push(`Carryforward Choices from ${question.carryForwardChoicesFrom}: ${choices || "No answers yet"}`);
    }
    return descriptions.join(" | ");
  };

  const getVisibleQuestions = (currentAnswers: { [key: string]: any }) => {
    const visible: Question[] = [];
    let skipTo: string | null = null;

    previewSurvey.questions.forEach((question, index) => {
      if (skipTo && question.name !== skipTo && skipTo !== "last") {
        return;
      }

      if (shouldShowQuestion(question, currentAnswers, previewSurvey.questions, index)) {
        visible.push(question);

        const answer = currentAnswers[question.name];
        if (question.goTo && answer) {
          let answerValue: string | undefined;
          if (question.type === "radiogroup") {
            answerValue = answer?.value === "Other" ? "Other" : answer?.value;
          } else if (question.type === "checkbox" && Array.isArray(answer)) {
            answerValue = answer.some((a: any) => a?.value === "Other") ? "Other" : answer[0]?.value;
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

  if (!previewSurvey || previewSurvey.questions.length === 0) {
    return <div className="text-gray-500">No questions added yet.</div>;
  }

  if (isSubmitted) {
    const visibleQuestions = getVisibleQuestions(answers);

    return (
      <div className="p-4">
        <h2 className="text-2xl font-bold text-[var(--primary-color)] mb-4">{renderQuestionText(previewSurvey.title)}</h2>
        <p className="text-gray-600 mb-6">{renderQuestionText(previewSurvey.description)}</p>
        <div className="text-gray-500 mb-4">Thank you for completing the survey! Your responses:</div>
        {visibleQuestions.map((question, index) => (
          <div key={question.name} className="mb-6 p-6 bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-[var(--primary-color)] mb-2">
              Q{index + 1}: {renderQuestionText(question.title)}
            </h3>
            <div className="text-sm text-gray-500 mb-2">
              <p>Type: {question.type}{question.required && " (Required)"}</p>
              <p>Logic: {getLogicDescription(question) || "None"}</p>
              <p>Answer: {renderAnswer(question, answers[question.name])}</p>
            </div>
          </div>
        ))}
        <button
          onClick={handleRestart}
          className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
        >
          Restart Survey
        </button>
      </div>
    );
  }

  const visibleQuestions = getVisibleQuestions(tempAnswers);

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold text-[var(--primary-color)] mb-4">{renderQuestionText(previewSurvey.title)}</h2>
      <p className="text-gray-600 mb-6">{renderQuestionText(previewSurvey.description)}</p>
      {visibleQuestions.map((question, index) => {
        const questionNumber = `Q${index + 1}`;
        const columns = getColumns(question);
        const rows = getRows(question);

        return (
          <div key={question.name} className="mb-6 p-6 bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-[var(--primary-color)] mb-2">
              {questionNumber}: {renderQuestionText(question.title)}
            </h3>
            <div className="text-sm text-gray-500 mb-2">
              <p>Type: {question.type}{question.required && " (Required)"}</p>
              <p>Logic: {getLogicDescription(question) || "None"}</p>
              <p>Current Answer: {renderAnswer(question, tempAnswers[question.name])}</p>
            </div>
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
                          No rows available. Please answer the previous question to populate rows.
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
            <button
              onClick={() => handleQuestionSubmit(question)}
              className="mt-4 bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
            >
              Submit Question
            </button>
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
          Restart Survey
        </button>
      </div>
    </div>
  );
});

SurveyRenderer.displayName = "SurveyRenderer";

export default SurveyRenderer;