"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Button, Input, Select, Checkbox, message } from "antd";
import { CheckboxChangeEvent } from "antd/es/checkbox";
import Cookies from "js-cookie";
import { linkedinIndustries } from "../../Constant/Industries";

const { TextArea } = Input;
const { Option } = Select;

interface ProjectFormData {
  title: string;
  description: string;
  category: string;
  status: "Published" | "Draft";
  startDate?: string;
  preferredAge?: string;
  preferredGender?: "Male" | "Female" | "Other";
  preferredEducation?: string;
  preferredOccupation?: string;
  preferredLanguages?: string[];
  preferredLocation?: string;
  preferredCountry?: string;
  youtubeLink?: string;
  isActive: boolean;
  isCompleted: boolean;
}

interface FormErrors {
  title?: string;
  description?: string;
  category?: string;
  status?: string;
  preferredAge?: string;
  preferredGender?: string;
  preferredEducation?: string;
  preferredOccupation?: string;
  preferredLanguages?: string;
  preferredLocation?: string;
  preferredCountry?: string;
  youtubeLink?: string;
  isActive?: string;
  isCompleted?: string;
}

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.6 },
  }),
};

export default function AddProject() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState<ProjectFormData>({
    title: "",
    description: "",
    category: "",
    status: "Draft",
    startDate: "",
    preferredAge: "",
    preferredGender: "Male",
    preferredEducation: "",
    preferredOccupation: "",
    preferredLanguages: [],
    preferredLocation: "",
    preferredCountry: "",
    youtubeLink: "",
    isActive: false,
    isCompleted: false,
  });
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const session = Cookies.get("session");
    if (!session) {
      console.error("No session cookie found");
      setFormErrors({ title: "No session found. Please log in." });
      message.error("No session found. Please log in.");
      setTimeout(() => router.push("/joinus"), 1000);
      return;
    }

    const id = searchParams.get("id");
    if (id) {
      const fetchProject = async () => {
        try {
          setLoading(true);
          const res = await fetch(`/api/projects/${id}`, { credentials: "include" });
          if (!res.ok) {
            const errorData = await res.json();
            throw new Error(errorData.message || "Failed to fetch project");
          }
          const data = await res.json();
          const project = data.project;
          setFormData({
            title: project.title || "",
            description: project.description || "",
            category: project.category || "",
            status: project.status || "Draft",
            startDate: project.startDate ? new Date(project.startDate).toISOString().split("T")[0] : "",
            preferredAge: project.preferredAge ? String(project.preferredAge) : "",
            preferredGender: project.preferredGender || "",
            preferredEducation: project.preferredEducation || "",
            preferredOccupation: project.preferredOccupation || "",
            preferredLanguages: Array.isArray(project.preferredLanguages) ? project.preferredLanguages : [],
            preferredLocation: project.preferredLocation || "",
            preferredCountry: project.preferredCountry || "",
            youtubeLink: project.youtubeLink || "",
            isActive: project.isActive ?? false,
            isCompleted: project.isCompleted ?? false,
          });
        } catch (error: any) {
          console.error("Error fetching project:", error.message);
          setFormErrors({ title: error.message || "Error fetching project" });
          message.error(error.message || "Error fetching project");
        } finally {
          setLoading(false);
        }
      };
      fetchProject();
    } else {
      setLoading(false);
    }
  }, [searchParams, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSelectChange = (name: string, value: string | string[]) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleCheckboxChange = (e: CheckboxChangeEvent) => {
    const { name, checked } = e.target;
    if (name) {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const errors: FormErrors = {};
    if (!formData.title) errors.title = "Please enter the project title";
    if (!formData.description) errors.description = "Please enter the project description";
    if (!formData.category) errors.category = "Please select a category";
    if (!formData.status) errors.status = "Please select a status";
    if (formData.isActive && formData.isCompleted) {
      errors.isCompleted = "A project cannot be both active and completed";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const onFinish = async () => {
    if (!validateForm()) {
      message.error("Please fill in all required fields correctly");
      return;
    }

    setLoading(true);
    setFormErrors({});

    try {
      const data = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        status: formData.status,
        startDate: formData.startDate || undefined,
        preferredAge: formData.preferredAge ? Number(formData.preferredAge.match(/\d+/)?.[0]) : undefined,
        preferredGender: formData.preferredGender || undefined,
        preferredEducation: formData.preferredEducation || undefined,
        preferredOccupation: formData.preferredOccupation || undefined,
        preferredLanguages: formData.preferredLanguages.length > 0 ? formData.preferredLanguages : undefined,
        preferredLocation: formData.preferredLocation || undefined,
        preferredCountry: formData.preferredCountry || undefined,
        youtubeLink: formData.youtubeLink || undefined,
        isActive: formData.isActive,
        isCompleted: formData.isCompleted,
      };

      console.log("Submitting data:", data);

      const id = searchParams.get("id");
      const url = id ? `/api/projects/${id}` : "/api/projects";
      const method = id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      const result = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          message.error("Unauthorized: Please log in again");
          setFormErrors({ title: "Unauthorized: Please log in again" });
          setTimeout(() => router.push("/joinus"), 1000);
          return;
        }
        if (result.errors) {
          const newErrors: FormErrors = {};
          Object.keys(result.errors).forEach((field) => {
            newErrors[field as keyof FormErrors] = result.errors[field];
          });
          setFormErrors(newErrors);
          message.error(Object.values(result.errors).join(", "));
        }
        throw new Error(result.message || "Failed to save project");
      }
      message.success(id ? "Project updated successfully!" : "Project added successfully!");
      router.push("/admin/project");
    } catch (error: any) {
      console.error("Form submission error:", error);
      setFormErrors({ title: error.message || "Failed to save project" });
      message.error(error.message || "Failed to save project");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full">
        <div className="mt-[110px] p-4 sm:p-6 flex items-center justify-center">
          <div className="text-sm text-gray-800">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <motion.section
      className="relative max-w-6xl mx-auto px-4 py-[80px]"
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.1 } },
      }}
    >
      <motion.h2
        className="text-2xl font-bold text-gray-800 mb-6"
        variants={fadeInUp}
        custom={0}
      >
        {searchParams.get("id") ? "Edit Project" : "Add Project"}
      </motion.h2>
      <motion.form
        onSubmit={(e) => {
          e.preventDefault();
          onFinish();
        }}
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
        variants={fadeInUp}
      >
        {[
          { label: "Title", name: "title", type: "text", required: true },
          { label: "Description", name: "description", type: "textarea", required: true },
          { label: "Start Date", name: "startDate", type: "date" },
          { label: "Preferred Education", name: "preferredEducation", type: "text" },
          { label: "Preferred Occupation", name: "preferredOccupation", type: "text" },
          { label: "Preferred Location", name: "preferredLocation", type: "text" },
          { label: "Preferred Country", name: "preferredCountry", type: "text" },
          { label: "YouTube Link", name: "youtubeLink", type: "text" },
        ].map((field, i) => (
          <motion.div key={field.name} custom={i + 1} variants={fadeInUp}>
            <label htmlFor={field.name} className="block text-sm font-medium text-gray-700 mb-2">
              {field.label}
              {field.required && <span className="text-red-600">*</span>}
            </label>
            {field.type === "textarea" ? (
              <TextArea
                id={field.name}
                name={field.name}
                value={formData[field.name as keyof ProjectFormData] as string}
                onChange={handleChange}
                placeholder={field.label}
                className={`w-full p-3 rounded-lg border ${
                  formErrors[field.name] ? "!border-rose-800" : "border-gray-300"
                }`}
                rows={4}
                disabled={loading}
              />
            ) : (
              <Input
                id={field.name}
                type={field.type}
                name={field.name}
                value={formData[field.name as keyof ProjectFormData] as string}
                onChange={handleChange}
                placeholder={field.label}
                className={`w-full p-3 rounded-lg border ${
                  formErrors[field.name] ? "!border-rose-800" : "border-gray-300"
                }`}
                disabled={loading}
              />
            )}
            {formErrors[field.name] && (
              <p className="text-rose-800 text-sm mt-1">{formErrors[field.name]}</p>
            )}
          </motion.div>
        ))}

        <motion.div custom={9} variants={fadeInUp}>
          <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
            Category<span className="text-red-600">*</span>
          </label>
          <Select
            id="category"
            value={formData.category}
            onChange={(value) => handleSelectChange("category", value)}
            className={`w-full ${formErrors.category ? "!border-rose-800" : ""}`}
            placeholder="Select Category"
            disabled={loading}
          >
            <Option value="">Select</Option>
            {linkedinIndustries.map((industry: any, index: number) => (
              <Option
                key={index}
                value={typeof industry === "string" ? industry : industry.value || industry.name}
              >
                {typeof industry === "string" ? industry : industry.label || industry.name}
              </Option>
            ))}
          </Select>
          {formErrors.category && (
            <p className="text-rose-800 text-sm mt-1">{formErrors.category}</p>
          )}
        </motion.div>

        <motion.div custom={10} variants={fadeInUp}>
          <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
            Status<span className="text-red-600">*</span>
          </label>
          <Select
            id="status"
            value={formData.status}
            onChange={(value) => handleSelectChange("status", value)}
            className={`w-full ${formErrors.status ? "!border-rose-800" : ""}`}
            placeholder="Select Status"
            disabled={loading}
          >
            <Option value="">Select</Option>
            <Option value="Published">Published</Option>
            <Option value="Draft">Draft</Option>
          </Select>
          {formErrors.status && (
            <p className="text-rose-800 text-sm mt-1">{formErrors.status}</p>
          )}
        </motion.div>

        <motion.div custom={11} variants={fadeInUp}>
          <label htmlFor="preferredAge" className="block text-sm font-medium text-gray-700 mb-2">
            Preferred Age
          </label>
          <Select
            id="preferredAge"
            value={formData.preferredAge}
            onChange={(value) => handleSelectChange("preferredAge", value)}
            className={`w-full ${formErrors.preferredAge ? "!border-rose-800" : ""}`}
            placeholder="Select Age Range"
            disabled={loading}
            allowClear
          >
            <Option value="">Select</Option>
            <Option value="18 - 22 Years">18 - 22 Years</Option>
            <Option value="23 - 27 Years">23 - 27 Years</Option>
            <Option value="28 - 32 Years">28 - 32 Years</Option>
            <Option value="33 - 37 Years">33 - 37 Years</Option>
            <Option value="38+ Years">38+ Years</Option>
          </Select>
          {formErrors.preferredAge && (
            <p className="text-rose-800 text-sm mt-1">{formErrors.preferredAge}</p>
          )}
        </motion.div>

        <motion.div custom={12} variants={fadeInUp}>
          <label htmlFor="preferredGender" className="block text-sm font-medium text-gray-700 mb-2">
            Preferred Gender
          </label>
          <Select
            id="preferredGender"
            value={formData.preferredGender}
            onChange={(value) => handleSelectChange("preferredGender", value)}
            className={`w-full ${formErrors.preferredGender ? "!border-rose-800" : ""}`}
            placeholder="Select Gender"
            disabled={loading}
            allowClear
          >
            <Option value="">Select</Option>
            <Option value="Male">Male</Option>
            <Option value="Female">Female</Option>
            <Option value="Other">Other</Option>
          </Select>
          {formErrors.preferredGender && (
            <p className="text-rose-800 text-sm mt-1">{formErrors.preferredGender}</p>
          )}
        </motion.div>

        <motion.div custom={13} variants={fadeInUp}>
          <label htmlFor="preferredLanguages" className="block text-sm font-medium text-gray-700 mb-2">
            Preferred Languages
          </label>
          <Select
            id="preferredLanguages"
            mode="multiple"
            value={formData.preferredLanguages}
            onChange={(value) => handleSelectChange("preferredLanguages", value)}
            className={`w-full ${formErrors.preferredLanguages ? "!border-rose-800" : ""}`}
            placeholder="Select Languages"
            disabled={loading}
          >
            <Option value="English">English</Option>
            <Option value="Hindi">Hindi</Option>
            <Option value="Spanish">Spanish</Option>
            <Option value="French">French</Option>
          </Select>
          {formErrors.preferredLanguages && (
            <p className="text-rose-800 text-sm mt-1">{formErrors.preferredLanguages}</p>
          )}
        </motion.div>

        <motion.div custom={14} variants={fadeInUp} className="md:col-span-2">
          <h3 className="text-lg font-medium text-gray-700 mb-2">Project Status</h3>
          <div className="flex flex-col space-y-4">
            <Checkbox
              id="isActive"
              name="isActive"
              checked={formData.isActive}
              onChange={handleCheckboxChange}
              disabled={formData.isCompleted || loading}
            >
              Is Project Active
            </Checkbox>
            <Checkbox
              id="isCompleted"
              name="isCompleted"
              checked={formData.isCompleted}
              onChange={handleCheckboxChange}
              disabled={loading}
            >
              Is Project Completed
            </Checkbox>
            {formErrors.isActive && (
              <p className="text-rose-800 text-sm mt-1">{formErrors.isActive}</p>
            )}
            {formErrors.isCompleted && (
              <p className="text-rose-800 text-sm mt-1">{formErrors.isCompleted}</p>
            )}
          </div>
        </motion.div>

        <motion.div custom={15} variants={fadeInUp} className="md:col-span-2 mt-4 flex justify-center">
          <Button
            type="primary"
            htmlType="submit"
            className="w-full md:w-auto"
            loading={loading}
            disabled={loading}
          >
            {searchParams.get("id") ? "Update Project" : "Add Project"}
          </Button>
        </motion.div>
      </motion.form>
    </motion.section>
  );
}