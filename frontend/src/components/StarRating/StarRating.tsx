"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";

const StarRating: React.FC = () => {
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState<string>("");
  const [name, setName] = useState<string>(""); // New: Name input
  const [email, setEmail] = useState<string>(""); // New: Email input
  const [category, setCategory] = useState<string>(""); // New: Category dropdown
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string>("");

  // Get surveyId from URL parameters (App Router)
  const params = useParams();
  const surveyId = (params?.id as string) || "default-survey";

  // Emoji icons for ratings (1 = sad, 5 = happy)
  const ratingIcons = ["😞", "🙁", "😐", "🙂", "😊"];

  // Survey categories for dropdown
  const surveyCategories = [
    { value: "", label: "Select a category" },
    { value: "product", label: "Product Feedback" },
    { value: "service", label: "Customer Service" },
    { value: "website", label: "Website Experience" },
    { value: "other", label: "Other" },
  ];

  const handleRatingClick = (value: number) => {
    setRating(value);
  };

  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setComment(e.target.value);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCategory(e.target.value);
  };

 const handleSubmit = async () => {
  if (!rating) {
    setMessage("Please select a rating before submitting.");
    return;
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setMessage("Please enter a valid email address.");
    return;
  }

  setIsSubmitting(true);
  setMessage("");

  try {
    const response = await fetch("/api/rating/submit-rating", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        surveyId,
        rating,
        comment: comment.trim() || null,
        name: name.trim() || null,
        email: email.trim() || null,
        category: category || null,
        userId: "user-id-placeholder", // Replace with real user ID if available
      }),
    });

    const data = await response.json();

    if (response.ok) {
      setMessage("Rating and feedback submitted successfully!");
      setRating(null);
      setComment("");
      setName("");
      setEmail("");
      setCategory("");
    } else {
      setMessage(data?.message || "Failed to submit. Please try again.");
    }
  } catch (error) {
    console.error("Error submitting rating:", error);
    setMessage("Failed to submit. Please try again.");
  } finally {
    setIsSubmitting(false);
  }
};


  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-md mx-auto">
      <h3 className="text-lg font-bold text-primary mb-4">Rate Our Survey</h3>

      {/* Rating Section */}
      <div className="flex justify-center space-x-2 mb-4">
        {ratingIcons.map((icon, index) => {
          const value = index + 1;
          return (
            <button
              key={value}
              onClick={() => handleRatingClick(value)}
              onMouseEnter={() => setHoverRating(value)}
              onMouseLeave={() => setHoverRating(null)}
              className={`text-4xl transition-transform duration-200 ${
                (hoverRating || rating) && value <= (hoverRating || rating!)
                  ? "transform scale-125"
                  : "opacity-50"
              }`}
            >
              {icon}
            </button>
          );
        })}
      </div>
      <p className="text-center text-sm text-gray-600 mb-4">
        {rating
          ? `You selected: ${ratingIcons[rating - 1]} (${rating}/5)`
          : "Hover and click to select a rating"}
      </p>

      {/* Name Input */}
      <div className="mb-4">
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Name (Optional)
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={handleNameChange}
          placeholder="Enter your name"
          className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          maxLength={100}
        />
      </div>

      {/* Email Input */}
      <div className="mb-4">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Email (Optional)
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={handleEmailChange}
          placeholder="Enter your email"
          className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          maxLength={100}
        />
      </div>

      {/* Category Dropdown */}
      <div className="mb-4">
        <label
          htmlFor="category"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Survey Category (Optional)
        </label>
        <select
          id="category"
          value={category}
          onChange={handleCategoryChange}
          className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {surveyCategories.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Comment Textarea */}
      <div className="mb-4">
        <label
          htmlFor="comment"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Add a Comment (Optional)
        </label>
        <textarea
          id="comment"
          value={comment}
          onChange={handleCommentChange}
          placeholder="Share your feedback..."
          className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          rows={4}
          maxLength={500}
        />
      </div>

      {/* Submit Button */}
      <button
        onClick={handleSubmit}
        disabled={isSubmitting || !rating}
        className={`w-full py-2 px-4 rounded-md text-white ${
          isSubmitting || !rating
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-blue-500 hover:bg-blue-600"
        }`}
      >
        {isSubmitting ? "Submitting..." : "Submit Rating"}
      </button>

      {/* Message Display */}
      {message && (
        <p
          className={`mt-4 text-center ${
            message.includes("success") ? "text-green-600" : "text-red-600"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
};

export default StarRating;