
"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { Survey, Question } from "../logicUtils";

interface SurveyRendererProps {
  surveyId: string;
  previewSurvey?: Survey;
}

const SurveyRenderer: React.FC<SurveyRendererProps> = ({ surveyId, previewSurvey }) => {
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [answers, setAnswers] = useState<{ [key: string]: any }>({});

  useEffect(() => {
    if (previewSurvey) {
      setSurvey(previewSurvey);
      setLoading(false);
      return;
    }

    const fetchSurvey = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/surveys/${surveyId}`);
        setSurvey(response.data);
      } catch (err: any) {
        console.error("Error fetching survey:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSurvey();
  }, [surveyId, previewSurvey]);

  const handleAnswerChange = (questionName: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [questionName]: value }));
  };

  const renderQuestionText = (text: string) => {
    let result = text;
    survey?.questions.forEach((q) => {
      if (answers[q.name]) {
        result = result.replace(`{{${q.name}}}`, answers[q.name].toString());
      }
    });
    return result;
  };

  const isQuestionVisible = (question: Question): boolean => {
    if (!question.visibleIf) return true;
    const { question: refQuestion, value, operator } = question.visibleIf;
    const refAnswer = answers[refQuestion];
    if (!refAnswer) return false;

    switch (operator) {
      case "equals":
        return refAnswer === value;
      case "notEquals":
        return refAnswer !== value;
      case "contains":
        return Array.isArray(refAnswer) && refAnswer.includes(value);
      case "valueExists":
        return !!refAnswer;
      default:
        return true;
    }
  };

  const getColumns = (question: Question): string[] => {
    if (question.columnsFrom) {
      const refQuestion = survey?.questions.find((q) => q.name === question.columnsFrom);
      return refQuestion?.choices || question.columns || [];
    }
    return question.columns || [];
  };

  if (loading) return <div className="p-6 text-gray-700">Loading...</div>;
  if (!survey || survey.questions.length === 0) return null;

  return (
    <div className="w-full p-6 bg-white rounded-lg shadow-lg">
      {survey.questions.map((question, index) => {
        if (!isQuestionVisible(question)) return null;
        const questionNumber = `Q${index + 1}`;
        const columns = getColumns(question);

        return (
          <div key={question.name} className="p-4 bg-gray-50 rounded-lg mb-6">
            <h3 className="text-lg font-semibold">
              {questionNumber}: {renderQuestionText(question.title)}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </h3>
            {question.type === "radiogroup" && (
              <div className="mt-4 space-y-3">
                {question.choices?.map((choice) => (
                  <label key={choice} className="block">
                    <input
                      type="radio"
                      name={question.name}
                      value={choice}
                      checked={answers[question.name] === choice}
                      onChange={(e) => handleAnswerChange(question.name, e.target.value)}
                      className="mr-3"
                    />
                    {choice}
                  </label>
                ))}
              </div>
            )}
            {question.type === "checkbox" && (
              <div className="mt-4 space-y-3">
                {question.choices?.map((choice) => (
                  <label key={choice} className="block">
                    <input
                      type="checkbox"
                      value={choice}
                      checked={Array.isArray(answers[question.name]) && answers[question.name].includes(choice)}
                      onChange={(e) => {
                        const current = answers[question.name] || [];
                        const updated = e.target.checked
                          ? [...current, choice]
                          : current.filter((c: string) => c !== choice);
                        handleAnswerChange(question.name, updated);
                      }}
                      className="mr-3"
                    />
                    {choice}
                  </label>
                ))}
              </div>
            )}
            {question.type === "text" && (
              <input
                type="text"
                value={answers[question.name] || ""}
                onChange={(e) => handleAnswerChange(question.name, e.target.value)}
                className="mt-4 w-full p-3 border rounded-lg"
              />
            )}
            {question.type === "textarea" && (
              <textarea
                value={answers[question.name] || ""}
                onChange={(e) => handleAnswerChange(question.name, e.target.value)}
                className="mt-4 w-full p-3 border rounded-lg"
                rows={4}
              />
            )}
            {question.type === "matrix" && (
              <div className="mt-4">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th></th>
                      {columns.map((col) => (
                        <th key={col} className="border p-3">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {question.rows?.map((row) => (
                      <tr key={row}>
                        <td className="border p-3">{row}</td>
                        {columns.map((col) => (
                          <td key={`${row}-${col}`} className="border p-3">
                            {question.choicesPerCell?.map((choice) => (
                              <label key={choice} className="block">
                                <input
                                  type="radio"
                                  name={`${question.name}-${row}-${col}`}
                                  value={choice}
                                  checked={answers[`${question.name}-${row}-${col}`] === choice}
                                  onChange={(e) => handleAnswerChange(`${question.name}-${row}-${col}`, e.target.value)}
                                  className="mr-3"
                                />
                                {choice}
                              </label>
                            ))}
                          </td>
                        ))}
                      </tr>
                    ))}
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
                      value={answers[question.name]?.[option] || ""}
                      onChange={(e) => {
                        const rank = parseInt(e.target.value);
                        if (rank >= 1) {
                          handleAnswerChange(question.name, { ...answers[question.name], [option]: rank });
                        }
                      }}
                      className="w-20 p-3 border rounded-lg mr-4"
                    />
                    {option}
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
                      value={answers[question.name]?.[item] || ""}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        if (value >= 0) {
                          handleAnswerChange(question.name, { ...answers[question.name], [item]: value });
                        }
                      }}
                      className="w-20 p-3 border rounded-lg mr-4"
                    />
                    {item}
                  </div>
                ))}
              </div>
            )}
            {question.type === "dragDrop" && (
              <div className="mt-4">
                <ul className="list-disc pl-5">
                  {question.draggableItems?.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            {question.type === "html" && (
              <div className="mt-4" dangerouslySetInnerHTML={{ __html: renderQuestionText(question.title) }} />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default SurveyRenderer;