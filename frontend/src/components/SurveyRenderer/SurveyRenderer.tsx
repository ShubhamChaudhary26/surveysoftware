"use client";

import React, { useState, forwardRef, useImperativeHandle } from "react";
import { Survey, Question, resolveVariables, getDynamicChoices, isValidAnswer, isQuestionVisible, getNextQuestion } from "../logicUtils";

interface SurveyRendererProps {
  surveyId: string;
  previewSurvey: Survey | null;
}

interface SurveyRendererRef {
  reset: () => void;
}

const SurveyRenderer = forwardRef<SurveyRendererRef, SurveyRendererProps>(({ surveyId, previewSurvey }, ref) => {
  const [answers, setAnswers] = useState<{ [key: string]: any }>({});
  const [tempAnswers, setTempAnswers] = useState<{ [key: string]: any }>({});
  const [otherText, setOtherText] = useState<{ [key: string]: string }>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  console.log("previewSurvey:", JSON.stringify(previewSurvey, null, 2));

  useImperativeHandle(ref, () => ({
    reset: () => {
      setAnswers({});
      setTempAnswers({});
      setOtherText({});
      setIsSubmitted(false);
      console.log("Survey reset - tempAnswers:", tempAnswers);
    },
  }));

  const handleTempAnswerChange = (questionName: string, value: any, isOther: boolean = false) => {
    const question = previewSurvey?.questions.find((q) => q.name === questionName.split("-")[0]);
    if (!question) {
      console.error(`Question not found: ${questionName}`);
      return;
    }

    console.log(`handleTempAnswerChange: ${questionName}, value:`, value, "isOther:", isOther);

    if (question.type === "file") {
      setTempAnswers((prev) => ({
        ...prev,
        [questionName]: value instanceof File ? value : value || "",
      }));
      console.log(`File answer for ${questionName}:`, value instanceof File ? value.name : value);
    } else if (isOther) {
      setOtherText((prev) => ({ ...prev, [questionName]: value }));
      if (question.type === "checkbox") {
        setTempAnswers((prev) => {
          const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
          const updated = current.some((c: any) => c?.value === "Other")
            ? current.map((c: any) => (c?.value === "Other" ? { value: "Other", otherText: value } : c))
            : [...current, { value: "Other", otherText: value }];
          console.log(`Checkbox 'Other' for ${questionName}:`, updated);
          return { ...prev, [questionName]: updated };
        });
      } else {
        setTempAnswers((prev) => {
          console.log(`Radio/Dropdown 'Other' for ${questionName}:`, { value: "Other", otherText: value });
          return { ...prev, [questionName]: { value: "Other", otherText: value } };
        });
      }
    } else if (questionName.includes("-") && (question.type === "matrixrating" || question.type === "matrixtextbox")) {
      setTempAnswers((prev) => {
        const updatedValue = value || ""; // Always store value, even if empty, for matrixtextbox
        console.log(`Updating ${question.type}:`, { key: questionName, value: updatedValue });
        return { ...prev, [questionName]: updatedValue };
      });
    } else if (questionName.includes("-") && question.type === "matrix") {
      const [, row] = questionName.split("-");
      setTempAnswers((prev) => {
        const key = `${question.name}-${row}`;
        console.log(`Matrix answer for ${key}:`, value);
        return { ...prev, [key]: value };
      });
    } else if (question.type === "checkbox") {
      setTempAnswers((prev) => {
        const current = Array.isArray(prev[questionName]) ? prev[questionName] : [];
        if (value === "None of the Above") {
          console.log(`Checkbox 'None of the Above' for ${questionName}:`, [{ value: "None of the Above" }]);
          return { ...prev, [questionName]: [{ value: "None of the Above" }] };
        }
        const updated = current.some((c: any) => c?.value === value)
          ? current.filter((c: any) => c?.value !== value && c?.value !== "None of the Above")
          : [...current.filter((c: any) => c?.value !== "None of the Above"), { value }];
        console.log(`Checkbox answer for ${questionName}:`, updated);
        return { ...prev, [questionName]: updated };
      });
      if (value !== "Other") {
        setOtherText((prev) => {
          const current = Array.isArray(tempAnswers[questionName]) ? tempAnswers[questionName] : [];
          if (!current.some((c: any) => c?.value === "Other")) {
            console.log(`Clearing otherText for ${questionName}`);
            return { ...prev, [questionName]: "" };
          }
          return prev;
        });
      }
    } else if (question.type === "radiogroup" || question.type === "dropdown") {
      setTempAnswers((prev) => {
        console.log(`Answer for ${questionName} (${question.type}):`, { value });
        return { ...prev, [questionName]: { value } };
      });
      if (value !== "Other") {
        setOtherText((prev) => {
          console.log(`Clearing otherText for ${questionName}`);
          return { ...prev, [questionName]: "" };
        });
      }
    } else {
      setTempAnswers((prev) => {
        console.log(`Answer for ${questionName} (${question.type}):`, value);
        return { ...prev, [questionName]: value };
      });
    }
  };

  const handleQuestionSubmit = (question: Question) => {
    if (question.required && !isValidAnswer(question, tempAnswers)) {
      const errorMessage =
        question.type === "checkbox" || question.type === "radiogroup" || question.type === "dropdown"
          ? tempAnswers[question.name]?.value === "Other" && !otherText[question.name]?.trim()
            ? "Please specify your answer for 'Other'."
            : "Please select an option."
          : question.type === "matrixrating"
          ? "Please select a rating for each row."
          : question.type === "matrixtextbox"
          ? "Please fill in at least one cell."
          : question.type === "file"
          ? "Please upload a file."
          : "Please provide a valid answer.";
      console.log(`Validation error for ${question.name}:`, errorMessage);
      alert(`Please provide a valid answer for ${question.name}: ${errorMessage}`);
      return;
    }

    let finalAnswer: any = {};
    if (question.type === "matrix") {
      const rows = getRows(question);
      rows.forEach((row) => {
        const key = `${question.name}-${row}`;
        if (tempAnswers[key]) {
          finalAnswer[key] = tempAnswers[key];
        }
      });
    } else if (question.type === "matrixrating") {
      const rows = getRows(question);
      rows.forEach((row) => {
        const key = `${question.name}-${row}`;
        if (tempAnswers[key]) {
          finalAnswer[key] = tempAnswers[key];
        }
      });
    } else if (question.type === "matrixtextbox") {
      const rows = getRows(question);
      const columns = getColumns(question);
      rows.forEach((row) => {
        columns.forEach((column) => {
          const key = `${question.name}-${row}-${column}`;
          finalAnswer[key] = tempAnswers[key] || ""; // Include all cells, even empty
        });
      });
    } else if (otherText[question.name]?.trim() && (question.type === "checkbox" || question.type === "radiogroup" || question.type === "dropdown")) {
      if (question.type === "checkbox" && Array.isArray(tempAnswers[question.name])) {
        finalAnswer = tempAnswers[question.name].map((a: any) =>
          a?.value === "Other" ? { value: "Other", otherText: otherText[question.name] } : a
        );
      } else if ((question.type === "radiogroup" || question.type === "dropdown") && tempAnswers[question.name]?.value === "Other") {
        finalAnswer = { value: "Other", otherText: otherText[question.name] };
      } else {
        finalAnswer = tempAnswers[question.name];
      }
    } else {
      finalAnswer = tempAnswers[question.name];
    }

    setAnswers((prev) => {
      console.log(`Submitted answer for ${question.name}:`, finalAnswer);
      return { ...prev, [question.name]: finalAnswer };
    });
  };

  const handleGlobalSubmit = async () => {
    if (!previewSurvey) {
      console.error("No survey loaded");
      alert("No survey loaded. Please ensure the survey is loaded correctly.");
      return;
    }

    const invalidQuestions = previewSurvey.questions.filter(
      (question) =>
        question.required &&
        getVisibleQuestions(tempAnswers).some((q) => q.name === question.name) &&
        !isValidAnswer(question, tempAnswers)
    );

    if (invalidQuestions.length > 0) {
      const errorMessage = `Please provide valid answers for the following required questions: ${invalidQuestions
        .map((q) => q.name)
        .join(", ")}.${invalidQuestions.some((q) => q.type === "checkbox" || q.type === "radiogroup" || q.type === "dropdown") ? " For 'Other', please specify your answer." : ""}${
        invalidQuestions.some((q) => q.type === "matrixrating") ? " For matrix rating questions, please select one option per row." : ""
      }${invalidQuestions.some((q) => q.type === "matrixtextbox") ? " For matrix textbox questions, please fill in at least one cell." : ""}${
        invalidQuestions.some((q) => q.type === "file") ? " For file questions, please upload a file." : ""
      }`;
      console.log("Validation errors:", invalidQuestions);
      alert(errorMessage);
      return;
    }

    const formData = new FormData();
    formData.append("surveyId", surveyId);
    formData.append("respondentId", "d98a438e-ade3-4c5f-baf7-1294c650a02d"); // Replace with dynamic respondentId
    const nonFileAnswers: { [key: string]: any } = {};
    previewSurvey.questions.forEach((question, index) => {
      const questionNumber = `Q${index + 1}`;
      if (question.type === "file" && tempAnswers[question.name] instanceof File) {
        console.log(`Appending file for ${question.name}, questionNumber: ${questionNumber}`);
        formData.append(question.name, tempAnswers[question.name]);
        formData.append(`questionNumber_${question.name}`, questionNumber);
      } else {
        nonFileAnswers[question.name] = tempAnswers[question.name];
      }
    });
    formData.append("answers", JSON.stringify(nonFileAnswers));

    console.log("Sending FormData to backend:", {
      surveyId,
      respondentId: "d98a438e-ade3-4c5f-baf7-1294c650a02d",
      questionNumbers: Object.fromEntries(formData.entries()),
      nonFileAnswers,
      files: Object.keys(tempAnswers).filter((k) => tempAnswers[k] instanceof File),
    });

    try {
      const response = await fetch(`/api/responses`, {
        method: "POST",
        body: formData,
      });
      const responseData = await response.json();
      console.log("Backend response:", JSON.stringify(responseData, null, 2));

      if (!response.ok) {
        console.error("Backend error:", {
          status: response.status,
          statusText: response.statusText,
          data: responseData,
        });
        throw new Error(responseData.error || responseData.details || `HTTP error ${response.status}: ${response.statusText}`);
      }

      setAnswers(tempAnswers);
      setIsSubmitted(true);
      console.log("Survey submitted, final answers:", tempAnswers);
    } catch (err: any) {
      console.error("Error saving survey:", err);
      alert(`Failed to submit survey: ${err.message}`);
    }
  };

  const handleRestart = () => {
    setAnswers({});
    setTempAnswers({});
    setOtherText({});
    setIsSubmitted(false);
    console.log("Survey reset - tempAnswers:", tempAnswers);
  };

  const renderQuestionText = (text: string) => {
    try {
      const resolved = resolveVariables(text, tempAnswers, previewSurvey?.questions || [], otherText);
      console.log(`Rendering question text: ${text} -> ${resolved}`);
      return resolved;
    } catch (error) {
      console.error("Error resolving variables:", error);
      return text;
    }
  };

  const getColumns = (question: Question): string[] => {
    let columns: string[] = [];
    if (question.type === "matrixrating") {
      const min = question.scaleMin ?? question.minValue ?? 1;
      const max = question.scaleMax ?? question.maxValue ?? 5;
      if (min !== undefined && max !== undefined) {
        columns = Array.from({ length: max - min + 1 }, (_, i) => (min + i).toString());
      }
    } else {
      columns = question.columns?.length
        ? question.columns
        : getDynamicChoices(question, tempAnswers, previewSurvey?.questions || []);
    }
    if (columns.length === 0 && (question.type === "matrixrating" || question.type === "matrixtextbox")) {
      console.warn(`No columns defined for ${question.name}, using default columns`);
      columns = question.type === "matrixrating" ? ["1", "2", "3", "4", "5"] : ["Column1", "Column2"];
    }
    console.log(`getColumns for ${question.name}:`, columns);
    return columns;
  };

  const getRows = (question: Question): string[] => {
    const rows = question.rows?.length
      ? question.rows
      : getDynamicChoices({ ...question, type: question.type, rows: undefined }, tempAnswers, previewSurvey?.questions || []);
    console.log(`getRows for ${question.name}:`, rows);
    return rows.length > 0 ? rows : ["Row1"];
  };

  const getGoToInfo = (question: Question): string => {
    if (!question.goTo || Object.keys(question.goTo).length === 0) return "";
    return Object.entries(question.goTo)
      .map(([choice, target]) => `${choice} → ${target}`)
      .join(", ");
  };

  const renderAnswer = (question: Question): string => {
    const answer = tempAnswers[question.name] || answers[question.name];
    if (!answer) return "Not answered";
    if (question.type === "matrixrating") {
      const entries = Object.entries(answer || {});
      if (entries.length === 0) return "Not answered";
      return entries
        .map(([key, value]) => {
          const [, row] = key.split("-");
          return `${row}: ${value}`;
        })
        .join(", ");
    }
    if (question.type === "matrixtextbox") {
      const entries = Object.entries(answer || {});
      if (entries.length === 0) return "Not answered";
      return entries
        .map(([key, value]) => {
          const [, row, column] = key.split("-");
          return `${row}/${column}: ${value}`;
        })
        .join(", ");
    }
    if (question.type === "matrix") {
      const entries = Object.entries(answer || {});
      if (entries.length === 0) return "Not answered";
      return entries
        .map(([key, value]) => {
          const [, row] = key.split("-");
          return `${row}: ${value}`;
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
    if (question.type === "radiogroup" || question.type === "dropdown") {
      if (!answer?.value) return "Not answered";
      return answer?.value === "Other" ? answer?.otherText || "Other" : answer?.value;
    }
    if (question.type === "dragDrop") {
      if (!Array.isArray(answer) || answer.length === 0) return "Not answered";
      return answer.map((a: any) => a?.item || a || "None").join(", ");
    }
    if (question.type === "slider") {
      return answer?.toString() || "Not answered";
    }
    if (question.type === "file") {
      return answer instanceof File ? answer.name : answer || "Not answered";
    }
    return typeof answer === "string" ? answer : JSON.stringify(answer);
  };

  const getVisibleQuestions = (answers: { [key: string]: any }) => {
    if (!previewSurvey || !previewSurvey.questions) {
      console.warn("No survey or questions available");
      return [];
    }

    const visibleQuestions: Question[] = [];
    let currentIndex = 0;

    while (currentIndex < previewSurvey.questions.length) {
      const question = previewSurvey.questions[currentIndex];
      if (isQuestionVisible(question, answers, previewSurvey.questions)) {
        console.log(`Question ${question.name} is visible`);
        visibleQuestions.push(question);

        const nextQuestionName = getNextQuestion(question, answers, previewSurvey.questions);
        if (nextQuestionName) {
          if (nextQuestionName === "last") {
            console.log(`Jumping to end for ${question.name}`);
            break;
          }
          const targetIndex = previewSurvey.questions.findIndex((q) => q.name === nextQuestionName);
          if (targetIndex !== -1) {
            console.log(`Jumping to ${nextQuestionName} (index ${targetIndex}) for ${question.name}`);
            currentIndex = targetIndex;
            continue;
          } else {
            console.warn(`GoTo target ${nextQuestionName} not found for ${question.name}, continuing to next question`);
            currentIndex++;
          }
        } else {
          currentIndex++;
        }
      } else {
        console.log(`Question ${question.name} is hidden due to visibleIf`);
        currentIndex++;
      }
    }

    console.log("Visible questions:", visibleQuestions.map((q) => q.name));
    return visibleQuestions;
  };

  const getQuestionChoices = (question: Question): string[] => {
    const choices = getDynamicChoices(question, tempAnswers, previewSurvey?.questions || []);
    console.log(`Choices for ${question.name} (${question.type}):`, choices);

    const finalChoices = [...choices];
    if (question.hasOther && !finalChoices.includes("Other")) {
      finalChoices.push("Other");
    }
    if (question.hasNone && !finalChoices.includes("None of the Above")) {
      finalChoices.push("None of the Above");
    }

    return finalChoices;
  };

  if (!previewSurvey) {
    return <div className="text-center text-gray-600">No survey loaded</div>;
  }

  return (
    <div className="space-y-6 p-6 max-w-3xl mx-auto flex flex-col rounded-lg max-h-[600px] overflow-y-auto">
      <h2 className="text-2xl font-bold text-[var(--primary-color)]">{renderQuestionText(previewSurvey.title)}</h2>
      <p className="text-gray-600">{renderQuestionText(previewSurvey.description)}</p>
      {isSubmitted ? (
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-[var(--primary-color)]">Survey Results</h3>
          {previewSurvey.questions.map((question, index) => (
            <div key={question.name} className="p-4 bg-gray-100 rounded-md shadow-sm">
              <p>
                <strong>Q{index + 1}: {renderQuestionText(question.title)}</strong> ({question.name}, {question.type})
              </p>
              <p>Answer: {renderAnswer(question)}</p>
              {question.goTo && Object.keys(question.goTo).length > 0 && <p>Go To: {getGoToInfo(question)}</p>}
              {question.visibleIf?.question && (
                <p>
                  Visible If: {question.visibleIf.question} {question.visibleIf.operator} "{question.visibleIf.value || "any value"}"
                </p>
              )}
            </div>
          ))}
          <button
            onClick={handleRestart}
            className="mt-4 bg-[var(--primary-color)] text-white py-2 px-4 rounded-md hover:bg-opacity-90"
          >
            Restart Survey
          </button>
        </div>
      ) : (
        <div className="flex-1">
          {getVisibleQuestions(tempAnswers).map((question, index) => {
            const rows = getRows(question);
            const columns = getColumns(question);
            console.log(`Rendering question: ${question.name} (Q${index + 1}, ${question.type}), rows:`, rows, `columns:`, columns);
            return (
              <div
                key={question.name}
                className="border p-4 rounded-md bg-white shadow-md w-full mb-4 box-border relative"
              >
                <h3 className="text-lg font-semibold text-[var(--primary-color)]">
                  Q{index + 1}: {renderQuestionText(question.title)}
                  {question.required && <span className="text-red-500"> *</span>}
                </h3>
                <p className="text-sm text-gray-600 mt-2">
                  Type: {question.type}
                  {question.visibleIf?.question && (
                    <>
                      {" | "}Visible If: {question.visibleIf.question} {question.visibleIf.operator} "{question.visibleIf.value || "any value"}"
                    </>
                  )}
                  {question.goTo && Object.keys(question.goTo).length > 0 && (
                    <>
                      {" | "}Go To: {getGoToInfo(question)}
                    </>
                  )}
                  {(question.rowsFrom || question.columnsFrom) && (
                    <>
                      {" | "}
                      {question.rowsFrom && `Rows from: ${question.rowsFrom}`}
                      {question.rowsFrom && question.columnsFrom && ", "}
                      {question.columnsFrom && `Columns from: ${question.columnsFrom}`}
                    </>
                  )}
                </p>
                {question.type === "dropdown" && (
                  <div className="mt-4 w-full">
                    <select
                      value={tempAnswers[question.name]?.value || ""}
                      onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                      className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                    >
                      <option value="">Select an option</option>
                      {getQuestionChoices(question)
                        .filter(
                          (choice) =>
                            !(question.hasOther && choice === "Other") &&
                            !(question.hasNone && choice === "None of the Above")
                        )
                        .map((choice) => (
                          <option key={choice} value={choice}>
                            {choice}
                          </option>
                        ))}
                      {question.hasNone && <option value="None of the Above">None of the Above</option>}
                      {question.hasOther && <option value="Other">Other</option>}
                    </select>
                    {tempAnswers[question.name]?.value === "Other" && (
                      <input
                        type="text"
                        value={otherText[question.name] || ""}
                        onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                        className="w-full p-2 border rounded-md mt-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                        placeholder="Please specify"
                      />
                    )}
                  </div>
                )}
                {(question.type === "radiogroup" || question.type === "checkbox") && (
                  <div className="space-y-2 mt-4">
                    {getQuestionChoices(question)
                      .filter(
                        (choice) =>
                          !(question.hasOther && choice === "Other") &&
                          !(question.hasNone && choice === "None of the Above")
                      )
                      .map((choice) => (
                        <label key={choice} className="flex items-center">
                          <input
                            type={question.type === "checkbox" ? "checkbox" : "radio"}
                            name={question.name}
                            value={choice}
                            checked={
                              question.type === "checkbox"
                                ? (tempAnswers[question.name] || []).some((c: any) => c?.value === choice)
                                : tempAnswers[question.name]?.value === choice
                            }
                            onChange={() => handleTempAnswerChange(question.name, choice)}
                            className="mr-2 h-4 w-4"
                          />
                          <span>{choice}</span>
                        </label>
                      ))}
                    {question.hasNone && (
                      <label className="flex items-center">
                        <input
                          type={question.type === "checkbox" ? "checkbox" : "radio"}
                          name={question.name}
                          value="None of the Above"
                          checked={
                            question.type === "checkbox"
                              ? (tempAnswers[question.name] || []).some((c: any) => c?.value === "None of the Above")
                              : tempAnswers[question.name]?.value === "None of the Above"
                          }
                          onChange={() => handleTempAnswerChange(question.name, "None of the Above")}
                          className="mr-2 h-4 w-4"
                        />
                        <span>None of the Above</span>
                      </label>
                    )}
                    {question.hasOther && (
                      <div>
                        <label className="flex items-center">
                          <input
                            type={question.type === "checkbox" ? "checkbox" : "radio"}
                            name={question.name}
                            value="Other"
                            checked={
                              question.type === "checkbox"
                                ? (tempAnswers[question.name] || []).some((c: any) => c?.value === "Other")
                                : tempAnswers[question.name]?.value === "Other"
                            }
                            onChange={() => handleTempAnswerChange(question.name, "Other")}
                            className="mr-2 h-4 w-4"
                          />
                          <span>Other</span>
                        </label>
                        {(question.type === "checkbox"
                          ? (tempAnswers[question.name] || []).some((c: any) => c?.value === "Other")
                          : tempAnswers[question.name]?.value === "Other") && (
                          <input
                            type="text"
                            value={otherText[question.name] || ""}
                            onChange={(e) => handleTempAnswerChange(question.name, e.target.value, true)}
                            className="w-full p-2 border rounded-md mt-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                            placeholder="Please specify"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}
                {(question.type === "text" || question.type === "textarea") && (
                  <div className="mt-4">
                    <input
                      type={question.type}
                      value={tempAnswers[question.name] || ""}
                      onChange={(e) => handleTempAnswerChange(question.name, e.target.value)}
                      className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                      placeholder="Enter your answer"
                    />
                  </div>
                )}
                {question.type === "matrix" && (
                  <div className="mt-4 overflow-x-auto">
                    {rows.length > 0 && columns.length > 0 ? (
                      <table className="w-full border-collapse">
                        <thead>
                          <tr>
                            <th className="border p-2 bg-gray-100"></th>
                            {columns.map((column) => (
                              <th key={column} className="border p-2 bg-gray-100">{column}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row) => (
                            <tr key={row}>
                              <td className="border p-2">{row}</td>
                              {columns.map((column) => (
                                <td key={column} className="border p-2 text-center">
                                  {question.cellType === "radio" && (
                                    <input
                                      type="radio"
                                      name={`${question.name}-${row}`}
                                      value={column}
                                      checked={tempAnswers[`${question.name}-${row}`] === column}
                                      onChange={() => handleTempAnswerChange(`${question.name}-${row}`, column)}
                                      className="h-4 w-4"
                                    />
                                  )}
                                  {question.cellType === "checkbox" && (
                                    <input
                                      type="checkbox"
                                      name={`${question.name}-${row}`}
                                      value={column}
                                      checked={(tempAnswers[`${question.name}-${row}`] || []).includes(column)}
                                      onChange={() => {
                                        const current = Array.isArray(tempAnswers[`${question.name}-${row}`])
                                          ? tempAnswers[`${question.name}-${row}`]
                                          : [];
                                        const updated = current.includes(column)
                                          ? current.filter((c: string) => c !== column)
                                          : [...current, column];
                                        handleTempAnswerChange(`${question.name}-${row}`, updated);
                                      }}
                                      className="h-4 w-4"
                                    />
                                  )}
                                  {question.cellType === "text" && (
                                    <input
                                      type="text"
                                      value={tempAnswers[`${question.name}-${row}`] || ""}
                                      onChange={(e) => handleTempAnswerChange(`${question.name}-${row}`, e.target.value)}
                                      className="w-full p-1 border rounded-md"
                                    />
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="text-red-500 text-sm">
                        Unable to display matrix: {rows.length === 0 ? "No rows available" : "No columns available"}.
                        {question.columnsFrom || question.rowsFrom
                          ? ` Please answer the referenced question (${question.rowsFrom || question.columnsFrom}) to continue.`
                          : " Please check the survey configuration."}
                      </p>
                    )}
                  </div>
                )}
                {question.type === "matrixrating" && (
                  <div className="mt-4 overflow-x-auto">
                    {rows.length > 0 && columns.length > 0 ? (
                      <div>
                        <p className="text-sm text-gray-600 mb-2">
                          ({(question.scaleMin ?? question.minValue ?? 1)} = {question.scaleMinLabel || question.minLabel || "Very Poor"}, 
                          {(question.scaleMax ?? question.maxValue ?? 5)} = {question.scaleMaxLabel || question.maxLabel || "Excellent"})
                        </p>
                        <table className="w-full border-collapse">
                          <thead>
                            <tr>
                              <th className="border p-2 bg-gray-100 font-semibold"></th>
                              {columns.map((column) => (
                                <th key={column} className="border p-2 bg-gray-100 font-semibold text-center">
                                  {column}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((row) => (
                              <tr key={row}>
                                <td className="border p-2 font-medium">{row}</td>
                                {columns.map((column) => (
                                  <td key={`${question.name}-${row}-${column}`} className="border p-2 text-center">
                                    <input
                                      type="radio"
                                      name={`${question.name}-${row}`}
                                      value={column}
                                      checked={tempAnswers[`${question.name}-${row}`] === column}
                                      onChange={() => handleTempAnswerChange(`${question.name}-${row}`, column)}
                                      className="h-4 w-4"
                                    />
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-red-500 text-sm">
                        Unable to display matrix rating: {rows.length === 0 ? "No rows available" : "No columns available"}.
                        {question.columnsFrom || question.rowsFrom
                          ? ` Please answer the referenced question (${question.rowsFrom || question.columnsFrom}) to continue.`
                          : " Please check the survey configuration."}
                      </p>
                    )}
                  </div>
                )}
                {question.type === "matrixtextbox" && (
                  <div className="mt-4 overflow-x-auto">
                    {rows.length > 0 && columns.length > 0 ? (
                      <table className="w-full border-collapse">
                        <thead>
                          <tr>
                            <th className="border p-2 bg-gray-100 font-semibold"></th>
                            {columns.map((column) => (
                              <th key={column} className="border p-2 bg-gray-100 font-semibold">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row) => (
                            <tr key={row}>
                              <td className="border p-2 font-medium">{row}</td>
                              {columns.map((column) => (
                                <td key={`${question.name}-${row}-${column}`} className="border p-2">
                                  <input
                                    type="text"
                                    value={tempAnswers[`${question.name}-${row}-${column}`] || ""}
                                    onChange={(e) => handleTempAnswerChange(`${question.name}-${row}-${column}`, e.target.value)}
                                    className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                                    placeholder="Enter your answer"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="text-red-500 text-sm">
                        Unable to display matrix textbox: {rows.length === 0 ? "No rows available" : "No columns available"}.
                        {question.columnsFrom || question.rowsFrom
                          ? ` Please answer the referenced question (${question.rowsFrom || question.columnsFrom}) to continue.`
                          : " Please check the survey configuration."}
                      </p>
                    )}
                  </div>
                )}
                {question.type === "slider" && (
                  <div className="mt-4">
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">{question.minLabel || question.minValue}</span>
                      <span className="text-gray-600">{question.maxLabel || question.maxValue}</span>
                    </div>
                    <input
                      type="range"
                      min={question.minValue ?? 0}
                      max={question.maxValue ?? 100}
                      step={question.step ?? 1}
                      value={tempAnswers[question.name] !== undefined ? Number(tempAnswers[question.name]) : (question.minValue ?? 0)}
                      onChange={(e) => {
                        const maxVal = Number(question.maxValue ?? 100);
                        const newValue = Math.min(Number(e.target.value), maxVal);
                        console.log(`Slider ${question.name} changed to:`, newValue, `maxVal: ${maxVal}`);
                        handleTempAnswerChange(question.name, newValue);
                      }}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                      aria-label={renderQuestionText(question.title) || "Slider question"}
                    />
                    <div className="flex justify-between mt-1 text-sm text-gray-500">
                      {Array.from(
                        { length: Math.floor(((question.maxValue ?? 100) - (question.minValue ?? 0)) / (question.step ?? 1)) + 1 },
                        (_, i) => (question.minValue ?? 0) + i * (question.step ?? 1)
                      ).map((value) => (
                        <span key={value}>{value}</span>
                      ))}
                    </div>
                    <div className="text-center mt-2 text-gray-700">
                      Selected: {tempAnswers[question.name] !== undefined ? Number(tempAnswers[question.name]) : (question.minValue ?? 0)}
                    </div>
                  </div>
                )}
                {question.type === "file" && (
                  <div className="mt-4 w-full">
                    <input
                      type="file"
                      accept={question.accept}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && question.maxSize && file.size > question.maxSize) {
                          alert(`File size exceeds ${question.maxSize / (1024 * 1024)} MB limit!`);
                          return;
                        }
                        handleTempAnswerChange(question.name, file || "");
                      }}
                      className="w-full p-2 border rounded-md file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-[var(--primary-color)] file:text-white hover:file:bg-opacity-90"
                    />
                  </div>
                )}
                <button
                  onClick={() => handleQuestionSubmit(question)}
                  className="mt-4 bg-[var(--primary-color)] text-white py-2 px-4 rounded-md hover:bg-opacity-90"
                >
                  Submit Question
                </button>
              </div>
            );
          })}
          <div className="w-full flex justify-center space-x-4 mt-6">
            <button
              onClick={handleGlobalSubmit}
              className="bg-[var(--primary-color)] text-white py-2 px-4 rounded-md hover:bg-opacity-90"
            >
              Submit Survey
            </button>
            <button
              onClick={handleRestart}
              className="bg-gray-500 text-white py-2 px-4 rounded-md hover:bg-opacity-90"
            >
              Restart Survey
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

SurveyRenderer.displayName = "SurveyRenderer";
export default SurveyRenderer;