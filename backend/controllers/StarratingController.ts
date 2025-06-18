// import { Request, Response } from "express";
// import Question from "../models/Question";

// export const SubmitRating = async (req: Request, res: Response): Promise<void> => {
//   try {
//     const { surveyId, rating, comment, name, email, category, userId } = req.body;

//     console.log("Received request body:", req.body); // Debug log

//     // Validate input
//     if (!surveyId || rating == null || !name || !email) {
//       console.log("Validation failed:", { surveyId, rating, name, email });
//       res.status(400).json({ message: "Missing required fields." });
//       return;
//     }
//     if (rating < 0 || rating > 5) {
//       console.log("Rating validation failed:", rating);
//       res.status(400).json({ message: "Rating must be between 0 and 5." });
//       return;
//     }
//     if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
//       console.log("Email validation failed:", email);
//       res.status(400).json({ message: "Please enter a valid email address." });
//       return;
//     }

//     // Save to database
//     const newRatingQuestion = new Question({
//       questionId: `${surveyId}-rating-${Date.now()}`,
//       text: `Rating for ${category || "survey"}`,
//       type: "rating",
//       rating,
//       comment: comment || null,
//       name: name || null,
//       email: email || null,
//       category: category || null,
//       userId: userId || null,
//       surveyId,
//     });

//     await newRatingQuestion.save();
//     console.log("Rating saved successfully:", newRatingQuestion._id);

//     res.status(200).json({ message: "Rating submitted successfully.", data: newRatingQuestion });
//   } catch (error) {
//     console.error("Error submitting rating:", error); // Detailed error
//     if (error instanceof Error) {
//       res.status(500).json({ message: "Internal Server Error", error: error.message });
//     } else {
//       res.status(500).json({ message: "Internal Server Error", error: "Unknown error" });
//     }
//   }
// };