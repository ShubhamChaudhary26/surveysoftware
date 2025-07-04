"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import SurveyCreator from "../../components/SurveyCreator/SurveyCreator";
import SurveyRenderer from "../../components/SurveyRenderer/SurveyRenderer";

export default function Home() {
  const searchParams = useSearchParams();
  const [surveyId, setSurveyId] = useState<string>("");

  useEffect(() => {
    const id = searchParams.get("surveyId") || uuidv4();
    setSurveyId(id);
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-5xl ">
        <div>
          <SurveyCreator surveyId={surveyId} />
          <SurveyRenderer surveyId={surveyId} />
        </div>
      </div>
    </div>
  );
}