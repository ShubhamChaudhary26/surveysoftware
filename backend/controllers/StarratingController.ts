import { Request, Response } from "express";

export const SubmitRating = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { surveyId, rating, comment, name, email, category, userId } = req.body;

    // Simulate database save (or add your DB logic here)
    console.log("Received rating data:", {
      surveyId,
      rating,
      comment,
      name,
      email,
      category,
      userId,
    });

    return res.status(200).json({ message: "Rating submitted successfully." });
  } catch (error) {
    console.error("Error submitting rating:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
