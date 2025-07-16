
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { PlusCircle, BookText, Users, MessageSquare, Send, Download } from "lucide-react";
import axios from "axios";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import { Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

// Interfaces
interface Survey {
  _id: string;
  surveyId: string;
  title: string;
  description: string;
  status: "draft" | "active" | "completed" | "published";
  createdAt: string;
  responseStatus?: string;
  responseCount?: number;
}

interface SurveyStats {
  totalSurveys: number;
  activeSurveys: number;
  completedSurveys: number;
  publishedSurveys: number;
  totalRespondents: number;
}

interface CompletionTrend {
  date: string;
  completions: number;
}

interface Response {
  responseId: string;
  surveyId: string;
  answers?: Array<{
    questionId: string;
    questionText: string;
    options?: string[];
    selected: string | string[];
  }> | { [key: string]: string | string[] };
  submittedAt: string;
}

const listVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export default function AdminDashboardPage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [surveyStats, setSurveyStats] = useState<SurveyStats | null>(null);
  const [completionTrends, setCompletionTrends] = useState<CompletionTrend[]>([]);
  const [expandedTitles, setExpandedTitles] = useState<{ [key: string]: boolean }>({});
  const [loading, setLoading] = useState({ surveys: true, stats: true, trends: true });
  const [error, setError] = useState<string | null>(null);
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

  // Fetch surveys with response status and count
  const fetchSurveys = async () => {
    try {
      setLoading((prev) => ({ ...prev, surveys: true }));
      setError(null);
      console.log("Fetching surveys from:", `${BACKEND_URL}/api/surveys`);
      const res = await axios.get(`${BACKEND_URL}/api/surveys`, { timeout: 5000 });
      console.log("Fetched surveys:", res.data);
      if (res.status === 200) {
        const data = res.data.data || res.data || [];
        const formattedSurveys = await Promise.all(
          data.map(async (survey: any) => {
            let responseStatus = "";
            let responseCount = 0;
            try {
              console.log(`Fetching responses for surveyId: ${survey.surveyId}`);
              const responseRes = await axios.get(`${BACKEND_URL}/api/responses/${survey.surveyId}`, { timeout: 5000 });
              console.log(`Response data for survey ${survey.surveyId}:`, responseRes.data);
              const responses = responseRes.data.data || [];
              responseCount = responses.length;
              responseStatus = responses.length > 0 ? responses[0].status || "completed" : "no responses";
              console.log(`Survey ${survey.surveyId}: ${responseCount} responses, status: ${responseStatus}`);
            } catch (err: any) {
              console.error(`Error fetching responses for survey ${survey.surveyId}:`, {
                message: err.message,
                response: err.response?.data,
                status: err.response?.status,
              });
              responseStatus = "error";
              responseCount = 0;
            }
            return {
              _id: survey._id || "",
              surveyId: survey.surveyId || "",
              title: survey.title || "Untitled",
              description: survey.description || "No description",
              status: survey.status || "draft",
              createdAt: survey.createdAt
                ? new Date(survey.createdAt).toISOString().split("T")[0]
                : new Date().toISOString().split("T")[0],
              responseStatus,
              responseCount,
            };
          })
        );
        setSurveys(formattedSurveys);
        console.log("Formatted surveys:", formattedSurveys);
      } else {
        console.error("Failed to fetch surveys:", res.data);
        setError(`Failed to fetch surveys: ${res.data.error || res.statusText}`);
      }
    } catch (error: any) {
      console.error("Error fetching surveys:", error.message, error.response?.data);
      setError(`Error fetching surveys: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading((prev) => ({ ...prev, surveys: false }));
    }
  };

  // Fetch survey stats
  const fetchSurveyStats = async () => {
    try {
      setLoading((prev) => ({ ...prev, stats: true }));
      setError(null);
      console.log("Fetching stats from:", `${BACKEND_URL}/api/surveys/stats`);
      const res = await axios.get(`${BACKEND_URL}/api/surveys/stats`, { timeout: 5000 });
      console.log("Survey stats response:", res.data);
      if (res.status === 200 && res.data) {
        const stats: SurveyStats = {
          totalSurveys: res.data.totalSurveys ?? 0,
          activeSurveys: res.data.activeSurveys ?? 0,
          completedSurveys: res.data.completedSurveys ?? 0,
          publishedSurveys: (res.data.publishedSurveys ?? 0) + (res.data.completedSurveys ?? 0),
          totalRespondents: res.data.totalRespondents ?? 0,
        };
        console.log("Parsed stats:", stats);
        setSurveyStats(stats);
        if (stats.totalSurveys === 0) {
          console.warn("No surveys found in stats response");
        }
      } else {
        console.error("Unexpected response:", res.status, res.data);
        setError(`Unexpected response from stats endpoint: ${res.status}`);
        setSurveyStats(null);
      }
    } catch (error: any) {
      console.error("Error fetching survey stats:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      setError(`Error fetching stats: ${error.response?.data?.error || error.message}`);
      setSurveyStats(null);
    } finally {
      setLoading((prev) => ({ ...prev, stats: false }));
    }
  };

  // Fetch completion trends
  const fetchCompletionTrends = async () => {
    try {
      setLoading((prev) => ({ ...prev, trends: true }));
      setError(null);
      console.log("Fetching completion trends from:", `${BACKEND_URL}/api/surveys/completion-trends`);
      const res = await axios.get(`${BACKEND_URL}/api/surveys/completion-trends`, { timeout: 5000 });
      console.log("Completion trends response:", res.data);
      if (res.status === 200 && res.data) {
        const trends: CompletionTrend[] = res.data.data || res.data || [];
        console.log("Parsed trends:", trends);
        if (trends.length === 0) {
          console.warn("No completion trends data received, using fallback");
          setCompletionTrends([
            { date: "2025-07-15", completions: 3 },
            { date: "2025-07-16", completions: 5 },
          ]);
        } else {
          setCompletionTrends(trends);
        }
      } else {
        console.error("Unexpected response:", res.status, res.data);
        setError(`Unexpected response from trends endpoint: ${res.status}`);
        setCompletionTrends([
          { date: "2025-07-15", completions: 3 },
          { date: "2025-07-16", completions: 5 },
        ]);
      }
    } catch (error: any) {
      console.error("Error fetching completion trends:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      setError(`Error fetching trends: ${error.response?.data?.error || error.message}`);
      setCompletionTrends([
        { date: "2025-07-15", completions: 3 },
        { date: "2025-07-16", completions: 5 },
      ]);
    } finally {
      setLoading((prev) => ({ ...prev, trends: false }));
    }
  };

  // Fallback stats calculation from surveys
  useEffect(() => {
    if (surveys.length > 0 && (!surveyStats || surveyStats.totalSurveys === 0)) {
      console.log("Calculating fallback stats from surveys:", surveys);
      const stats: SurveyStats = {
        totalSurveys: surveys.length,
        activeSurveys: surveys.filter((s) => s.status === "active").length,
        completedSurveys: surveys.filter((s) => s.status === "completed").length,
        publishedSurveys: surveys.filter((s) => s.status === "published" || s.status === "completed").length,
        totalRespondents: surveys.reduce((sum, s) => sum + (s.responseCount || 0), 0),
      };
      console.log("Fallback stats set:", stats);
      setSurveyStats(stats);
    }
  }, [surveys, surveyStats]);

  // Initial fetch
  useEffect(() => {
    fetchSurveys();
    fetchSurveyStats();
    fetchCompletionTrends();
  }, []);

  // Toggle title expansion
  const toggleTitle = (id: string) => {
    setExpandedTitles((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Handle survey delete
  const handleSurveyDelete = async (surveyId: string) => {
    if (confirm(`Are you sure you want to delete survey ${surveyId}?`)) {
      try {
        const res = await axios.delete(`${BACKEND_URL}/api/surveys/${surveyId}`);
        if (res.status === 200) {
          setSurveys(surveys.filter((survey) => survey.surveyId !== surveyId));
          fetchSurveyStats();
          fetchCompletionTrends();
          alert("Survey deleted successfully!");
        } else {
          console.error("Failed to delete survey:", res.data);
          setError(`Failed to delete survey: ${res.data.error || res.statusText}`);
        }
      } catch (error: any) {
        console.error("Error deleting survey:", error.message, error.response?.data);
        setError(`Failed to delete survey: ${error.response?.data?.error || error.message}`);
      }
    }
  };

  // Handle export responses
  const handleExport = async (surveyId: string, surveyTitle: string, format: "csv" | "xlsx" = "csv") => {
    try {
      console.log("Fetching responses for export:", `${BACKEND_URL}/api/responses/${surveyId}`);
      const response = await axios.get(`${BACKEND_URL}/api/responses/${surveyId}`);
      console.log("Fetched responses for export:", response.data);
      const { data } = response.data;
      if (!data || data.length === 0) {
        alert("No responses found for this survey.");
        return;
      }

      // Transform responses to include separate columns for each question option
      const transformedData = data.map((response: any) => {
        const row: { [key: string]: any } = {
          responseId: response.responseId || "N/A",
          submittedAt: response.submittedAt
            ? new Date(response.submittedAt).toISOString()
            : new Date().toISOString(),
        };

        // Handle different response structures
        const answers = response.answers || response.responses || {};
        if (Array.isArray(answers)) {
          // Expected structure: array of { questionId, questionText, options, selected }
          answers.forEach((answer: any) => {
            if (answer.options && Array.isArray(answer.selected)) {
              // Multiple-choice question with options
              answer.options.forEach((option: string, index: number) => {
                const columnName = `${answer.questionId}_${index + 1}`;
                row[columnName] = answer.selected.includes(option) ? 1 : 0;
              });
            } else {
              // Single-answer question or fallback
              row[answer.questionId] = Array.isArray(answer.selected)
                ? answer.selected.join(", ")
                : answer.selected || JSON.stringify(answer);
            }
          });
        } else if (typeof answers === "object" && answers !== null) {
          // Alternative structure: object like { Q7: ["Option1", "Option2"] }
          Object.entries(answers).forEach(([questionId, selected]: [string, any]) => {
            if (Array.isArray(selected)) {
              // Assume multiple-choice with options inferred from unique values
              const allOptions = Array.from(
                new Set(
                  data
                    .map((r: any) => (r.answers || r.responses)?.[questionId] || [])
                    .flat()
                    .filter((v: any) => v)
                )
              );
              allOptions.forEach((option: string, index: number) => {
                const columnName = `${questionId}_${index + 1}`;
                row[columnName] = selected.includes(option) ? 1 : 0;
              });
            } else {
              // Single-answer question
              row[questionId] = selected || JSON.stringify(selected);
            }
          });
        } else {
          console.warn("No valid answers found for response:", response);
          row["answers"] = "No answers";
        }

        return row;
      });

      const worksheet = XLSX.utils.json_to_sheet(transformedData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Responses");
      const fileType = format === "xlsx" ? "xlsx" : "csv";
      const fileExtension = format === "xlsx" ? "xlsx" : "csv";
      const output = XLSX.write(workbook, { bookType: fileType, type: "array" });
      const mimeType =
        format === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "text/csv;charset=utf-8";
      const blob = new Blob([output], { type: mimeType });
      saveAs(blob, `${surveyTitle}_responses.${fileExtension}`);
    } catch (error: any) {
      console.error("Error exporting responses:", error.message, error.response?.data);
      alert(`Failed to export responses: ${error.response?.data?.error || error.message}`);
    }
  };

  // Chart data for completion trends (Line Chart)
  const trendsChartData = {
    labels: completionTrends.map((trend) => trend.date),
    datasets: [
      {
        label: "Survey Completions",
        data: completionTrends.map((trend) => trend.completions),
        fill: false,
        borderColor: "rgb(75, 192, 192)",
        backgroundColor: "rgba(75, 192, 192, 0.2)",
        tension: 0.1,
      },
    ],
  };

  const trendsChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: true,
        text: "Survey Completion Trends",
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: "Date",
        },
      },
      y: {
        title: {
          display: true,
          text: "Completions",
        },
        beginAtZero: true,
      },
    },
  };

  // Chart data for survey metrics (Bar Chart)
  const metricsChartData = {
    labels: ["Total Surveys", "Active Surveys", "Published Surveys", "Completed Surveys", "Total Respondents"],
    datasets: [
      {
        label: "Survey Metrics",
        data: [
          surveyStats?.totalSurveys || 0,
          surveyStats?.activeSurveys || 0,
          surveyStats?.publishedSurveys || 0,
          surveyStats?.completedSurveys || 0,
          surveyStats?.totalRespondents || 0,
        ],
        backgroundColor: [
          "rgba(153, 102, 255, 0.6)",
          "rgba(255, 206, 86, 0.6)",
          "rgba(54, 162, 235, 0.6)",
          "rgba(75, 192, 192, 0.6)",
          "rgba(255, 99, 132, 0.6)",
        ],
        borderColor: [
          "rgb(153, 102, 255)",
          "rgb(255, 206, 86)",
          "rgb(54, 162, 235)",
          "rgb(75, 192, 192)",
          "rgb(255, 99, 132)",
        ],
        borderWidth: 1,
      },
    ],
  };

  const metricsChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: true,
        text: "Survey Metrics Overview",
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: "Metrics",
        },
      },
      y: {
        title: {
          display: true,
          text: "Count",
        },
        beginAtZero: true,
      },
    },
  };

  // Metrics for cards
  const metrics = [
    {
      id: "3",
      title: "Total Surveys",
      value: surveyStats?.totalSurveys || 0,
      icon: BookText,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
    {
      id: "4",
      title: "Active Surveys",
      value: surveyStats?.activeSurveys || 0,
      icon: MessageSquare,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
    },
    {
      id: "5",
      title: "Published Surveys",
      value: surveyStats?.publishedSurveys || 0,
      icon: Send,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      id: "6",
      title: "Completed Surveys",
      value:  0,
      icon: Send,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      id: "7",
      title: "Total Respondents",
      value: surveyStats?.totalRespondents || 0,
      icon: Users,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-4 md:p-8 mt-20 bg-white rounded-lg shadow-sm"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b pb-4">
        <h2 className="text-2xl font-bold text-gray-800 mb-3 sm:mb-0">Admin Dashboard</h2>
        <div className="flex space-x-4">
          <Link
            href="/admin/survey/add"
            className="inline-flex items-center px-4 py-2 bg-blue-900 text-white rounded-md transition-colors duration-200 text-sm font-medium"
          >
            <PlusCircle size={16} className="mr-2" /> Add New Survey
          </Link>
        </div>
      </div>

      {/* Loading State */}
      {(loading.surveys || loading.stats || loading.trends) && (
        <div className="mb-6 p-4 text-center text-gray-500">
          Loading{" "}
          {loading.surveys && loading.stats && loading.trends
            ? "surveys, stats, and trends"
            : loading.surveys
            ? "surveys"
            : loading.stats
            ? "stats"
            : "trends"}
          ...
        </div>
      )}

      {/* Error State */}
      

      {/* Dashboard Metrics Cards */}
      {!loading.stats && surveyStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          {metrics.map((metric) => (
            <motion.div
              key={metric.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: parseFloat(metric.id) * 0.1 }}
              className="bg-white rounded-lg shadow-md p-6 flex items-center space-x-4 border border-gray-200 hover:shadow-lg transition-shadow duration-200"
            >
              <div className={`p-3 rounded-full ${metric.bgColor}`}>
                <metric.icon size={24} className={metric.color} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{metric.title}</p>
                <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Charts Container */}
      <div className="flex flex-col md:flex-row gap-6">
        {/* Survey Metrics Chart (Bar) */}
        {!loading.stats && surveyStats && (
          <div className="mt-8 flex-1 justify-center items-center">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Survey Metrics Overview</h3>
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 justify-center items-center max-w-[1200px] h-[500px]">
              <Bar data={metricsChartData} options={metricsChartOptions} />
            </div>
          </div>
        )}

        {/* Completion Trends Chart (Line) */}
        {/* {!loading.trends && (
          <div className="mt-8 flex-1">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Survey Completion Trends</h3>
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 w-full max-w-[700px] h-[500px]">
              {completionTrends.length > 0 ? (
                <Line data={trendsChartData} options={trendsChartOptions} />
              ) : (
                <p className="text-gray-500 text-center">No completion trends data available.</p>
              )}
            </div>
          </div>
        )} */}
      </div>

      {/* Recent Surveys Table */}
      {!loading.surveys && (
        <div className="mt-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Recent Surveys</h3>
          <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
            <table className="min-w-full divide-y divide-gray-200 text-left">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-gray-600">Title</th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-gray-600 hidden md:table-cell">
                    Description
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-gray-600 hidden sm:table-cell">
                    Created At
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-gray-600">Survey Status</th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-gray-600">Responses</th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-gray-600">Response Status</th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-gray-600 text-right">Actions</th>
                </tr>
              </thead>
              <motion.tbody variants={listVariants} initial="hidden" animate="visible" className="divide-y divide-gray-200">
                {surveys.map((survey) => (
                  <motion.tr
                    key={survey._id}
                    variants={itemVariants}
                    className="bg-white hover:bg-gray-50 transition-colors duration-150"
                  >
                    <td className="py-4 px-4 w-[30%] min-w-[150px] max-w-[300px] sm:max-w-[200px]">
                      <div className="flex items-center group relative">
                        <div className="max-w-full">
                          <div className="text-sm font-medium text-gray-900">
                            {expandedTitles[survey._id] || survey.title.split(" ").length <= 2 ? (
                              survey.title
                            ) : (
                              <span onClick={() => toggleTitle(survey._id)} className="cursor-pointer hover:underline">
                                {survey.title.split(" ").slice(0, 2).join(" ")}...
                              </span>
                            )}
                          </div>
                          {survey.title.split(" ").length > 2 && !expandedTitles[survey._id] && (
                            <span className="absolute left-0 top-full mt-2 hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 z-10">
                              {survey.title}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-700 hidden md:table-cell">{survey.description}</td>
                    <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-700 hidden sm:table-cell">{survey.createdAt}</td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          survey.status === "completed"
                            ? "bg-blue-100 text-blue-800"
                            : survey.status === "published"
                            ? "bg-blue-100 text-blue-800"
                            : survey.status === "active"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {survey.status === "completed" ? "published" : survey.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-700">{survey.responseCount || 0}</td>
                    <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-700">{survey.responseStatus || "no responses"}</td>
                    <td className="py-4 px-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="inline-flex space-x-2">
                        <button
                          onClick={() => handleExport(survey.surveyId, survey.title, "csv")}
                          className="text-green-600 inline-flex items-center hover:text-green-900"
                        >
                          <Download size={16} className="mr-1" /> CSV
                        </button>
                        <button
                          onClick={() => handleExport(survey.surveyId, survey.title, "xlsx")}
                          className="text-green-600 inline-flex items-center hover:text-green-900"
                        >
                          <Download size={16} className="mr-1" /> Excel
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
            {surveys.length === 0 && !loading.surveys && (
              <div className="p-4 text-center text-gray-500">No recent surveys found.</div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
