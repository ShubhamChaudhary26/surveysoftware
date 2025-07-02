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
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700">Survey ID</label>
          <input
            type="text"
            value={surveyId}
            onChange={(e) => setSurveyId(e.target.value.trim() || uuidv4())}
            className="w-full p-2 border rounded"
            placeholder="Enter survey ID or leave blank for random ID"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SurveyCreator surveyId={surveyId} />
          <SurveyRenderer surveyId={surveyId} />
        </div>
      </div>
    </div>
  );
}