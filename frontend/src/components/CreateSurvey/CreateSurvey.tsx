// CreateSurvey.tsx (updated)
'use client';

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FaSpinner } from "react-icons/fa";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

const CreateSurvey: React.FC = () => {
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError("Survey title is required");
      return;
    }

    const surveyId = uuidv4();
    setIsLoading(true);
    try {
      console.log("Creating survey:", { surveyId, title, description, status: "active" });
      const response = await axios.post("http://localhost:5000/api/surveys", {
        surveyId,
        title,
        description: description.trim() || undefined,
        questions: [],
        status: "active", // Set status to active
      });

      console.log("Survey created:", response.data);
      setSuccess("Survey created successfully!");
      setTitle("");
      setDescription("");
      setTimeout(() => {
        router.push(`/surveycreator?surveyId=${surveyId}&title=${encodeURIComponent(title)}&description=${encodeURIComponent(description)}`);
      }, 1500);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.response?.data?.details || err.message || "Failed to create survey";
      setError(errorMessage);
      console.error("Error creating survey:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
        <h2 className="text-2xl font-bold text-[var(--primary-color)] mb-6 text-center">
          Create New Survey
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700">
              Survey Title
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              placeholder="Enter survey title"
              disabled={isLoading}
            />
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">
              Description (Optional)
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
              placeholder="Enter survey description"
              rows={4}
              disabled={isLoading}
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          {success && <p className="text-green-500 text-sm">{success}</p>}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full bg-[var(--primary-color)] text-white py-2 px-4 rounded-md hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] disabled:opacity-50 flex items-center justify-center`}
          >
            {isLoading ? <FaSpinner className="animate-spin mr-2" /> : null}
            {isLoading ? "Creating..." : "Create Survey"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateSurvey;