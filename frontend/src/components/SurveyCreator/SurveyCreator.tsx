// SurveyCreator.tsx (updated)
'use client';

import React, { useState, useEffect, useRef, ChangeEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import SurveyRenderer from "../SurveyRenderer/SurveyRenderer";
import { Survey, Question } from "../logicUtils";

interface Question {
  type: string;
  name: string;
  title: string;
  required: boolean;
  choices?: Array<{ value: string; imageUrl?: string }>;  // Updated for image support in options
  imageUrl?: string;  // New field for question-level image
  goTo?: Record<string, string>;
  visibleIf?: { question: string; value: string; operator: string };
  rows?: string[];
  columns?: string[];
  columnsFrom?: string;
  rowsFrom?: string;
  cellType?: string;
  carryForwardChoicesFrom?: string;
  carryForwardUnselectedFrom?: string;
  carryForwardSelectedFrom?: string;
  rankingOptions?: string[];
  constantSumItems?: string[];
  constantSumTotal?: number;
  draggableItems?: string[];
  dropTargets?: string[];
  hasNone?: boolean;
  hasOther?: boolean;
  accept?: string;
  maxSize?: number;
  minValue?: number;
  maxValue?: number;
  step?: number;
  minLabel?: string;
  maxLabel?: string;
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
}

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
    status: "active", // Initialize with active status
  });
  const [question, setQuestion] = useState<Question>({
    type: "dropdown",
    name: `q${survey.questions.length + 1}`,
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
    carryForwardUnselectedFrom: "",
    carryForwardSelectedFrom: "",
    rankingOptions: [],
    constantSumItems: [],
    constantSumTotal: 100,
    draggableItems: [],
    dropTargets: [],
    hasNone: false,
    hasOther: false,
    accept: "image/jpeg,image/png,video/mp4",
    maxSize: 20 * 1024 * 1024,
    minValue: 0,
    maxValue: 100,
    step: 1,
    minLabel: "",
    maxLabel: "",
    scaleMin: 1,
    scaleMax: 5,
    scaleMinLabel: "Very Poor",
    scaleMaxLabel: "Excellent",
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
  const [variableError, setVariableError] = useState<string>("");
  const [minValueInput, setMinValueInput] = useState("0");
  const [maxValueInput, setMaxValueInput] = useState("100");
  const [stepInput, setStepInput] = useState("1");
  const [minLabelInput, setMinLabelInput] = useState("");
  const [maxLabelInput, setMaxLabelInput] = useState("");
  const [scaleMinInput, setScaleMinInput] = useState("1");
  const [scaleMaxInput, setScaleMaxInput] = useState("5");
  const [scaleMinLabelInput, setScaleMinLabelInput] = useState("");
  const [scaleMaxLabelInput, setScaleMaxLabelInput] = useState("");
  const [carryForwardMode, setCarryForwardMode] = useState<"all" | "unselected" | "selected">("all");
  // New states for image support
  const [questionImage, setQuestionImage] = useState<File | null>(null);  // For question-level image
  const [choiceImages, setChoiceImages] = useState<{ [key: number]: File | null }>({});  // For choice-level images (keyed by choice index)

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
      choices: prev.choices ? [...prev.choices, { value: choiceInput.trim() }] : [{ value: choiceInput.trim() }],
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
      !question.choices?.some(c => c.value === goToInput.choice) &&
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
    const options: { value: string; label: string }[] = [];
    const seenOptions = new Set<string>();

    survey.questions.forEach((q) => {
      if (q.name && q.type !== "html") {
        console.log(`Processing question for variables: ${q.name} (${q.type})`);

        const answerValue = q.name;
        if (!seenOptions.has(answerValue)) {
          options.push({ value: answerValue, label: `${q.name} (Answer)` });
          seenOptions.add(answerValue);
        }
        if (["radiogroup", "checkbox", "dropdown"].includes(q.type)) {
          let choices = q.choices?.map(c => c.value) || [];
          if (q.carryForwardChoicesFrom) {
            const refQuestion = survey.questions.find((rq) => rq.name === q.carryForwardChoicesFrom);
            if (refQuestion?.choices) {
              choices = refQuestion.choices.map(c => c.value);
              console.log(`Choices for ${q.name} from carryForwardChoicesFrom ${q.carryForwardChoicesFrom}:`, choices);
            } else {
              console.warn(`No choices found for carryForwardChoicesFrom: ${q.carryForwardChoicesFrom}`);
            }
          } else if (q.carryForwardUnselectedFrom) {
            const refQuestion = survey.questions.find((rq) => rq.name === q.carryForwardUnselectedFrom);
            if (refQuestion?.choices) {
              choices = refQuestion.choices.map(c => c.value);
              console.log(`Choices for ${q.name} from carryForwardUnselectedFrom ${q.carryForwardUnselectedFrom}:`, choices);
            } else {
              console.warn(`No choices found for carryForwardUnselectedFrom: ${q.carryForwardUnselectedFrom}`);
            }
          } else if (q.carryForwardSelectedFrom) {
            const refQuestion = survey.questions.find((rq) => rq.name === q.carryForwardSelectedFrom);
            if (refQuestion?.choices) {
              choices = refQuestion.choices.map(c => c.value);
              console.log(`Choices for ${q.name} from carryForwardSelectedFrom ${q.carryForwardSelectedFrom}:`, choices);
            } else {
              console.warn(`No choices found for carryForwardSelectedFrom: ${q.carryForwardSelectedFrom}`);
            }
          } else {
            console.log(`Static choices for ${q.name}:`, choices);
          }

          choices.forEach((choice) => {
            const choiceValue = `${q.name}:${choice}`;
            if (!seenOptions.has(choiceValue) && choice !== "None of the Above" && choice !== "Other") {
              const label = q.carryForwardUnselectedFrom
                ? `${q.name}: ${choice} (Unselected)`
                : `${q.name}: ${choice} (${q.carryForwardSelectedFrom ? "Selected" : "Choice"})`;
              console.log(`Adding choice: ${choiceValue} as ${label}`);
              options.push({ value: choiceValue, label });
              seenOptions.add(choiceValue);
            }
          });

          if (q.hasOther) {
            const otherValue = `${q.name}:Other`;
            if (!seenOptions.has(otherValue)) {
              console.log(`Adding Other for ${q.name}`);
              options.push({ value: otherValue, label: `${q.name}: Other (Selected)` });
              seenOptions.add(otherValue);
            }
          }

          if (q.hasNone) {
            const noneValue = `${q.name}:None of the Above`;
            if (!seenOptions.has(noneValue)) {
              console.log(`Adding None of the Above for ${q.name}`);
              options.push({ value: noneValue, label: `${q.name}: None of the Above (Selected)` });
              seenOptions.add(noneValue);
            }
          }

          if (q.carryForwardChoicesFrom || q.carryForwardUnselectedFrom || q.carryForwardSelectedFrom) {
            const selectedValue = `${q.name}:selected`;
            if (!seenOptions.has(selectedValue)) {
              console.log(`Adding selected option for ${q.name}`);
              options.push({ value: selectedValue, label: `${q.name}: Selected Choices` });
              seenOptions.add(selectedValue);
            }
          }

          if (!q.carryForwardUnselectedFrom) {
            const unselectedValue = `${q.name}:unselected`;
            if (!seenOptions.has(unselectedValue)) {
              console.log(`Adding unselected option for ${q.name}`);
              options.push({ value: unselectedValue, label: `${q.name}: Unselected Choices` });
              seenOptions.add(unselectedValue);
            }
          }
        }
      }
    });

    const sortedOptions = options.sort((a, b) => a.label.localeCompare(b.label));
    console.log("Variable options:", sortedOptions);
    return sortedOptions;
  };

  const insertVariable = () => {
    if (!variableDropdown) {
      setVariableError("Please select a variable to insert!");
      return;
    }
    const [qName, choice] = variableDropdown.split(":");
    if (!survey.questions.some((q) => q.name === qName)) {
      setVariableError(`Question "${qName}" does not exist!`);
      return;
    }
    const refQuestion = survey.questions.find((q) => q.name === qName);
    if (
      choice &&
      choice !== "Other" &&
      choice !== "None of the Above" &&
      choice !== "unselected" &&
      choice !== "selected" &&
      (!refQuestion?.choices || !refQuestion.choices.some(c => c.value === choice))
    ) {
      setVariableError(`Choice "${choice}" does not exist for question "${qName}"!`);
      return;
    }
    if (
      (choice === "unselected" || choice === "selected") &&
      !["radiogroup", "checkbox", "dropdown"].includes(refQuestion?.type || "")
    ) {
      setVariableError(`"${choice}" option is only valid for radiogroup, checkbox, or dropdown questions!`);
      return;
    }
    if (
      choice === "selected" &&
      !refQuestion?.carryForwardChoicesFrom &&
      !refQuestion?.carryForwardUnselectedFrom &&
      !refQuestion?.carryForwardSelectedFrom
    ) {
      setVariableError(
        `"Selected" option is only valid for questions with carryForwardChoicesFrom, carryForwardUnselectedFrom, or carryForwardSelectedFrom!`
      );
      return;
    }
    setQuestion((prev) => ({
      ...prev,
      title: prev.title + ` {${variableDropdown}}`,
    }));
    setVariableDropdown("");
    setVariableError("");
  };

  const addQuestion = () => {
    if (!question.title.trim()) {
      alert("Question title is required!");
      return;
    }
    if (survey.questions.some((q) => q.name === question.name)) {
      alert(`Question name "${question.name}" already exists! Please use a unique name.`);
      return;
    }
    if (
      (question.type === "matrix" || question.type === "matrixrating" || question.type === "matrixtextbox") &&
      (!question.rows?.length && !question.rowsFrom)
    ) {
      alert("At least one row or rowsFrom is required for matrix questions!");
      return;
    }
    if (
      (question.type === "matrix" || question.type === "matrixtextbox") &&
      (!question.columns?.length && !question.columnsFrom)
    ) {
      alert("At least one column or columnsFrom is required for matrix and matrixtextbox questions!");
      return;
    }
    if (question.type === "matrixrating" && question.scaleMin >= question.scaleMax) {
      alert("Matrix rating scale minimum must be less than maximum!");
      return;
    }
    if (question.type === "slider" && (question.minValue >= question.maxValue || question.step <= 0)) {
      alert("Slider min value must be less than max value, and step must be positive!");
      return;
    }
    if (question.goTo && Object.keys(question.goTo).length > 0) {
      for (const [choice, target] of Object.entries(question.goTo)) {
        if (
          (question.type === "radiogroup" || question.type === "checkbox" || question.type === "dropdown") &&
          !question.choices?.some(c => c.value === choice) &&
          choice !== "None of the Above" &&
          choice !== "Other"
        ) {
          alert(`Go To choice "${choice}" must be a valid choice, "None of the Above", or "Other"!`);
          return;
        }
        if (!target.trim() || target === question.name) {
          alert(`Go To target "${target}" is invalid or cannot be the same as the current question!`);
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
        !refQuestion.choices.some(c => c.value === visibleIfInput.value) &&
        visibleIfInput.value !== "Other"
      ) {
        alert(`Visible If value "${visibleIfInput.value}" must be a valid choice for question "${visibleIfInput.question}"!`);
        return;
      }
    }
    if (
      [question.carryForwardChoicesFrom, question.carryForwardUnselectedFrom, question.carryForwardSelectedFrom].filter(Boolean).length > 1
    ) {
      alert("Only one of Carryforward Choices From, Unselected From, or Selected From can be set!");
      return;
    }
    if (
      question.carryForwardUnselectedFrom &&
      !survey.questions.some((q) => q.name === question.carryForwardUnselectedFrom && ["radiogroup", "checkbox", "dropdown"].includes(q.type))
    ) {
      alert(`Carryforward Unselected From question "${question.carryForwardUnselectedFrom}" must exist and be of type radiogroup, checkbox, or dropdown!`);
      return;
    }
    if (
      question.carryForwardSelectedFrom &&
      !survey.questions.some((q) => q.name === question.carryForwardSelectedFrom && ["radiogroup", "checkbox", "dropdown"].includes(q.type))
    ) {
      alert(`Carryforward Selected From question "${question.carryForwardSelectedFrom}" must exist and be of type radiogroup, checkbox, or dropdown!`);
      return;
    }

    let updatedChoices = question.choices ? [...question.choices] : [];
    if (question.hasNone && !updatedChoices.some(c => c.value === "None of the Above")) {
      updatedChoices.push({ value: "None of the Above" });
    }
    if (question.hasOther && !updatedChoices.some(c => c.value === "Other")) {
      updatedChoices.push({ value: "Other" });
    }

    const newQuestion: Question = {
      type: question.type,
      name: question.name.trim(),
      title: question.title.trim(),
      required: question.required,
      ...(updatedChoices.length &&
        !question.carryForwardChoicesFrom &&
        !question.carryForwardUnselectedFrom &&
        !question.carryForwardSelectedFrom && { choices: updatedChoices }),
      ...(Object.keys(question.goTo).length && { goTo: question.goTo }),
      ...(visibleIfInput.question && visibleIfInput.value && {
        visibleIf: {
          question: visibleIfInput.question.trim(),
          value: visibleIfInput.value.trim(),
          operator: visibleIfInput.operator as "equals" | "notEquals" | "contains" | "valueExists",
        },
      }),
      ...(question.rows?.length && !question.rowsFrom && { rows: question.rows }),
      ...((question.type === "matrix" || question.type === "matrixtextbox") &&
        question.columns?.length &&
        !question.columnsFrom && { columns: question.columns }),
      ...(question.columnsFrom &&
        survey.questions.some((q) => q.name === question.columnsFrom) && { columnsFrom: question.columnsFrom }),
      ...(question.rowsFrom &&
        survey.questions.some((q) => q.name === question.rowsFrom) && { rowsFrom: question.rowsFrom }),
      ...(question.type === "matrix" || question.type === "matrixtextbox") && {
        cellType: question.type === "matrixtextbox" ? "text" : question.cellType,
      },
      ...(question.carryForwardChoicesFrom &&
        survey.questions.some((q) => q.name === question.carryForwardChoicesFrom) && {
          carryForwardChoicesFrom: question.carryForwardChoicesFrom,
        }),
      ...(question.carryForwardUnselectedFrom &&
        survey.questions.some((q) => q.name === question.carryForwardUnselectedFrom) && {
          carryForwardUnselectedFrom: question.carryForwardUnselectedFrom,
        }),
      ...(question.carryForwardSelectedFrom &&
        survey.questions.some((q) => q.name === question.carryForwardSelectedFrom) && {
          carryForwardSelectedFrom: question.carryForwardSelectedFrom,
        }),
      ...(question.rankingOptions?.length && { rankingOptions: question.rankingOptions }),
      ...(question.constantSumItems?.length && { constantSumItems: question.constantSumItems }),
      ...(question.constantSumTotal && { constantSumTotal: question.constantSumTotal }),
      ...(question.draggableItems?.length && { draggableItems: question.draggableItems }),
      ...(question.dropTargets?.length && { dropTargets: question.dropTargets }),
      ...(question.type === "file" && { accept: question.accept, maxSize: question.maxSize }),
      ...(question.type === "slider" && {
        minValue: question.minValue,
        maxValue: question.maxValue,
        step: question.step,
        minLabel: question.minLabel,
        maxLabel: question.maxLabel,
      }),
      ...(question.type === "matrixrating" && {
        scaleMin: question.scaleMin,
        scaleMax: question.scaleMax,
        scaleMinLabel: question.scaleMinLabel,
        scaleMaxLabel: question.scaleMaxLabel,
        cellType: "radio",
      }),
      hasNone: question.hasNone,
      hasOther: question.hasOther,
    };

    setSurvey((prev) => {
      const updatedSurvey = { ...prev, questions: [...prev.questions, newQuestion] };
      setQuestion({
        type: "dropdown",
        name: `q${updatedSurvey.questions.length + 1}`,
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
        carryForwardUnselectedFrom: "",
        carryForwardSelectedFrom: "",
        rankingOptions: [],
        constantSumItems: [],
        constantSumTotal: 100,
        draggableItems: [],
        dropTargets: [],
        hasNone: false,
        hasOther: false,
        accept: "image/jpeg,image/png,video/mp4",
        maxSize: 20 * 1024 * 1024,
        minValue: 0,
        maxValue: 100,
        step: 1,
        minLabel: "",
        maxLabel: "",
        scaleMin: 1,
        scaleMax: 5,
        scaleMinLabel: "Very Poor",
        scaleMaxLabel: "Excellent",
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
      setVariableError("");
      setCarryForwardMode("all");
      setMinValueInput("0");
      setMaxValueInput("100");
      setStepInput("1");
      setMinLabelInput("");
      setMaxLabelInput("");
      setScaleMinInput("1");
      setScaleMaxInput("5");
      setScaleMinLabelInput("Very Poor");
      setScaleMaxLabelInput("Excellent");
      setQuestionImage(null);  // Reset image states
      setChoiceImages({});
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
    const formData = new FormData();
    formData.append('title', survey.title);
    formData.append('description', survey.description);
    formData.append('questions', JSON.stringify(survey.questions));  // Stringify questions
    formData.append('status', 'completed');

    // Append question image if exists
    if (questionImage) {
      formData.append(`question_${question.name}_image`, questionImage);
    }

    // Append choice images
    Object.entries(choiceImages).forEach(([index, file]) => {
      if (file) {
        formData.append(`question_${question.name}_choice_${index}_image`, file);
      }
    });

    try {
      const response = await fetch(`http://localhost:5000/api/surveys/${surveyId}`, {
        method: "PUT",
        body: formData,  // No Content-Type header, let browser set it
      });
      if (response.ok) {
        const updatedSurvey = await response.json();
        setSurvey(updatedSurvey.survey);  // Update local state with backend response (includes imageUrls)
        alert("Survey updated with images!");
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

    // Define the range
    const minRespondent = 1;
    const maxRespondent = 10;

    // Get the current respondent index from sessionStorage or start at minRespondent
    let currentRespondent = parseInt(sessionStorage.getItem(`currentRespondent_${surveyId}`) || minRespondent.toString(), 10);

    // Ensure currentRespondent is within bounds
    if (isNaN(currentRespondent) || currentRespondent < minRespondent || currentRespondent > maxRespondent) {
      currentRespondent = minRespondent;
    }

    // Store survey data
    sessionStorage.setItem(`survey_${surveyId}`, JSON.stringify(survey));

    // Open new window for the current respondent
    window.open(`/respondent-preview/${surveyId}?respondent=${currentRespondent}`, "_blank");

    // Increment respondent index and reset if it exceeds maxRespondent
    currentRespondent = currentRespondent >= maxRespondent ? minRespondent : currentRespondent + 1;

    // Save the updated respondent index
    sessionStorage.setItem(`currentRespondent_${surveyId}`, currentRespondent.toString());
  };

  return (
    <div className="flex flex-col md:flex-row h-screen bg-gray-50 p-6 gap-4 mt-20">
      <div className="w-1/2 bg-white shadow-lg rounded-lg px-4 py-6 overflow-y-auto">
        <h1 className="text-3xl font-bold text-yellow-400 mb-6">Survey Builder</h1>
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Survey Details</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Survey Title</label>
                <input
                  type="text"
                  value={survey.title}
                  onChange={(e) => setSurvey({ ...survey, title: e.target.value })}
                  className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter survey title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Survey Description</label>
                <textarea
                  value={survey.description}
                  onChange={(e) => setSurvey({ ...survey, description: e.target.value })}
                  className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter survey description"
                  rows={4}
                />
              </div>
            </div>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Question Types</h2>
            <select
              value={question.type}
              onChange={(e) => {
                const newType = e.target.value;
                setQuestion({
                  ...question,
                  type: newType,
                  cellType: newType === "matrixrating" ? "radio" : newType === "matrixtextbox" ? "text" : newType === "matrix" ? "radio" : undefined,
                  columns: newType === "matrixrating" ? [] : question.columns,
                  columnsFrom: newType === "matrixrating" ? "" : question.columnsFrom,
                });
              }}
              className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="dropdown">Dropdown</option>
              <option value="slider">Slider</option>
              <option value="radiogroup">Radio Group</option>
              <option value="checkbox">Checkbox</option>
              <option value="text">Text</option>
              <option value="textarea">Textarea</option>
              <option value="matrix">Matrix</option>
              <option value="matrixrating">Matrix Rating Scale</option>
              <option value="matrixtextbox">Matrix Textbox</option>
              <option value="ranking">Ranking</option>
              <option value="constantSum">Constant Sum</option>
              <option value="dragDrop">Drag and Drop</option>
              <option value="html">HTML</option>
              <option value="file">File Upload</option>
            </select>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Question Details</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question Name</label>
                <input
                  type="text"
                  value={question.name}
                  onChange={(e) => setQuestion({ ...question, name: e.target.value })}
                  className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., q1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question Title</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={question.title}
                    onChange={(e) => setQuestion({ ...question, title: e.target.value })}
                    className="w-full sm:w-2/3 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter question title (e.g., How much did you like {q1}?)"
                  />
                  <select
                    value={variableDropdown}
                    onChange={(e) => {
                      setVariableDropdown(e.target.value);
                      setVariableError("");
                    }}
                    className="w-full sm:w-1/3 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    title="Select a variable to insert into the question title"
                  >
                    <option value="">Select variable</option>
                    <optgroup label="Variables">
                      {getVariableOptions().map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <button
                    onClick={insertVariable}
                    className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors disabled:bg-gray-300"
                    disabled={!variableDropdown}
                  >
                    Insert
                  </button>
                </div>
                {variableError && <p className="text-red-500 text-sm mt-1">{variableError}</p>}
              </div>
              <div>
                <label className="flex items-center text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={question.required}
                    onChange={(e) => setQuestion({ ...question, required: e.target.checked })}
                    className="mr-2 h-4 w-4 text-yellow-400 border-gray-300 rounded focus:ring-blue-500"
                  />
                  Required
                </label>
              </div>
              {/* New section for question image */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Attach Image to Question (optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setQuestionImage(e.target.files?.[0] || null)}
                  className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
          {question.type === "slider" && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Slider Settings</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Value</label>
                  <input
                    type="number"
                    value={minValueInput}
                    onChange={(e) => {
                      setMinValueInput(e.target.value);
                      setQuestion({ ...question, minValue: Number(e.target.value) });
                    }}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Maximum Value</label>
                  <input
                    type="number"
                    value={maxValueInput}
                    onChange={(e) => {
                      setMaxValueInput(e.target.value);
                      setQuestion({ ...question, maxValue: Number(e.target.value) });
                    }}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Step</label>
                  <input
                    type="number"
                    value={stepInput}
                    onChange={(e) => {
                      setStepInput(e.target.value);
                      setQuestion({ ...question, step: Number(e.target.value) });
                    }}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Label</label>
                  <input
                    type="text"
                    value={minLabelInput}
                    onChange={(e) => {
                      setMinLabelInput(e.target.value);
                      setQuestion({ ...question, minLabel: e.target.value });
                    }}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Not at all likely"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Maximum Label</label>
                  <input
                    type="text"
                    value={maxLabelInput}
                    onChange={(e) => {
                      setMaxLabelInput(e.target.value);
                      setQuestion({ ...question, maxLabel: e.target.value });
                    }}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Extremely likely"
                  />
                </div>
              </div>
            </div>
          )}
          {(question.type === "radiogroup" || question.type === "checkbox" || question.type === "dropdown") && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Choices</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={choiceInput}
                  onChange={(e) => setChoiceInput(e.target.value)}
                  className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter choice"
                  disabled={question.carryForwardChoicesFrom || question.carryForwardUnselectedFrom || question.carryForwardSelectedFrom}
                />
                <button
                  onClick={addChoice}
                  className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
                  disabled={question.carryForwardChoicesFrom || question.carryForwardUnselectedFrom || question.carryForwardSelectedFrom}
                >
                  Add
                </button>
              </div>
              <ul className="mt-2 space-y-1">
                {question.choices?.map((choice, index) => (
                  <li key={index} className="text-gray-700">
                    {choice.value}
                    {/* New input for choice image */}
                    <div className="mt-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Image for "{choice.value}" (optional)</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e: ChangeEvent<HTMLInputElement>) => 
                          setChoiceImages(prev => ({ ...prev, [index]: e.target.files?.[0] || null }))
                        }
                        className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </li>
                ))}
                {question.hasNone && <li className="text-gray-700">None of the Above</li>}
                {question.hasOther && <li className="text-gray-700">Other</li>}
              </ul>
              <div className="mt-4">
                <h2 className="text-xl font-semibold text-gray-800 mb-2">Carryforward Choices</h2>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={
                      carryForwardMode === "all"
                        ? question.carryForwardChoicesFrom
                        : carryForwardMode === "unselected"
                        ? question.carryForwardUnselectedFrom
                        : question.carryForwardSelectedFrom
                    }
                    onChange={(e) => {
                      setQuestion({
                        ...question,
                        carryForwardChoicesFrom: carryForwardMode === "all" ? e.target.value : "",
                        carryForwardUnselectedFrom: carryForwardMode === "unselected" ? e.target.value : "",
                        carryForwardSelectedFrom: carryForwardMode === "selected" ? e.target.value : "",
                        choices: [],
                      });
                    }}
                    className="w-full sm:w-2/3 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">None</option>
                    {survey.questions
                      .filter((q) => q.name !== question.name && (q.type === "radiogroup" || q.type === "checkbox" || q.type === "dropdown"))
                      .map((q) => (
                        <option key={q.name} value={q.name}>
                          {q.name} (
                          {carryForwardMode === "all" ? "All Choices" : carryForwardMode === "unselected" ? "Unselected Choices" : "Selected Choices"}
                          )
                        </option>
                      ))}
                  </select>
                  <select
                    value={carryForwardMode}
                    onChange={(e) => {
                      const newMode = e.target.value as "all" | "unselected" | "selected";
                      setCarryForwardMode(newMode);
                      setQuestion({
                        ...question,
                        carryForwardChoicesFrom: newMode === "all" ? question.carryForwardChoicesFrom : "",
                        carryForwardUnselectedFrom: newMode === "unselected" ? question.carryForwardChoicesFrom : "",
                        carryForwardSelectedFrom: newMode === "selected" ? question.carryForwardChoicesFrom : "",
                        choices: [],
                      });
                    }}
                    className="w-full sm:w-1/3 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Choices</option>
                    <option value="unselected">Unselected Choices</option>
                    <option value="selected">Selected Choices</option>
                  </select>
                </div>
              </div>
            </div>
          )}
          {(question.type === "radiogroup" || question.type === "checkbox" || question.type === "dropdown") && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Functionalities</h2>
              <div className="space-y-2">
                <label className="flex items-center text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={question.hasNone}
                    onChange={(e) => setQuestion({ ...question, hasNone: e.target.checked })}
                    className="mr-2 h-4 w-4 text-yellow-400 border-gray-300 rounded focus:ring-blue-500"
                  />
                  Add "None of the Above"
                </label>
                <label className="flex items-center text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={question.hasOther}
                    onChange={(e) => setQuestion({ ...question, hasOther: e.target.checked })}
                    className="mr-2 h-4 w-4 text-yellow-400 border-gray-300 rounded focus:ring-blue-500"
                  />
                  Add "Other"
                </label>
              </div>
            </div>
          )}
          {(question.type === "radiogroup" || question.type === "checkbox" || question.type === "dropdown" || question.type === "text" || question.type === "file") && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Go To Logic</h2>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={goToInput.choice}
                  onChange={(e) => setGoToInput({ ...goToInput, choice: e.target.value })}
                  className="w-full sm:w-1/2 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter choice (e.g., Option A, Other)"
                />
                <input
                  type="text"
                  value={goToInput.target}
                  onChange={(e) => setGoToInput({ ...goToInput, target: e.target.value })}
                  className="w-full sm:w-1/2 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter target question (e.g., q5, last)"
                />
                <button
                  onClick={addGoTo}
                  className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
                >
                  Add
                </button>
              </div>
              <ul className="mt-2 space-y-1">
                {Object.entries(question.goTo).map(([choice, target], index) => (
                  <li key={index} className="text-gray-700">{choice} → {target}</li>
                ))}
              </ul>
            </div>
          )}
          {(question.type === "radiogroup" || question.type === "checkbox" || question.type === "dropdown" || question.type === "text" || question.type === "textarea" || question.type === "file" || question.type === "slider") && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Visible If</h2>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={visibleIfInput.question}
                  onChange={(e) => setVisibleIfInput({ ...visibleIfInput, question: e.target.value })}
                  className="w-full sm:w-1/3 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="w-full sm:w-1/3 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Value</option>
                  {survey.questions
                    .find((q) => q.name === visibleIfInput.question)
                    ?.choices?.map((choice) => (
                      <option key={choice.value} value={choice.value}>
                        {choice.value}
                      </option>
                    ))}
                  {survey.questions.find((q) => q.name === visibleIfInput.question)?.hasOther && (
                    <option value="Other">Other</option>
                  )}
                </select>
                <select
                  value={visibleIfInput.operator}
                  onChange={(e) => setVisibleIfInput({ ...visibleIfInput, operator: e.target.value })}
                  className="w-full sm:w-1/3 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="equals">Equals</option>
                  <option value="notEquals">Not Equals</option>
                  <option value="contains">Contains</option>
                  <option value="valueExists">Value Exists</option>
                </select>
              </div>
            </div>
          )}
          {(question.type === "matrix" || question.type === "matrixrating" || question.type === "matrixtextbox") && (
            <>
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4">Rows</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rowInput}
                    onChange={(e) => setRowInput(e.target.value)}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter row"
                    disabled={!!question.rowsFrom}
                  />
                  <button
                    onClick={addRow}
                    className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
                    disabled={!!question.rowsFrom}
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.rows?.map((row, index) => (
                    <li key={index} className="text-gray-700">{row}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-2">Rows From (Carry Forward)</h2>
                <select
                  value={question.rowsFrom}
                  onChange={(e) => setQuestion({ ...question, rowsFrom: e.target.value, rows: e.target.value ? [] : question.rows })}
                  className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              {(question.type === "matrix" || question.type === "matrixtextbox") && (
                <>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-800 mb-4">Columns</h2>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={columnInput}
                        onChange={(e) => setColumnInput(e.target.value)}
                        className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter column"
                        disabled={!!question.columnsFrom}
                      />
                      <button
                        onClick={addColumn}
                        className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
                        disabled={!!question.columnsFrom}
                      >
                        Add
                      </button>
                    </div>
                    <ul className="mt-2 space-y-1">
                      {question.columns?.map((column, index) => (
                        <li key={index} className="text-gray-700">{column}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-800 mb-2">Columns From (Carry Forward)</h2>
                    <select
                      value={question.columnsFrom}
                      onChange={(e) => setQuestion({ ...question, columnsFrom: e.target.value, columns: e.target.value ? [] : question.columns })}
                      className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                </>
              )}
              {(question.type === "matrix" || question.type === "matrixtextbox") && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-800 mb-2">Cell Input Type</h2>
                  <select
                    value={question.cellType}
                    onChange={(e) => setQuestion({ ...question, cellType: e.target.value as "radio" | "checkbox" | "text" })}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={question.type === "matrixtextbox"}
                  >
                    <option value="radio">Radio Buttons</option>
                    <option value="checkbox">Checkboxes</option>
                    <option value="text">Text Inputs</option>
                  </select>
                </div>
              )}
              {question.type === "matrixrating" && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-800 mb-4">Rating Scale Settings</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Scale Minimum</label>
                      <input
                        type="number"
                        value={scaleMinInput}
                        onChange={(e) => {
                          setScaleMinInput(e.target.value);
                          setQuestion({ ...question, scaleMin: Number(e.target.value) });
                        }}
                        className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., 1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Scale Maximum</label>
                      <input
                        type="number"
                        value={scaleMaxInput}
                        onChange={(e) => {
                          setScaleMaxInput(e.target.value);
                          setQuestion({ ...question, scaleMax: Number(e.target.value) });
                        }}
                        className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., 5"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Scale Minimum Label</label>
                      <input
                        type="text"
                        value={scaleMinLabelInput}
                        onChange={(e) => {
                          setScaleMinLabelInput(e.target.value);
                          setQuestion({ ...question, scaleMinLabel: e.target.value });
                        }}
                        className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Very Poor"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Scale Maximum Label</label>
                      <input
                        type="text"
                        value={scaleMaxLabelInput}
                        onChange={(e) => {
                          setScaleMaxLabelInput(e.target.value);
                          setQuestion({ ...question, scaleMaxLabel: e.target.value });
                        }}
                        className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Excellent"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
          {question.type === "ranking" && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Ranking Options</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={rankingOptionInput}
                  onChange={(e) => setRankingOptionInput(e.target.value)}
                  className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter ranking option"
                />
                <button
                  onClick={addRankingOption}
                  className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
                >
                  Add
                </button>
              </div>
              <ul className="mt-2 space-y-1">
                {question.rankingOptions?.map((option, index) => (
                  <li key={index} className="text-gray-700">{option}</li>
                ))}
              </ul>
            </div>
          )}
          {question.type === "constantSum" && (
            <>
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4">Constant Sum Items</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={constantSumItemInput}
                    onChange={(e) => setConstantSumItemInput(e.target.value)}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter item"
                  />
                  <button
                    onClick={addConstantSumItem}
                    className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.constantSumItems?.map((item, index) => (
                    <li key={index} className="text-gray-700">{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-2">Constant Sum Total</h2>
                <input
                  type="number"
                  value={question.constantSumTotal}
                  onChange={(e) => setQuestion({ ...question, constantSumTotal: Number(e.target.value) })}
                  className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 100"
                />
              </div>
            </>
          )}
          {question.type === "dragDrop" && (
            <>
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4">Draggable Items</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draggableItemInput}
                    onChange={(e) => setDraggableItemInput(e.target.value)}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter draggable item"
                  />
                  <button
                    onClick={addDraggableItem}
                    className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.draggableItems?.map((item, index) => (
                    <li key={index} className="text-gray-700">{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-4">Drop Targets</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={dropTargetInput}
                    onChange={(e) => setDropTargetInput(e.target.value)}
                    className="w-full max-w-md p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter drop target"
                  />
                  <button
                    onClick={addDropTarget}
                    className="bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {question.dropTargets?.map((target, index) => (
                    <li key={index} className="text-gray-700">{target}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
          {question.type === "file" && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">File Upload Settings</h2>
              <p className="text-sm text-gray-600">Supported file types: JPG, PNG, MP4 (max size: 20 MB)</p>
            </div>
          )}
          <button
            onClick={addQuestion}
            className="w-full max-w-xl bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
          >
            Add Question to Survey
          </button>
          <div className="flex flex-col sm:flex-row gap-4 mt-6">
            <button
              onClick={updateSurvey}
              className="w-full sm:w-1/3 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
            >
              Update Survey
            </button>
            <button
              onClick={resetPreview}
              className="w-full sm:w-1/3 bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Reset Preview
            </button>
            <button
              onClick={viewRespondentPreview}
              className="w-full sm:w-1/3 bg-yellow-300 text-white py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors"
            >
              View Respondent Preview
            </button>
          </div>
        </div>
      </div>
      <div className="bg-white shadow-lg rounded-lg px-4 py-6 ml-5 w-1/2">
        <h2 className="text-3xl font-bold text-yellow-400 mb-6">Survey Preview</h2>
        <SurveyRenderer ref={rendererRef} surveyId={surveyId} previewSurvey={survey} />
      </div>
    </div>
  );
};

export default SurveyCreator;
