
"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import SurveyRenderer from "../SurveyRenderer/SurveyRenderer";
import { Survey, Question } from "../logicUtils";

interface SurveyCreatorProps {
  surveyId?: string;
}

export default function SurveyCreator({ surveyId: propSurveyId }: SurveyCreatorProps) {
  const searchParams = useSearchParams();
  const initialSurveyId = propSurveyId || searchParams.get("surveyId") || uuidv4();
  const initialTitle = searchParams.get("title") || "Untitled Survey";
  const initialDescription = searchParams.get("description") || "No description provided";

  const [survey, setSurvey] = useState<Survey>({
    surveyId: initialSurveyId,
    title: decodeURIComponent(initialTitle),
    description: decodeURIComponent(initialDescription),
    questions: [],
  });
  const [showPreview, setShowPreview] = useState(false);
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
    choicesPerCell: [],
    rankingOptions: [],
    constantSumItems: [],
    constantSumTotal: 100,
    draggableItems: [],
    dropTargets: [],
  });
  const [choiceInput, setChoiceInput] = useState("");
  const [goToInput, setGoToInput] = useState({ choice: "", target: "" });
  const [visibleIfInput, setVisibleIfInput] = useState({ question: "", value: "" });
  const [rowInput, setRowInput] = useState("");
  const [columnInput, setColumnInput] = useState("");
  const [choicesPerCellInput, setChoicesPerCellInput] = useState("");
  const [rankingOptionInput, setRankingOptionInput] = useState("");
  const [constantSumItemInput, setConstantSumItemInput] = useState("");
  const [draggableItemInput, setDraggableItemInput] = useState("");
  const [dropTargetInput, setDropTargetInput] = useState("");
  const [variableDropdown, setVariableDropdown] = useState<string>("");

  const addChoice = () => {
    if (choiceInput.trim()) {
      setQuestion((prev) => ({
        ...prev,
        choices: prev.choices ? [...prev.choices, choiceInput.trim()] : [choiceInput.trim()],
      }));
      setChoiceInput("");
    }
  };

  const addGoTo = () => {
    if (goToInput.choice && goToInput.target) {
      setQuestion((prev) => ({
        ...prev,
        goTo: { ...prev.goTo, [goToInput.choice]: goToInput.target },
      }));
      setGoToInput({ choice: "", target: "" });
    }
  };

  const addRow = () => {
    if (rowInput.trim()) {
      setQuestion((prev) => ({ ...prev, rows: prev.rows ? [...prev.rows, rowInput.trim()] : [rowInput.trim()] }));
      setRowInput("");
    }
  };

  const addColumn = () => {
    if (columnInput.trim()) {
      setQuestion((prev) => ({
        ...prev,
        columns: prev.columns ? [...prev.columns, columnInput.trim()] : [columnInput.trim()],
      }));
      setColumnInput("");
    }
  };

  const addChoicesPerCell = () => {
    if (choicesPerCellInput.trim()) {
      setQuestion((prev) => ({
        ...prev,
        choicesPerCell: prev.choicesPerCell ? [...prev.choicesPerCell, choicesPerCellInput.trim()] : [choicesPerCellInput.trim()],
      }));
      setChoicesPerCellInput("");
    }
  };

  const addRankingOption = () => {
    if (rankingOptionInput.trim()) {
      setQuestion((prev) => ({
        ...prev,
        rankingOptions: prev.rankingOptions ? [...prev.rankingOptions, rankingOptionInput.trim()] : [rankingOptionInput.trim()],
      }));
      setRankingOptionInput("");
    }
  };

  const addConstantSumItem = () => {
    if (constantSumItemInput.trim()) {
      setQuestion((prev) => ({
        ...prev,
        constantSumItems: prev.constantSumItems ? [...prev.constantSumItems, constantSumItemInput.trim()] : [constantSumItemInput.trim()],
      }));
      setConstantSumItemInput("");
    }
  };

  const addDraggableItem = () => {
    if (draggableItemInput.trim()) {
      setQuestion((prev) => ({
        ...prev,
        draggableItems: prev.draggableItems ? [...prev.draggableItems, draggableItemInput.trim()] : [draggableItemInput.trim()],
      }));
      setDraggableItemInput("");
    }
  };

  const addDropTarget = () => {
    if (dropTargetInput.trim()) {
      setQuestion((prev) => ({
        ...prev,
        dropTargets: prev.dropTargets ? [...prev.dropTargets, dropTargetInput.trim()] : [dropTargetInput.trim()],
      }));
      setDropTargetInput("");
    }
  };

  const getVariableOptions = () => {
    const options: string[] = [];
    survey.questions.forEach((q) => {
      options.push(q.name);
      if (q.choices) {
        q.choices.forEach((choice) => options.push(`${q.name}:${choice}`));
      }
    });
    return options;
  };

  const insertVariable = () => {
    if (variableDropdown) {
      setQuestion((prev) => ({
        ...prev,
        title: prev.title + `{{${variableDropdown}}}`,
      }));
      setVariableDropdown("");
    }
  };

  const addQuestion = () => {
    if (!question.name.trim() || !question.title.trim()) {
      alert("Question name and title are required!");
      return;
    }

    const newQuestion: Question = {
      type: question.type,
      name: question.name.trim(),
      title: question.title.trim(),
      required: question.required,
      ...(question.choices?.length && { choices: question.choices }),
      ...(Object.keys(question.goTo).length && { goTo: question.goTo }),
      ...(question.visibleIf?.question && question.visibleIf?.value && {
        visibleIf: { ...question.visibleIf, value: question.visibleIf.value },
      }),
      ...(question.rows?.length && { rows: question.rows }),
      ...(question.columns?.length && { columns: question.columns }),
      ...(question.columnsFrom && { columnsFrom: question.columnsFrom }),
      ...(question.choicesPerCell?.length && { choicesPerCell: question.choicesPerCell }),
      ...(question.rankingOptions?.length && { rankingOptions: question.rankingOptions }),
      ...(question.constantSumItems?.length && { constantSumItems: question.constantSumItems }),
      ...(question.constantSumTotal && { constantSumTotal: question.constantSumTotal }),
      ...(question.draggableItems?.length && { draggableItems: question.draggableItems }),
      ...(question.dropTargets?.length && { dropTargets: question.dropTargets }),
    };

    setSurvey((prev) => ({ ...prev, questions: [...prev.questions, newQuestion] }));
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
      choicesPerCell: [],
      rankingOptions: [],
      constantSumItems: [],
      constantSumTotal: 100,
      draggableItems: [],
      dropTargets: [],
    });
    setVisibleIfInput({ question: "", value: "" });
  };

  const saveSurvey = async () => {
    if (!survey.surveyId.trim()) {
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
    for (const q of survey.questions) {
      if (!q.name.trim() || !q.title.trim() || !q.type) {
        alert(`Invalid question: ${q.name || "unnamed"} - name, title, and type are required`);
        return;
      }
    }

    try {
      const payload = { ...survey, surveyId: survey.surveyId };
      console.log("Sending POST to http://localhost:5000/api/surveys", JSON.stringify(payload, null, 2));
      const response = await fetch("http://localhost:5000/api/surveys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", JSON.stringify(data, null, 2));
      if (response.ok) {
        alert("Survey saved to database!");
      } else {
        alert(
          `Failed to save survey: ${data.error || response.statusText} (Status: ${
            response.status
          }, Details: ${data.details || "No details"})`
        );
      }
    } catch (error: any) {
      console.error("Fetch error:", error);
      alert(`Error saving survey: ${error.message}`);
    }
  };

  const updateSurvey = async () => {
    if (!survey.surveyId.trim()) {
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
      console.log("Sending PUT to http://localhost:5000/api/surveys/", survey.surveyId, JSON.stringify(survey, null, 2));
      const response = await fetch(`http://localhost:5000/api/surveys/${survey.surveyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(survey),
      });
      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", data);
      if (response.ok) {
        alert("Survey updated in database!");
      } else {
        alert(`Failed to update survey: ${data.error || response.statusText} (Status: ${response.status})`);
      }
    } catch (error: any) {
      console.error("Fetch error:", error);
      alert(`Error updating survey: ${error.message}`);
    }
  };

  return (
    <>
    
    <div className="flex flex-row min-h-screen p-4 bg-gray-100 gap-6 mt-20 max-w-screen-2xl ">
      {/* Left: Survey Creator Form */}
      <div className="p-6 bg-white shadow-lg rounded-lg  overflow-y-auto">
        <h1 className="text-2xl font-bold text-[var(--primary-color)] mb-6">Create Survey</h1>
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium">Survey Title</label>
            <input
              type="text"
              value={survey.title}
              onChange={(e) => setSurvey({ ...survey, title: e.target.value })}
              className="w-full p-3 border rounded-lg"
              placeholder="Enter survey title"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Survey Description</label>
            <textarea
              value={survey.description}
              onChange={(e) => setSurvey({ ...survey, description: e.target.value })}
              className="w-full p-3 border rounded-lg"
              placeholder="Enter survey description"
            />
          </div>
          <div className="border-t pt-6">
            <h2 className="text-xl font-semibold mb-4">Add Question</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium">Question Type</label>
                <select
                  value={question.type}
                  onChange={(e) => setQuestion({ ...question, type: e.target.value })}
                  className="w-full p-3 border rounded-lg"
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
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium">Question Name</label>
                <input
                  type="text"
                  value={question.name}
                  onChange={(e) => setQuestion({ ...question, name: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  placeholder="e.g., q1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Question Title</label>
                <div className="flex space-x-4">
                  <input
                    type="text"
                    value={question.title}
                    onChange={(e) => setQuestion({ ...question, title: e.target.value })}
                    className="w-full p-3 border rounded-lg"
                    placeholder="Enter question title"
                  />
                  <select
                    value={variableDropdown}
                    onChange={(e) => setVariableDropdown(e.target.value)}
                    className="p-3 border rounded-lg"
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
                    className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                  >
                    Insert Variable
                  </button>
                </div>
              </div>
              <div>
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
              {(question.type === "radiogroup" || question.type === "checkbox" || question.type === "matrix") && (
                <div>
                  <label className="block text-sm font-medium">Choices</label>
                  <div className="flex space-x-4">
                    <input
                      type="text"
                      value={choiceInput}
                      onChange={(e) => setChoiceInput(e.target.value)}
                      className="w-full p-3 border rounded-lg"
                      placeholder="Enter choice"
                    />
                    <button
                      onClick={addChoice}
                      className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                    >
                      Add Choice
                    </button>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {question.choices?.map((choice, index) => (
                      <li key={index}>{choice}</li>
                    ))}
                  </ul>
                </div>
              )}
              {question.type === "radiogroup" && (
                <div>
                  <label className="block text-sm font-medium">Go To Logic</label>
                  <div className="flex space-x-4">
                    <input
                      type="text"
                      value={goToInput.choice}
                      onChange={(e) => setGoToInput({ ...goToInput, choice: e.target.value })}
                      className="w-1/2 p-3 border rounded-lg"
                      placeholder="Choice (e.g., Yes)"
                    />
                    <input
                      type="text"
                      value={goToInput.target}
                      onChange={(e) => setGoToInput({ ...goToInput, target: e.target.value })}
                      className="w-1/2 p-3 border rounded-lg"
                      placeholder="Target Question (e.g., q2)"
                    />
                    <button
                      onClick={addGoTo}
                      className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                    >
                      Add Go To
                    </button>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {Object.entries(question.goTo).map(([choice, target], index) => (
                      <li key={index}>
                        {choice} → {target}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(question.type === "radiogroup" ||
                question.type === "checkbox" ||
                question.type === "text" ||
                question.type === "textarea") && (
                <div>
                  <label className="block text-sm font-medium">Visible If</label>
                  <div className="flex space-x-4">
                    <input
                      type="text"
                      value={visibleIfInput.question}
                      onChange={(e) => setVisibleIfInput({ ...visibleIfInput, question: e.target.value })}
                      className="w-1/3 p-3 border rounded-lg"
                      placeholder="Reference Question (e.g., q1)"
                    />
                    <input
                      type="text"
                      value={visibleIfInput.value}
                      onChange={(e) => setVisibleIfInput({ ...visibleIfInput, value: e.target.value })}
                      className="w-1/3 p-3 border rounded-lg"
                      placeholder="Value (e.g., Yes)"
                    />
                    <select
                      value={question.visibleIf.operator}
                      onChange={(e) =>
                        setQuestion({ ...question, visibleIf: { ...question.visibleIf, operator: e.target.value } })
                      }
                      className="w-1/3 p-3 border rounded-lg"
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
                    <label className="block text-sm font-medium">Rows</label>
                    <div className="flex space-x-4">
                      <input
                        type="text"
                        value={rowInput}
                        onChange={(e) => setRowInput(e.target.value)}
                        className="w-full p-3 border rounded-lg"
                        placeholder="Enter row"
                      />
                      <button
                        onClick={addRow}
                        className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                      >
                        Add Row
                      </button>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {question.rows?.map((row, index) => (
                        <li key={index}>{row}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Columns</label>
                    <div className="flex space-x-4">
                      <input
                        type="text"
                        value={columnInput}
                        onChange={(e) => setColumnInput(e.target.value)}
                        className="w-full p-3 border rounded-lg"
                        placeholder="Enter column"
                      />
                      <button
                        onClick={addColumn}
                        className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                      >
                        Add Column
                      </button>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {question.columns?.map((column, index) => (
                        <li key={index}>{column}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Columns From (Question Name)</label>
                    <input
                      type="text"
                      value={question.columnsFrom}
                      onChange={(e) => setQuestion({ ...question, columnsFrom: e.target.value })}
                      className="w-full p-3 border rounded-lg"
                      placeholder="e.g., q2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Choices Per Cell</label>
                    <div className="flex space-x-4">
                      <input
                        type="text"
                        value={choicesPerCellInput}
                        onChange={(e) => setChoicesPerCellInput(e.target.value)}
                        className="w-full p-3 border rounded-lg"
                        placeholder="Enter choice per cell"
                      />
                      <button
                        onClick={addChoicesPerCell}
                        className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                      >
                        Add Choice
                      </button>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {question.choicesPerCell?.map((choice, index) => (
                        <li key={index}>{choice}</li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
              {question.type === "ranking" && (
                <div>
                  <label className="block text-sm font-medium">Ranking Options</label>
                  <div className="flex space-x-4">
                    <input
                      type="text"
                      value={rankingOptionInput}
                      onChange={(e) => setRankingOptionInput(e.target.value)}
                      className="w-full p-3 border rounded-lg"
                      placeholder="Enter ranking option"
                    />
                    <button
                      onClick={addRankingOption}
                      className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                    >
                      Add Option
                    </button>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {question.rankingOptions?.map((option, index) => (
                      <li key={index}>{option}</li>
                    ))}
                  </ul>
                </div>
              )}
              {question.type === "constantSum" && (
                <>
                  <div>
                    <label className="block text-sm font-medium">Constant Sum Items</label>
                    <div className="flex space-x-4">
                      <input
                        type="text"
                        value={constantSumItemInput}
                        onChange={(e) => setConstantSumItemInput(e.target.value)}
                        className="w-full p-3 border rounded-lg"
                        placeholder="Enter item"
                      />
                      <button
                        onClick={addConstantSumItem}
                        className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                      >
                        Add Item
                      </button>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {question.constantSumItems?.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Constant Sum Total</label>
                    <input
                      type="number"
                      value={question.constantSumTotal}
                      onChange={(e) => setQuestion({ ...question, constantSumTotal: Number(e.target.value) })}
                      className="w-full p-3 border rounded-lg"
                      placeholder="e.g., 100"
                    />
                  </div>
                </>
              )}
              {question.type === "dragDrop" && (
                <>
                  <div>
                    <label className="block text-sm font-medium">Draggable Items</label>
                    <div className="flex space-x-4">
                      <input
                        type="text"
                        value={draggableItemInput}
                        onChange={(e) => setDraggableItemInput(e.target.value)}
                        className="w-full p-3 border rounded-lg"
                        placeholder="Enter draggable item"
                      />
                      <button
                        onClick={addDraggableItem}
                        className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                      >
                        Add Item
                      </button>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {question.draggableItems?.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Drop Targets</label>
                    <div className="flex space-x-4">
                      <input
                        type="text"
                        value={dropTargetInput}
                        onChange={(e) => setDropTargetInput(e.target.value)}
                        className="w-full p-3 border rounded-lg"
                        placeholder="Enter drop target"
                      />
                      <button
                        onClick={addDropTarget}
                        className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
                      >
                        Add Target
                      </button>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {question.dropTargets?.map((target, index) => (
                        <li key={index}>{target}</li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
              <button
                onClick={addQuestion}
                className="bg-[var(--primary-color)] text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
              >
                Add Question to Survey
              </button>
            </div>
          </div>
          <div className="flex space-x-6 mt-6">
            <button
              onClick={saveSurvey}
              className="bg-green-500 text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
            >
              Save Survey
            </button>
            <button
              onClick={updateSurvey}
              className="bg-blue-500 text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
            >
              Update Survey
            </button>
            <button
              onClick={() => setShowPreview(true)}
              className="bg-purple-500 text-white py-2 px-6 rounded-lg hover:bg-opacity-90"
            >
              Preview Survey
            </button>
          </div>
        </div>
      </div>

      {/* Right: Survey Preview (only when questions exist) */}
    </div>
    <div className="max-w-[350vh] p-4 mt-20">

      {showPreview && survey.questions.length > 0 && (
        <div className="p-6 bg-white shadow-lg rounded-lg overflow-y-auto">
          <SurveyRenderer surveyId={survey.surveyId} previewSurvey={survey} />
        </div>
      )}
      </div>
      </>
  );
}