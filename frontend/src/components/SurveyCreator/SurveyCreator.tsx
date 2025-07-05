"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import SurveyRenderer from "../SurveyRenderer/SurveyRenderer";
import { Survey, Question } from "../logicUtils";

interface SurveyCreatorProps {
  surveyId: string;
}

const SurveyCreator: React.FC<SurveyCreatorProps> = ({ surveyId }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rendererRef = useRef<{ reset: () => void }>(null);
  const [survey, setSurvey] = useState<Survey>({
    surveyId: surveyId || uuidv4(),
    title: searchParams.get("title") || "Untitled Survey",
    description: searchParams.get("description") || "No description provided",
    questions: [],
  });
  const [question, setQuestion] = useState<Question>({
    type: "radiogroup",
    name: "",
    title: "",
    required: false,
    choices: [],
    goTo: {},
    visibleIf: { question: "", value: "", operator: "equals" },
    rows: [],
    columns: [],
    columnsFrom: "",
    rowsFrom: "",
    cellType: "radio",
    carryForwardChoicesFrom: "",
    rankingOptions: [],
    constantSumItems: [],
    constantSumTotal: 100,
    draggableItems: [],
    dropTargets: [],
    hasNone: false,
    hasOther: false,
    accept: "image/jpeg,image/png,video/mp4",
    maxSize: 20 * 1024 * 1024,
  });
  const [choiceInput, setChoiceInput] = useState("");
  const [goToInput, setGoToInput] = useState({ choice: "", target: "" });
  const [visibleIfInput, setVisibleIfInput] = useState({ question: "", value: "", operator: "equals" });
  const [rowInput, setRowInput] = useState("");
  const [columnInput, setColumnInput] = useState("");
  const [rankingOptionInput, setRankingOptionInput] = useState("");
  const [constantSumItemInput, setConstantSumItemInput] = useState("");
  const [draggableItemInput, setDraggableItemInput] = useState("");
  const [dropTargetInput, setDropTargetInput] = useState("");
  const [variableDropdown, setVariableDropdown] = useState<string>("");

  useEffect(() => {
    setSurvey((prev) => ({
      ...prev,
      title: searchParams.get("title") || prev.title,
      description: searchParams.get("description") || prev.description,
    }));
  }, [searchParams]);

  const addChoice = () => {
    if (!choiceInput.trim()) return;
    setQuestion((prev) => ({
      ...prev,
      choices: prev.choices ? [...prev.choices, choiceInput.trim()] : [choiceInput.trim()],
    }));
    setChoiceInput("");
  };

  const addGoTo = () => {
    if (!goToInput.choice.trim() || !goToInput.target.trim()) {
      alert("Both choice and target question name are required!");
      return;
    }
    if (
      question.type !== "radiogroup" &&
      question.type !== "checkbox" &&
      question.type !== "dropdown" &&
      question.type !== "text" &&
      question.type !== "file"
    ) {
      alert("Go To logic is only supported for radiogroup, checkbox, dropdown, text, or file questions!");
      return;
    }
    if (
      (question.type === "radiogroup" || question.type === "checkbox" || question.type === "dropdown") &&
      !question.choices?.includes(goToInput.choice) &&
      goToInput.choice !== "None of the Above" &&
      goToInput.choice !== "Other"
    ) {
      alert(`Choice "${goToInput.choice}" must be a valid choice, "None of the Above", or "Other"!`);
      return;
    }
    setQuestion((prev) => ({
      ...prev,
      goTo: { ...prev.goTo, [goToInput.choice]: goToInput.target },
    }));
    setGoToInput({ choice: "", target: "" });
  };

  const addRow = () => {
    if (!rowInput.trim()) return;
    setQuestion((prev) => ({ ...prev, rows: prev.rows ? [...prev.rows, rowInput.trim()] : [rowInput.trim()] }));
    setRowInput("");
  };

  const addColumn = () => {
    if (!columnInput.trim()) return;
    setQuestion((prev) => ({
      ...prev,
      columns: prev.columns ? [...prev.columns, columnInput.trim()] : [columnInput.trim()],
    }));
    setColumnInput("");
  };

  const addRankingOption = () => {
    if (!rankingOptionInput.trim()) return;
    setQuestion((prev) => ({
      ...prev,
      rankingOptions: prev.rankingOptions ? [...prev.rankingOptions, rankingOptionInput.trim()] : [rankingOptionInput.trim()],
    }));
    setRankingOptionInput("");
  };

  const addConstantSumItem = () => {
    if (!constantSumItemInput.trim()) return;
    setQuestion((prev) => ({
      ...prev,
      constantSumItems: prev.constantSumItems ? [...prev.constantSumItems, constantSumItemInput.trim()] : [constantSumItemInput.trim()],
    }));
    setConstantSumItemInput("");
  };

  const addDraggableItem = () => {
    if (!draggableItemInput.trim()) return;
    setQuestion((prev) => ({
      ...prev,
      draggableItems: prev.draggableItems ? [...prev.draggableItems, draggableItemInput.trim()] : [draggableItemInput.trim()],
    }));
    setDraggableItemInput("");
  };

  const addDropTarget = () => {
    if (!dropTargetInput.trim()) return;
    setQuestion((prev) => ({
      ...prev,
      dropTargets: prev.dropTargets ? [...prev.dropTargets, dropTargetInput.trim()] : [dropTargetInput.trim()],
    }));
    setDropTargetInput("");
  };

  const getVariableOptions = () => {
    const options: string[] = [];
    survey.questions.forEach((q) => {
      if (q.name && q.type !== "html") {
        options.push(q.name);
        if (q.choices && ["radiogroup", "checkbox", "dropdown"].includes(q.type)) {
          q.choices.forEach((choice) => options.push(`${q.name}:${choice}`));
          if (q.hasOther) options.push(`${q.name}:Other`);
        }
      }
    });
    return [...new Set(options)].sort();
  };

  const insertVariable = () => {
    if (!variableDropdown) {
      alert("Please select a variable to insert!");
      return;
    }
    const [qName, choice] = variableDropdown.split(":");
    if (!survey.questions.some((q) => q.name === qName)) {
      alert(`Question "${qName}" does not exist!`);
      return;
    }
    const refQuestion = survey.questions.find((q) => q.name === qName);
    if (choice && choice !== "Other" && (!refQuestion?.choices || !refQuestion.choices.includes(choice))) {
      alert(`Choice "${choice}" does not exist for question "${qName}"!`);
      return;
    }
    setQuestion((prev) => ({
      ...prev,
      title: prev.title + ` {${variableDropdown}}`,
    }));
    setVariableDropdown("");
  };

  const addQuestion = () => {
    if (!question.name.trim() || !question.title.trim()) {
      alert("Question name and title are required!");
      return;
    }
    if (survey.questions.some((q) => q.name === question.name)) {
      alert(`Question name "${question.name}" already exists! Please use a unique name.`);
      return;
    }
    if (question.type === "matrix" && (!question.columns?.length && !question.columnsFrom)) {
      alert("At least one column or columnsFrom is required for matrix questions!");
      return;
    }
    if (question.goTo && Object.keys(question.goTo).length > 0) {
      for (const [choice, target] of Object.entries(question.goTo)) {
        if (
          (question.type === "radiogroup" || question.type === "checkbox" || question.type === "dropdown") &&
          !question.choices?.includes(choice) &&
          choice !== "None of the Above" &&
          choice !== "Other"
        ) {
          alert(`Go To choice "${choice}" must be a valid choice, "None of the Above", or "Other"!`);
          return;
        }
      }
    }
    if (visibleIfInput.question && visibleIfInput.value) {
      if (!survey.questions.some((q) => q.name === visibleIfInput.question)) {
        alert(`Visible If reference question "${visibleIfInput.question}" does not exist!`);
        return;
      }
      const refQuestion = survey.questions.find((q) => q.name === visibleIfInput.question);
      if (
        refQuestion?.choices &&
        ["equals", "notEquals", "contains"].includes(visibleIfInput.operator) &&
        !refQuestion.choices.includes(visibleIfInput.value) &&
        visibleIfInput.value !== "Other"
      ) {
        alert(`Visible If value "${visibleIfInput.value}" must be a valid choice for question "${visibleIfInput.question}"!`);
        return;
      }
    }

    let updatedChoices = question.choices ? [...question.choices] : [];
    if (question.hasNone && !updatedChoices.includes("None of the Above")) {
      updatedChoices.push("None of the Above");
    }
    if (question.hasOther && !updatedChoices.includes("Other")) {
      updatedChoices.push("Other");
    }

    const newQuestion: Question = {
      type: question.type,
      name: question.name.trim(),
      title: question.title.trim(),
      required: question.required,
      ...(updatedChoices.length && { choices: updatedChoices }),
      ...(Object.keys(question.goTo).length && { goTo: question.goTo }),
      ...(visibleIfInput.question && visibleIfInput.value && {
        visibleIf: { question: visibleIfInput.question, value: visibleIfInput.value, operator: visibleIfInput.operator },
      }),
      ...(question.rows?.length && !question.rowsFrom && { rows: question.rows }),
      ...(question.columns?.length && !question.columnsFrom && { columns: question.columns }),
      ...(question.columnsFrom &&
        survey.questions.some((q) => q.name === question.columnsFrom) && { columnsFrom: question.columnsFrom }),
      ...(question.rowsFrom &&
        survey.questions.some((q) => q.name === question.rowsFrom) && { rowsFrom: question.rowsFrom }),
      ...(question.cellType && question.type === "matrix" && { cellType: question.cellType }),
      ...(question.carryForwardChoicesFrom &&
        survey.questions.some((q) => q.name === question.carryForwardChoicesFrom) && {
          carryForwardChoicesFrom: question.carryForwardChoicesFrom,
        }),
      ...(question.rankingOptions?.length && { rankingOptions: question.rankingOptions }),
      ...(question.constantSumItems?.length && { constantSumItems: question.constantSumItems }),
      ...(question.constantSumTotal && { constantSumTotal: question.constantSumTotal }),
      ...(question.draggableItems?.length && { draggableItems: question.draggableItems }),
      ...(question.dropTargets?.length && { dropTargets: question.dropTargets }),
      ...(question.type === "file" && { accept: question.accept, maxSize: question.maxSize }),
      hasNone: question.hasNone,
      hasOther: question.hasOther,
    };

    setSurvey((prev) => {
      const updatedSurvey = { ...prev, questions: [...prev.questions, newQuestion] };
      setQuestion({
        type: "radiogroup",
        name: "",
        title: "",
        required: false,
        choices: [],
        goTo: {},
        visibleIf: { question: "", value: "", operator: "equals" },
        rows: [],
        columns: [],
        columnsFrom: "",
        rowsFrom: "",
        cellType: "radio",
        carryForwardChoicesFrom: "",
        rankingOptions: [],
        constantSumItems: [],
        constantSumTotal: 100,
        draggableItems: [],
        dropTargets: [],
        hasNone: false,
        hasOther: false,
        accept: "image/jpeg,image/png,video/mp4",
        maxSize: 20 * 1024 * 1024,
      });
      setChoiceInput("");
      setGoToInput({ choice: "", target: "" });
      setVisibleIfInput({ question: "", value: "", operator: "equals" });
      setRowInput("");
      setColumnInput("");
      setRankingOptionInput("");
      setConstantSumItemInput("");
      setDraggableItemInput("");
      setDropTargetInput("");
      setVariableDropdown("");
      rendererRef.current?.reset();
      return updatedSurvey;
    });
  };

  const updateSurvey = async () => {
    if (!surveyId.trim()) {
      alert("Survey ID is required!");
      return;
    }
    if (!survey.title.trim() || !survey.description.trim()) {
      alert("Survey title and description are required!");
      return;
    }
    if (!survey.questions.length) {
      alert("At least one question is required!");
      return;
    }
    try {
      const response = await fetch(`http://localhost:5000/api/surveys/${surveyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(survey),
      });
      if (response.ok) {
        alert("Survey updated in database!");
      } else {
        const data = await response.json();
        alert(`Failed to update survey: ${data.error || response.statusText}`);
      }
    } catch (error: any) {
      alert(`Error updating survey: ${error.message}`);
    }
  };

  const resetPreview = () => {
    if (!survey.questions.length) {
      alert("At least one question is required to preview!");
      return;
    }
    rendererRef.current?.reset();
  };

  const viewRespondentPreview = () => {
    if (!survey.questions.length) {
      alert("At least one question is required to preview!");
      return;
    }
    sessionStorage.setItem(`survey_${surveyId}`, JSON.stringify(survey));
    window.open(`/respondent-preview/${surveyId}`, "_blank");
  };

  return (
    <div className="flex min-h-screen bg-gray-100 p-4 mt-20 w-[190vh]">
      <div className="p-4 bg-white shadow-lg rounded-lg mr-4 overflow-y-auto">
        <h1 className="text-xl font-bold text-[var(--primary-color)] mb-4">Survey Builder</h1>
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Survey Details</h2>
            <div>
              <label className="block text-sm font-medium">Survey Title</label>
              <input
                type="text"
                value={survey.title}
                onChange={(e) => setSurvey({ ...survey, title: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Enter survey title"
              />
            </div>
            <div className="mt-2">
              <label className="block text-sm font-medium">Survey Description</label>
              <textarea
                value={survey.description}
                onChange={(e) => setSurvey({ ...survey, description: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Enter survey description"
              />
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Question Types</h2>
            <select
              value={question.type}
              onChange={(e) => setQuestion({ ...question, type: e.target.value, cellType: e.target.value === "matrix" ? "radio" : undefined })}
              className="w-full p-2 border rounded"
            >
              <option value="radiogroup">Radio Group</option>
              <option value="checkbox">Checkbox</option>
              <option value="text">Text</option>
              <option value="textarea">Textarea</option>
              <option value="matrix">Matrix</option>
              <option value="ranking">Ranking</option>
              <option value="constantSum">Constant Sum</option>
              <option value="dragDrop">Drag and Drop</option>
              <option value="html">HTML</option>
              <option value="file">File Upload</option>
            </select>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Question Details</h2>
            <div>
              <label className="block text-sm font-medium">Question Name</label>
              <input
                type="text"
                value={question.name}
                onChange={(e) => setQuestion({ ...question, name: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="e.g., q1"
              />
            </div>
            <div className="mt-2">
              <label className="block text-sm font-medium">Question Title</label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={question.title}
                  onChange={(e) => setQuestion({ ...question, title: e.target.value })}
                  className="w-full p-2 border rounded"
                  placeholder="Enter question title"
                />
                <select
                  value={variableDropdown}
                  onChange={(e) => setVariableDropdown(e.target.value)}
                  className="p-2 border rounded w-1/3"
                >
                  <option value="">Select variable</option>
                  {getVariableOptions().map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <button
                  onClick={insertVariable}
                  className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                >
                  Insert
                </button>
              </div>
            </div>
            <div className="mt-2">
              <label className="block text-sm font-medium">
                <input
                  type="checkbox"
                  checked={question.required}
                  onChange={(e) => setQuestion({ ...question, required: e.target.checked })}
                  className="mr-2"
                />
                Required
              </label>
            </div>
          </div>
          {(question.type === "radiogroup" || question.type === "checkbox") && (
            <div>
              <h2 className="text-lg font-semibold">Choices</h2>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={choiceInput}
                  onChange={(e) => setChoiceInput(e.target.value)}
                  className="w-full p-2 border rounded"
                  placeholder="Enter choice"
                />
                <button
                  onClick={addChoice}
                  className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                >
                  Add
                </button>
              </div>
              <ul className="mt-2 space-y-1">
                {question.choices?.map((choice, index) => (
                  <li key={index}>{choice}</li>
                ))}
                {question.hasNone && <li>None of the Above</li>}
                {question.hasOther && <li>Other</li>}
              </ul>
              <div className="mt-2">
                <h2 className="text-lg font-semibold">Carryforward Choices From</h2>
                <select
                  value={question.carryForwardChoicesFrom}
                  onChange={(e) => setQuestion({ ...question, carryForwardChoicesFrom: e.target.value })}
                  className="w-full p-2 border rounded"
                >
                  <option value="">None</option>
                  {survey.questions
                    .filter((q) => q.name !== question.name && (q.type === "radiogroup" || q.type === "checkbox"))
                    .map((q) => (
                      <option key={q.name} value={q.name}>
                        {q.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          )}
          {(question.type === "radiogroup" || question.type === "checkbox") && (
            <div>
              <h2 className="text-lg font-semibold">Functionalities</h2>
              <div className="space-y-2">
                <label className="block text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={question.hasNone}
                    onChange={(e) => setQuestion({ ...question, hasNone: e.target.checked })}
                    className="mr-2"
                  />
                  Add "None of the Above"
                </label>
                <label className="block text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={question.hasOther}
                    onChange={(e) => setQuestion({ ...question, hasOther: e.target.checked })}
                    className="mr-2"
                  />
                  Add "Other"
                </label>
              </div>
            </div>
          )}
          {(question.type === "radiogroup" || question.type === "checkbox" || question.type === "text" || question.type === "file") && (
            <div>
              <h2 className="text-lg font-semibold">Go To Logic</h2>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={goToInput.choice}
                  onChange={(e) => setGoToInput({ ...goToInput, choice: e.target.value })}
                  className="w-1/2 p-2 border rounded"
                  placeholder="Enter choice (e.g., Option A, Other)"
                />
                <input
                  type="text"
                  value={goToInput.target}
                  onChange={(e) => setGoToInput({ ...goToInput, target: e.target.value })}
                  className="w-1/2 p-2 border rounded"
                  placeholder="Enter target question (e.g., q5, last)"
                />
                <button
                  onClick={addGoTo}
                  className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                >
                  Add
                </button>
              </div>
              <ul className="mt-2 space-y-1">
                {Object.entries(question.goTo).map(([choice, target], index) => (
                  <li key={index}>
                    {choice} → {target}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(question.type === "radiogroup" || question.type === "checkbox" || question.type === "text" || question.type === "textarea" || question.type === "file") && (
            <div>
              <h2 className="text-lg font-semibold">Visible If</h2>
              <div className="flex space-x-2">
                <select
                  value={visibleIfInput.question}
                  onChange={(e) => setVisibleIfInput({ ...visibleIfInput, question: e.target.value })}
                  className="w-1/3 p-2 border rounded"
                >
                  <option value="">Select Question</option>
                  {survey.questions
                    .filter((q) => q.name !== question.name)
                    .map((q) => (
                      <option key={q.name} value={q.name}>
                        {q.name}
                      </option>
                    ))}
                </select>
                <select
                  value={visibleIfInput.value}
                  onChange={(e) => setVisibleIfInput({ ...visibleIfInput, value: e.target.value })}
                  className="w-1/3 p-2 border rounded"
                >
                  <option value="">Select Value</option>
                  {survey.questions
                    .find((q) => q.name === visibleIfInput.question)
                    ?.choices?.map((choice) => (
                      <option key={choice} value={choice}>
                        {choice}
                      </option>
                    ))}
                  {survey.questions.find((q) => q.name === visibleIfInput.question)?.hasOther && (
                    <option value="Other">Other</option>
                  )}
                </select>
                <select
                  value={visibleIfInput.operator}
                  onChange={(e) => setVisibleIfInput({ ...visibleIfInput, operator: e.target.value })}
                  className="w-1/3 p-2 border rounded"
                >
                  <option value="equals">Equals</option>
                  <option value="notEquals">Not Equals</option>
                  <option value="contains">Contains</option>
                  <option value="valueExists">Value Exists</option>
                </select>
              </div>
            </div>
          )}
          {question.type === "matrix" && (
            <>
              <div>
                <h2 className="text-lg font-semibold">Rows</h2>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={rowInput}
                    onChange={(e) => setRowInput(e.target.value)}
                    className="w-full p-2 border rounded"
                    placeholder="Enter row"
                    disabled={!!question.rowsFrom}
                  />
                  <button
                    onClick={addRow}
                    className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                    disabled={!!question.rowsFrom}
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.rows?.map((row, index) => (
                    <li key={index}>{row}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-lg font-semibold">Rows From (Carry Forward)</h2>
                <select
                  value={question.rowsFrom}
                  onChange={(e) => setQuestion({ ...question, rowsFrom: e.target.value, rows: e.target.value ? [] : question.rows })}
                  className="w-full p-2 border rounded"
                >
                  <option value="">None</option>
                  {survey.questions
                    .filter((q) => q.choices && q.name !== question.name)
                    .map((q) => (
                      <option key={q.name} value={q.name}>
                        {q.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <h2 className="text-lg font-semibold">Columns</h2>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={columnInput}
                    onChange={(e) => setColumnInput(e.target.value)}
                    className="w-full p-2 border rounded"
                    placeholder="Enter column"
                    disabled={!!question.columnsFrom}
                  />
                  <button
                    onClick={addColumn}
                    className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                    disabled={!!question.columnsFrom}
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.columns?.map((column, index) => (
                    <li key={index}>{column}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-lg font-semibold">Columns From (Carry Forward)</h2>
                <select
                  value={question.columnsFrom}
                  onChange={(e) => setQuestion({ ...question, columnsFrom: e.target.value, columns: e.target.value ? [] : question.columns })}
                  className="w-full p-2 border rounded"
                >
                  <option value="">None</option>
                  {survey.questions
                    .filter((q) => q.choices && q.name !== question.name)
                    .map((q) => (
                      <option key={q.name} value={q.name}>
                        {q.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <h2 className="text-lg font-semibold">Cell Input Type</h2>
                <select
                  value={question.cellType}
                  onChange={(e) => setQuestion({ ...question, cellType: e.target.value as "radio" | "checkbox" })}
                  className="w-full p-2 border rounded"
                >
                  <option value="radio">Radio Buttons</option>
                  <option value="checkbox">Checkboxes</option>
                </select>
              </div>
            </>
          )}
          {question.type === "ranking" && (
            <div>
              <h2 className="text-lg font-semibold">Ranking Options</h2>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={rankingOptionInput}
                  onChange={(e) => setRankingOptionInput(e.target.value)}
                  className="w-full p-2 border rounded"
                  placeholder="Enter ranking option"
                />
                <button
                  onClick={addRankingOption}
                  className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                >
                  Add
                </button>
              </div>
              <ul className="mt-2 space-y-1">
                {question.rankingOptions?.map((option, index) => (
                  <li key={index}>{option}</li>
                ))}
              </ul>
            </div>
          )}
          {question.type === "constantSum" && (
            <>
              <div>
                <h2 className="text-lg font-semibold">Constant Sum Items</h2>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={constantSumItemInput}
                    onChange={(e) => setConstantSumItemInput(e.target.value)}
                    className="w-full p-2 border rounded"
                    placeholder="Enter item"
                  />
                  <button
                    onClick={addConstantSumItem}
                    className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.constantSumItems?.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-lg font-semibold">Constant Sum Total</h2>
                <input
                  type="number"
                  value={question.constantSumTotal}
                  onChange={(e) => setQuestion({ ...question, constantSumTotal: Number(e.target.value) })}
                  className="w-full p-2 border rounded"
                  placeholder="e.g., 100"
                />
              </div>
            </>
          )}
          {question.type === "dragDrop" && (
            <>
              <div>
                <h2 className="text-lg font-semibold">Draggable Items</h2>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={draggableItemInput}
                    onChange={(e) => setDraggableItemInput(e.target.value)}
                    className="w-full p-2 border rounded"
                    placeholder="Enter draggable item"
                  />
                  <button
                    onClick={addDraggableItem}
                    className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.draggableItems?.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-lg font-semibold">Drop Targets</h2>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={dropTargetInput}
                    onChange={(e) => setDropTargetInput(e.target.value)}
                    className="w-full p-2 border rounded"
                    placeholder="Enter drop target"
                  />
                  <button
                    onClick={addDropTarget}
                    className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.dropTargets?.map((target, index) => (
                    <li key={index}>{target}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
          {question.type === "file" && (
            <div>
              <h2 className="text-lg font-semibold">File Upload Settings</h2>
              <p className="text-sm text-gray-600">
                Supported file types: JPG, PNG, MP4 (max size: 20 MB)
              </p>
            </div>
          )}
          <button
            onClick={addQuestion}
            className="bg-[var(--primary-color)] text-white py-2 px-4 rounded hover:bg-opacity-90"
          >
            Add Question to Survey
          </button>
          <div className="flex space-x-4 mt-4">
            <button
              onClick={updateSurvey}
              className="bg-green-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
            >
              Update Survey
            </button>
            <button
              onClick={resetPreview}
              className="bg-purple-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
            >
              Reset Preview
            </button>
            <button
              onClick={viewRespondentPreview}
              className="bg-blue-500 text-white py-2 px-4 rounded hover:bg-opacity-90"
            >
              View Respondent Preview
            </button>
          </div>
        </div>
      </div>
      <div className="w-[90vh] p-4 bg-gray-50 border-l overflow-y-auto">
        <h2 className="text-xl font-bold text-[var(--primary-color)] mb-4">Survey Preview</h2>
        <SurveyRenderer ref={rendererRef} surveyId={surveyId} previewSurvey={survey} />
      </div>
    </div>
  );
};

export default SurveyCreator;
