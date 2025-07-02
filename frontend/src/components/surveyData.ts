
import { Survey } from "./logicUtils";

const defaultSurvey: Survey = {
  title: "Vehicle Experience Survey",
  description: "This survey tests routing, visibility, carry-forward, and dynamic logic.",
  questions: [
    {
      type: "radiogroup",
      name: "q1",
      title: "Do you own a vehicle?",
      required: true,
      choices: ["Yes", "No"],
      goTo: { Yes: "q2", No: "q5" },
    },
    {
      type: "checkbox",
      name: "q2",
      title: "Which of these vehicles do you own?",
      required: true,
      choices: ["Two-wheeler", "Car", "Commercial Vehicle", "Electric Vehicle"],
    },
    {
      type: "text",
      name: "q3",
      title: "Which brand do you prefer for your {{q2}}?",
    },
    {
      type: "matrix",
      name: "q4",
      title: "Rate the following factors for each vehicle type you own",
      rows: ["Performance", "Comfort", "Cost of Maintenance"],
      columnsFrom: "q2",
      choicesPerCell: ["Excellent", "Good", "Average", "Poor"],
    },
    {
      type: "radiogroup",
      name: "q5",
      title: "Are you planning to buy a vehicle in the next 6 months?",
      choices: ["Yes", "No"],
      required: true,
    },
    {
      type: "textarea",
      name: "q6",
      title: "What kind of vehicle are you considering and why?",
      visibleIf: { question: "q5", value: "Yes", operator: "equals" },
    },
    {
      type: "ranking",
      name: "q7",
      title: "Rank your top priorities while choosing a vehicle",
      rankingOptions: ["Fuel Efficiency", "Safety", "Price", "Service Network", "Brand Reputation"],
    },
    {
      type: "constantSum",
      name: "q8",
      title: "Distribute 100 points among the following factors based on their importance to you",
      constantSumTotal: 100,
      constantSumItems: ["Performance", "Comfort", "Design", "Cost"],
    },
    {
      type: "dragDrop",
      name: "q9",
      title: "Drag the vehicle types into the category you think they belong to",
      draggableItems: ["Sedan", "Hatchback", "SUV", "EV", "Motorbike"],
      dropTargets: ["Luxury", "Economy", "Utility"],
    },
    {
      type: "html",
      name: "qEnd",
      title: "Thank you, {{q3}} user! Your responses are recorded.",
    },
  ],
};

export function getSurvey(surveyId: string): Survey {
  if (typeof window !== "undefined") {
    const storedSurvey = localStorage.getItem(`survey_${surveyId}`);
    if (storedSurvey) {
      try {
        return JSON.parse(storedSurvey);
      } catch (e) {
        console.error("Error parsing stored survey:", e);
      }
    }
  }
  return defaultSurvey;
}

export function saveSurvey(surveyId: string, survey: Survey): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(`survey_${surveyId}`, JSON.stringify(survey));
    window.dispatchEvent(new Event("surveyUpdated"));
  }
}
