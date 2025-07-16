"use client";

import React, { useState, useEffect } from "react";
import { Table, Spin, Card, message, Tooltip } from "antd";
import { User, Mail, Phone, Briefcase, MessageSquare, Calendar } from "lucide-react";
import countryCodes from "../../RequestQuote/CountryCodes";

interface Client {
  _id: string;
  fullName: string;
  companyName: string;
  email: string; // Business email
  phone: string;
  industry: string;
  message: string;
  createdAt: string;
  role: string;
  countryCode?: string; // Optional, in case it's provided by the API
  countryName?: string; // Optional, in case it's provided by the API
}

const ClientList: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchClients = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/requestquote", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch clients: ${response.statusText}`);
        }

        const data = await response.json();
        console.log("Fetched clients:", data); // Debug log
        if (Array.isArray(data) && data.length) {
          const mappedData = data.map((client: any) => ({
            ...client,
            countryName: client.countryName || countryCodes.find((c) => c.code === client.countryCode)?.name || "Unknown",
          }));
          setClients(mappedData);
        } else {
          setError("No clients found");
        }
      } catch (err: any) {
        console.error("Error fetching clients:", err);
        setError(err.message || "Failed to fetch clients");
        message.error(err.message || "Failed to fetch clients");
      } finally {
        setLoading(false);
      }
    };

    fetchClients();
  }, []);

  const columns = [
    {
      title: "Name",
      dataIndex: "fullName",
      key: "fullName",
      width: 180, // Increased from 150
      render: (text: string) => (
        <span className="flex items-center text-sm font-medium text-gray-900">
          <User size={16} className="text-indigo-600 mr-2" />
          {text || "N/A"}
        </span>
      ),
    },
    {
      title: "Business Email",
      dataIndex: "email",
      key: "email",
      width: 250, // Increased from 200
      render: (text: string) => (
        <span className="flex items-center text-sm text-gray-900">
          <Mail size={16} className="text-indigo-600 mr-2" />
          {text || "N/A"}
        </span>
      ),
    },
    {
      title: "Phone",
      dataIndex: "phone",
      key: "phone",
      width: 280, // Increased from 220
      render: (text: string, record: Client) => {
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

        return (
          <span className="flex items-center text-sm text-gray-900">
            <Phone size={16} className="text-indigo-600 mr-2" />
            {phoneNumber ? `${countryName} (${countryCode}) ${phoneNumber}` : "N/A"}
          </span>
        );
      },
    },
    {
      title: "Company Name",
      dataIndex: "companyName",
      key: "companyName",
      width: 200, // Increased from 150
      render: (text: string) => (
        <span className="flex items-center text-sm text-gray-900">
          <Briefcase size={16} className="text-indigo-600 mr-2" />
          {text || "N/A"}
        </span>
      ),
    },
    {
      title: "Industry",
      dataIndex: "industry",
      key: "industry",
      width: 220, // Increased from 180
      render: (text: string) => (
        <Tooltip title={text} placement="top">
          <span className="flex items-center text-sm text-gray-900 truncate">
            <Briefcase size={16} className="text-indigo-600 mr-2 flex-shrink-0" />
            <span className="truncate max-w-[180px]">{text || "N/A"}</span> {/* Adjusted truncate width */}
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Message",
      dataIndex: "message",
      key: "message",
      width: 250, // Increased from 200
      render: (text: string) => (
        <Tooltip title={text} placement="top">
          <span className="flex items-center text-sm text-gray-900 truncate">
            <MessageSquare size={16} className="text-indigo-600 mr-2" />
            <span className="truncate max-w-[210px]">{text || "N/A"}</span> {/* Adjusted truncate width */}
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Submission Date",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 150, // Increased from 120
      render: (text: string) => (
        <span className="flex items-center text-sm text-gray-900">
          <Calendar size={16} className="text-indigo-600 mr-2" />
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
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="bg-white shadow-2xl rounded-xl border border-gray-200 p-6">
          <p className="text-red-600 text-center text-lg font-semibold">Error: {error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-start justify-center py-2 px-4">
      <main className="w-full max-w-7xl"> {/* Changed from max-w-6xl to max-w-7xl */}
        <Card
          title={<h2 className="text-2xl font-bold text-gray-900">Registered Clients</h2>}
          className="bg-white shadow-2xl rounded-xl border border-gray-200 overflow-hidden"
          headStyle={{ padding: "25px 24px", borderBottom: "1px solid #e5e7eb" }}
          bodyStyle={{ padding: "30px 30px 20px" }}
        >
          <Table
            columns={columns}
            dataSource={clients}
            rowKey="_id"
            pagination={{
              pageSize: 10,
              position: ["bottomRight"],
              size: "small",
              showTotal: (total) => `Total ${total} clients`,
              className: "mt-4",
            }}
            scroll={{ x: "max-content" }}
            className="border border-gray-200 rounded-lg"
            bordered={false}
            rowClassName="bg-white hover:bg-indigo-50 transition-colors duration-200"
            size="middle"
          />
        </Card>
      </main>
    </div>
  );
};

export default ClientList;