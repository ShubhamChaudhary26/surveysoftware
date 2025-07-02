import { Survey } from "../logicUtils";

export async function getSurvey(surveyId: string): Promise<Survey | null> {
  try {
    const response = await fetch(`http://localhost:5000/api/surveys/${surveyId}`);
    if (!response.ok) {
      console.error(`Failed to fetch survey: ${response.statusText}`);
      return null;
    }
    const survey: Survey = await response.json();
    return survey;
  } catch (error: any) {
    console.error(`Error fetching survey: ${error.message}`);
    return null;
  }
}