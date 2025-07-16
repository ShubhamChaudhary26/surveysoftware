"use client";
import { linkedinIndustries } from "@/src/components/Constant/Industries";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, Save, Send } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { BlogFormData, BlogStatus } from "@/schema/blog";
import Image from "next/image";
import dynamic from "next/dynamic";

// Dynamically import React-Quill to avoid SSR issues
const ReactQuill = dynamic(() => import("react-quill"), { ssr: false });
import "react-quill/dist/quill.snow.css"; // Import Quill styles

// Sort linkedinIndustries: alphabetically, with "Other" at the end
const sortedIndustries = linkedinIndustries.sort((a, b) => {
  if (a === "Other") return 1;
  if (b === "Other") return -1;
  return a.localeCompare(b);
});

const vehicleCategories = [
  "Buses",
  "Cars/SUVs",
  "Earthmoving Vehicle",
  "Motorcycle/Scooter",
  "Pickups",
  "Tractor",
  "Trailer",
  "Truck",
  "3 Wheeler",
  "Others",
].sort((a, b) => {
  if (a === "Others") return 1;
  if (b === "Others") return -1;
  return a.localeCompare(b);
});

export default function AdminAddBlogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const blogId = searchParams.get("id");
  const [formData, setFormData] = useState<BlogFormData>({
    title: "",
    slug: "",
    category: "",
    industry: "",
    content: "",
    status: "Draft",
    featuredImage: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [customIndustry, setCustomIndustry] = useState<string>("");
  const [customCategory, setCustomCategory] = useState<string>("");
  const [isCustomIndustrySelected, setIsCustomIndustrySelected] =
    useState<boolean>(false);
  const [isCustomCategorySelected, setIsCustomCategorySelected] =
    useState<boolean>(false);

  // Quill toolbar configuration
  const quillModules = {
    toolbar: [
      [{ header: [1, 2, 3, false] }], // H1, H2, H3
      ["bold", "italic", "underline", "strike"], // Bold, italic, etc.
      [{ list: "ordered" }, { list: "bullet" }], // Ordered and bullet lists
      ["link"], // Links
      ["clean"], // Remove formatting
    ],
  };

  useEffect(() => {
    if (blogId) {
      const fetchBlog = async () => {
        try {
          setIsLoading(true);
          const response = await fetch(`/api/blogs/${blogId}`);
          const text = await response.text();
          if (response.ok) {
            const data = JSON.parse(text);
            const fetchedIndustry = data.blog.industry || "";
            const fetchedCategory = data.blog.category || "";
            setFormData({
              title: data.blog.title || "",
              slug: data.blog.slug || "",
              category: fetchedCategory,
              industry: fetchedIndustry,
              content: data.blog.content || "",
              status: data.blog.status || "Draft",
              featuredImage: data.blog.featuredImage || "",
            });
            setImagePreview(data.blog.featuredImage || null);
            if (
              fetchedIndustry &&
              !linkedinIndustries.includes(fetchedIndustry)
            ) {
              setCustomIndustry(fetchedIndustry);
              setIsCustomIndustrySelected(true);
            } else {
              setCustomIndustry("");
              setIsCustomIndustrySelected(fetchedIndustry === "Other");
            }
            if (
              fetchedIndustry === "Automotive" &&
              fetchedCategory &&
              !vehicleCategories.includes(fetchedCategory)
            ) {
              setCustomCategory(fetchedCategory);
              setIsCustomCategorySelected(true);
            } else {
              setCustomCategory("");
              setIsCustomCategorySelected(
                fetchedCategory === "Others" && fetchedIndustry === "Automotive"
              );
            }
          } else {
            const errorData = JSON.parse(text);
            alert(
              `Failed to fetch blog: ${errorData.message || "Unknown error"}`
            );
          }
        } catch (error: any) {
          console.error("Fetch blog error:", error.message);
          alert(`Error fetching blog: ${error.message}`);
        } finally {
          setIsLoading(false);
        }
      };
      fetchBlog();
    }
  }, [blogId]);

  useEffect(() => {
    if (formData.title && !blogId) {
      const generatedSlug = formData.title
        .toLowerCase()
        .replace(/[^a-z0-9 -]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
      setFormData((prev) => ({ ...prev, slug: generatedSlug }));
    }
  }, [formData.title, blogId]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id]: value,
      ...(id === "industry" ? { category: "", customCategory: "" } : {}),
      ...(id === "category" && value !== "Others" ? { category: value } : {}),
    }));
    if (id === "industry") {
      setIsCustomIndustrySelected(value === "Other");
      if (value !== "Other") {
        setCustomIndustry("");
      }
    }
    if (id === "category") {
      setIsCustomCategorySelected(value === "Others");
      if (value !== "Others") {
        setCustomCategory("");
      }
    }
    if (formErrors[id]) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[id];
        return newErrors;
      });
    }
  };

  const handleCustomIndustryChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value;
    setCustomIndustry(value);
    setFormData((prev) => ({ ...prev, industry: value || "Other" }));
    if (formErrors.industry) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.industry;
        return newErrors;
      });
    }
  };

  const handleCustomCategoryChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value;
    setCustomCategory(value);
    setFormData((prev) => ({ ...prev, category: value || "Others" }));
    if (formErrors.category) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.category;
        return newErrors;
      });
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
     
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      
      setImageFile(null);
      setImagePreview(null);
    }
  };

  const handleContentChange = (value: string) => {
    setFormData((prev) => ({ ...prev, content: value }));
    if (formErrors.content) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.content;
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent, submitStatus: BlogStatus) => {
    e.preventDefault();
    setIsLoading(true);

    const dataToValidate: BlogFormData = { ...formData, status: submitStatus };
    const newErrors: Record<string, string> = {};

    if (!dataToValidate.title.trim()) {
      newErrors.title = "Title is required.";
    } else if (dataToValidate.title.trim().length > 100) {
      newErrors.title = "Title cannot exceed 100 characters.";
    }

    if (!dataToValidate.slug.trim()) {
      newErrors.slug = "Slug is required.";
    }

    if (!dataToValidate.industry.trim()) {
      newErrors.industry = "Industry is required.";
    }

    if (
      dataToValidate.industry === "Automotive" &&
      !dataToValidate.category.trim()
    ) {
      newErrors.category = "Category is required for Automotive industry.";
    }

    if (!dataToValidate.content.trim()) {
      newErrors.content = "Content is required.";
    } else if (
      dataToValidate.content.replace(/<[^>]+>/g, "").trim().length < 10
    ) {
      newErrors.content = "Content must be at least 10 characters long.";
    }

    setFormErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      alert("Please correct the form errors before submitting.");
      setIsLoading(false);
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("title", dataToValidate.title);
      formDataToSend.append("slug", dataToValidate.slug);
      formDataToSend.append("category", dataToValidate.category);
      formDataToSend.append("industry", dataToValidate.industry);
      formDataToSend.append("content", dataToValidate.content);
      formDataToSend.append("status", dataToValidate.status);

      if (imageFile) {
        console.log(
          "Appending file to FormData:",
          imageFile.name,
          imageFile.type,
          imageFile.size
        );
        formDataToSend.append("featuredImage", imageFile);
      } else if (dataToValidate.featuredImage) {
        console.log(
          "Appending existing featuredImage URL:",
          dataToValidate.featuredImage
        );
        formDataToSend.append("featuredImage", dataToValidate.featuredImage);
      }

      for (const [key, value] of formDataToSend.entries()) {
        console.log(
          `FormData entry: ${key}=${
            typeof value === "string" ? value : "[File]"
          }`
        );
      }

      const response = await fetch(
        blogId ? `/api/blogs/${blogId}` : "/api/blogs",
        {
          method: blogId ? "PUT" : "POST",
          body: formDataToSend,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save blog post");
      }

      alert(`Blog post ${blogId ? "updated" : "saved"} as ${submitStatus}!`);
      router.push("/admin");
    } catch (error: any) {
      console.error("Frontend submission error:", error.message);
      alert(
        `Failed to ${blogId ? "update" : "save"} blog post: ${error.message}`
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-4 md:p-8 bg-white rounded-lg shadow-sm max-w-4xl mx-auto"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b pb-4">
        <h2 className="text-2xl font-bold text-gray-800 mb-3 sm:mb-0">
          {blogId ? "Edit Blog Post" : "Add New Blog Post"}
        </h2>
        <Link
          href="/admin"
          className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors duration-200 text-sm font-medium"
        >
          <ChevronLeft size={16} className="mr-2" /> Back to Dashboard
        </Link>
      </div>

      {isLoading && (
        <div className="p-4 text-center text-gray-500">Loading...</div>
      )}

      <form
        onSubmit={(e) => handleSubmit(e, formData.status)}
        encType="multipart/form-data"
        className="space-y-6"
      >
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            className={`w-full p-3 border ${
              formErrors.title ? "border-red-500" : "border-gray-300"
            } rounded-lg shadow-sm outline-none focus:ring-blue-500 focus:border-blue-500 text-base`}
            value={formData.title}
            onChange={handleChange}
            required
            placeholder="Enter blog post title"
            disabled={isLoading}
          />
          {formErrors.title && (
            <p className="text-red-500 text-xs mt-1">{formErrors.title}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="slug"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Slug <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="slug"
            name="slug"
            className={`w-full p-3 border ${
              formErrors.slug ? "border-red-500" : "border-gray-300"
            } rounded-lg shadow-sm outline-none focus:ring-blue-500 focus:border-blue-500 text-base ${
              blogId ? "" : "bg-gray-50 text-gray-600 cursor-not-allowed"
            }`}
            value={formData.slug}
            onChange={handleChange}
            placeholder="e.g., my-awesome-blog-post-title"
            disabled={isLoading || !blogId}
          />
          {formErrors.slug && (
            <p className="text-red-500 text-xs mt-1">{formErrors.slug}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="industry"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Industry <span className="text-red-500">*</span>
          </label>
          <select
            id="industry"
            name="industry"
            className={`w-full p-3 border ${
              formErrors.industry ? "border-red-500" : "border-gray-300"
            } rounded-lg shadow-sm outline-none focus:ring-blue-500 text-base appearance-none bg-white pr-8`}
            value={isCustomIndustrySelected ? "Other" : formData.industry}
            onChange={handleChange}
            disabled={isLoading}
          >
            <option value="" disabled>
              Select an industry
            </option>
            {sortedIndustries.map((industry) => (
              <option key={industry} value={industry}>
                {industry}
              </option>
            ))}
          </select>
          {isCustomIndustrySelected && (
            <input
              type="text"
              id="customIndustry"
              name="customIndustry"
              className={`w-full p-3 border ${
                formErrors.industry ? "border-red-500" : "border-gray-300"
              } rounded-lg shadow-sm outline-none focus:ring-blue-500 focus:border-blue-500 text-base mt-2`}
              value={customIndustry}
              onChange={handleCustomIndustryChange}
              placeholder="Enter custom industry"
              disabled={isLoading}
            />
          )}
          {formErrors.industry && (
            <p className="text-red-500 text-xs mt-1">{formErrors.industry}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="category"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Category{" "}
            {formData.industry === "Automotive" && (
              <span className="text-red-500">*</span>
            )}
          </label>
          {formData.industry === "Automotive" ? (
            <>
              <select
                id="category"
                name="category"
                className={`w-full p-3 border ${
                  formErrors.category ? "border-red-500" : "border-gray-300"
                } rounded-lg shadow-sm outline-none focus:ring-blue-500 text-base appearance-none bg-white pr-8`}
                value={isCustomCategorySelected ? "Others" : formData.category}
                onChange={handleChange}
                disabled={isLoading}
              >
                <option value="" disabled>
                  Select a category
                </option>
                {vehicleCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {isCustomCategorySelected && (
                <input
                  type="text"
                  id="customCategory"
                  name="customCategory"
                  className={`w-full p-3 border ${
                    formErrors.category ? "border-red-500" : "border-gray-300"
                  } rounded-lg shadow-sm outline-none focus:ring-blue-500 focus:border-blue-500 text-base mt-2`}
                  value={customCategory}
                  onChange={handleCustomCategoryChange}
                  placeholder="Enter custom category"
                  disabled={isLoading}
                />
              )}
            </>
          ) : (
            <input
              type="text"
              id="category"
              name="category"
              className={`w-full p-3 border ${
                formErrors.category ? "border-red-500" : "border-gray-300"
              } rounded-lg shadow-sm outline-none focus:ring-blue-500 focus:border-blue-500 text-base`}
              value={formData.category}
              onChange={handleChange}
              placeholder="Others"
              disabled={isLoading || !formData.industry}
            />
          )}
          {formErrors.category && (
            <p className="text-red-500 text-xs mt-1">{formErrors.category}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="featuredImage"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Featured Image
          </label>
          <input
            type="file"
            id="featuredImage"
            name="featuredImage"
            accept="image/jpeg,image/png"
            className="w-full p-3 border border-gray-300 rounded-lg shadow-sm outline-none focus:ring-blue-500 focus:border-blue-500 text-base"
            onChange={handleImageChange}
            disabled={isLoading}
          />
          {imagePreview && (
            <div className="mt-4 relative h-48 w-full">
              <Image
                src={imagePreview}
                alt="Preview"
                fill
                className="object-cover rounded-lg"
              />
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="content"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Content <span className="text-red-500">*</span>
          </label>
          <ReactQuill
            id="content"
            value={formData.content}
            onChange={handleContentChange}
            modules={quillModules}
            placeholder="Start writing your blog post here..."
            className={`border ${
              formErrors.content ? "border-red-500" : "border-gray-300"
            } rounded-lg shadow-sm`}
            readOnly={isLoading}
          />
          {formErrors.content && (
            <p className="text-red-500 text-xs mt-1">{formErrors.content}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="status"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            className="w-full p-3 border border-gray-300 rounded-lg shadow-sm outline-none focus:ring-blue-500 text-base appearance-none bg-white pr-8"
            value={formData.status}
            onChange={handleChange}
            disabled={isLoading}
          >
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
          </select>
        </div>

        <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center px-6 py-3 bg-white text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors duration-200 text-base font-medium"
            onClick={(e) => handleSubmit(e, "Draft")}
            disabled={isLoading}
          >
            <Save size={18} className="mr-2" /> Save Draft
          </motion.button>
          <motion.button
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200 text-base font-medium"
            onClick={(e) => handleSubmit(e, "Published")}
            disabled={isLoading}
          >
            <Send size={18} className="mr-2" /> Publish Post
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
}