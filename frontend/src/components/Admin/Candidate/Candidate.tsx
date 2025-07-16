"use client";

import React, { useState, useEffect } from "react";
import { Table, Spin, Card, message, Tooltip } from "antd";
import { User, Mail, Phone, MapPin, Calendar, Briefcase, GraduationCap, Clock, Car } from "lucide-react";
import countryCodes from "../../RequestQuote/CountryCodes";

interface Education {
  id: number;
  degree: string;
  institution: string;
  duration: string;
  description: string;
}

interface Experience {
  id: number;
  title: string;
  company: string;
  duration: string;
  description: string;
}

interface Candidate {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  countryCode: string;
  countryName: string;
  candidateLocation: string;
  age: string;
  gender: string;
  maritalStatus: string;
  employmentStatus: string;
  jobTitle: string;
  profession: string;
  experience: string;
  educationLevel: string;
  languages: string[];
  workTimings: string;
  vehicleBrand: string;
  vehicleOwnership: string;
  vehiclePurchaseYear: number;
  companyName: string;
  industry: string;
  preferredCategories: string[];
  preferredDomains: string[];
  alternativePhone: string;
  alternativeCountryCode: string;
  alternativeCountryName: string;
  alternativeEmail: string;
  whatsappAvailable: boolean;
  workAvailability: {
    days: string[];
    hours: number;
  };
  educationHistory: Education[];
  workHistory: Experience[];
  createdAt: string;
  role: string;
  profilePicture?: string; // Updated to match schema
}

const CandidateList: React.FC = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/user/all-candidates", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch candidates");
        }

        const data = await response.json();
        console.log("API Response:", data); // Debug: Log full API response
        if (data.candidates) {
          const mappedData = data.candidates.map((candidate: any) => {
            console.log("Candidate Profile Picture:", candidate.profilePicture); // Debug: Log profilePicture field
            return {
              ...candidate,
              countryName: candidate.countryName || countryCodes.find((c) => c.code === candidate.countryCode)?.name || "Unknown",
              alternativeCountryName: candidate.alternativeCountryName || countryCodes.find((c) => c.code === candidate.alternativeCountryCode)?.name || "Unknown",
              candidateLocation: candidate.candidateLocation || "N/A",
              profilePicture: candidate.profilePicture || undefined, // Use profilePicture from schema
            };
          });
          setCandidates(mappedData);
        } else {
          setError("No candidates found");
        }
      } catch (err: any) {
        console.error("Error fetching candidates:", err);
        setError(err.message || "Failed to fetch candidates");
        message.error(err.message || "Failed to fetch candidates");
      } finally {
        setLoading(false);
      }
    };

    fetchCandidates();
  }, []);

  const columns = [
    {
      title: "Image",
      dataIndex: "profilePicture",
      key: "profilePicture",
      width: 80,
      render: (profilePicture: string | undefined) => (
        <div className="flex items-center justify-center">
          {profilePicture && profilePicture.trim() ? (
            <img
              src={profilePicture}
              alt="Candidate Profile"
              className="w-12 h-12 rounded-full border-2 border-gray-300 object-cover bg-gray-100"
              onError={(e) => {
                console.warn(`Failed to load profile picture: ${profilePicture}`); // Debug: Log image load failure
                e.currentTarget.src = "https://via.placeholder.com/48?text=No+Image"; // Fallback placeholder
              }}
            />
          ) : (
            <User size={24} className="text-blue-600" />
          )}
        </div>
      ),
    },
    {
      title: "Name",
      dataIndex: "fullName",
      key: "fullName",
      width: 200,
      render: (text: string) => (
        <Tooltip title={text} placement="top">
          <span className="flex items-center text-base font-medium text-gray-800 truncate">
            <User size={16} className="text-blue-600 mr-2 flex-shrink-0" />
            <span className="truncate max-w-[160px]">{text || "N/A"}</span>
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      width: 250,
      render: (text: string) => (
        <Tooltip title={text} placement="top">
          <span className="flex items-center text-base text-gray-800 truncate">
            <Mail size={16} className="text-blue-600 mr-2 flex-shrink-0" />
            <span className="truncate max-w-[210px]">{text || "N/A"}</span>
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Phone",
      dataIndex: "phone",
      key: "phone",
      width: 280,
      render: (text: string, record: Candidate) => {
        let phoneNumber = text;
        let countryCode = record.countryCode || "";
        let countryName = record.countryName || "Unknown";

        if (text && text.includes("-")) {
          [countryCode, phoneNumber] = text.split("-");
          countryName = countryCodes.find((c) => c.code === countryCode)?.name || record.countryName || "Unknown";
        } else if (text) {
          const matchingCode = countryCodes.find((c) => text.startsWith(c.code));
          if (matchingCode) {
            countryCode = matchingCode.code;
            phoneNumber = text.slice(matchingCode.code.length);
            countryName = matchingCode.name;
          }
        }

        const displayText = phoneNumber ? `${countryName} (${countryCode}) ${phoneNumber}` : "N/A";
        return (
          <Tooltip title={displayText} placement="top">
            <span className="flex items-center text-base text-gray-800 truncate">
              <Phone size={16} className="text-blue-600 mr-2 flex-shrink-0" />
              <span className="truncate max-w-[240px]">{displayText}</span>
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: "Alternative Phone",
      dataIndex: "alternativePhone",
      key: "alternativePhone",
      width: 280,
      render: (text: string, record: Candidate) => {
        let phoneNumber = text;
        let countryCode = record.alternativeCountryCode || "";
        let countryName = record.alternativeCountryName || "Unknown";

        if (text && text.includes("-")) {
          [countryCode, phoneNumber] = text.split("-");
          countryName = countryCodes.find((c) => c.code === countryCode)?.name || record.alternativeCountryName || "Unknown";
        } else if (text) {
          const matchingCode = countryCodes.find((c) => text.startsWith(c.code));
          if (matchingCode) {
            countryCode = matchingCode.code;
            phoneNumber = text.slice(matchingCode.code.length);
            countryName = matchingCode.name;
          }
        }

        const displayText = phoneNumber ? `${countryName} (${countryCode}) ${phoneNumber}` : "N/A";
        return (
          <Tooltip title={displayText} placement="top">
            <span className="flex items-center text-base text-gray-800 truncate">
              <Phone size={16} className="text-blue-600 mr-2 flex-shrink-0" />
              <span className="truncate max-w-[240px]">{displayText}</span>
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: "Location",
      dataIndex: "candidateLocation",
      key: "candidateLocation",
      width: 180,
      render: (text: string) => (
        <Tooltip title={text} placement="top">
          <span className="flex items-center text-base text-gray-800 truncate">
            <MapPin size={16} className="text-blue-600 mr-2 flex-shrink-0" />
            <span className="truncate max-w-[140px]">{text || "N/A"}</span>
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Age",
      dataIndex: "age",
      key: "age",
      width: 140,
      render: (text: string) => (
        <span className="flex items-center text-base text-gray-800">
          <Calendar size={16} className="text-blue-600 mr-2 flex-shrink-0" />
          {text || "N/A"}
        </span>
      ),
    },
    {
      title: "Job Title",
      dataIndex: "jobTitle",
      key: "jobTitle",
      width: 180,
      render: (text: string) => (
        <Tooltip title={text} placement="top">
          <span className="flex items-center text-base text-gray-800 truncate">
            <Briefcase size={16} className="text-blue-600 mr-2 flex-shrink-0" />
            <span className="truncate max-w-[140px]">{text || "N/A"}</span>
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Education",
      dataIndex: "educationLevel",
      key: "educationLevel",
      width: 180,
      render: (text: string) => (
        <Tooltip title={text} placement="top">
          <span className="flex items-center text-base text-gray-800 truncate">
            <GraduationCap size={16} className="text-blue-600 mr-2 flex-shrink-0" />
            <span className="truncate max-w-[140px]">{text || "N/A"}</span>
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Work Availability",
      dataIndex: "workAvailability",
      key: "workAvailability",
      width: 220,
      render: (availability: { days: string[]; hours: number }) => {
        const displayText = availability?.days?.length ? `${availability.days.join(", ")} (${availability.hours} hrs)` : "N/A";
        return (
          <Tooltip title={displayText} placement="top">
            <span className="flex items-center text-base text-gray-800 truncate">
              <Clock size={16} className="text-blue-600 mr-2 flex-shrink-0" />
              <span className="truncate max-w-[180px]">{displayText}</span>
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: "Vehicle",
      dataIndex: "vehicleOwnership",
      key: "vehicleOwnership",
      width: 160,
      render: (text: string) => (
        <Tooltip title={text} placement="top">
          <span className="flex items-center text-base text-gray-800 truncate">
            <Car size={16} className="text-blue-600 mr-2 flex-shrink-0" />
            <span className="truncate max-w-[120px]">{text || "N/A"}</span>
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Reg. Date",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 160,
      render: (text: string) => (
        <span className="flex items-center text-base text-gray-800">
          <Calendar size={16} className="text-blue-600 mr-2 flex-shrink-0" />
          {text
            ? new Date(text).toLocaleDateString("en-IN", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
            : "N/A"}
        </span>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <Card className="bg-white shadow-lg rounded-xl border border-gray-200 p-6">
          <p className="text-red-600 text-center text-lg font-semibold">Error: {error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center py-8">
      <main className="w-full max-w-7xl">
        <Card
          title={<h2 className="text-2xl font-bold text-gray-900">Registered Candidates</h2>}
          className="bg-white shadow-xl rounded-2xl border border-gray-200 overflow-hidden"
          headStyle={{
            padding: "24px",
            borderBottom: "1px solid #e5e7eb",
            backgroundColor: "#f8fafc",
          }}
          bodyStyle={{ padding: "24px" }}
        >
          <Table
            columns={columns}
            dataSource={candidates.filter((candidate) => candidate.role === "candidate")}
            rowKey="_id"
            pagination={{
              pageSize: 10,
              position: ["bottomRight"],
              size: "default",
              showTotal: (total) => `Total ${total} candidates`,
              className: "mt-6",
            }}
            scroll={{ x: "max-content" }}
            className="rounded-lg overflow-hidden border border-gray-200"
            bordered={false}
            rowClassName={(record, index) =>
              index % 2 === 0 ? "bg-white hover:bg-blue-50 transition-colors duration-200" : "bg-gray-50 hover:bg-blue-50 transition-colors duration-200"
            }
            size="large"
            style={{ fontSize: "16px" }}
          />
        </Card>
      </main>
    </div>
  );
};

export default CandidateList;