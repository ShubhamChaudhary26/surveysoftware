'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';

interface Question {
  _id: string;
  text: string;
}

export default function LongAnswerForm() {
  const [text, setText] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ [key: string]: string }>({});
  const [answerInputs, setAnswerInputs] = useState<{ [key: string]: string }>({});

  const fetchQuestions = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/questions');
      setQuestions(res.data);
      setError(null);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setError('Failed to fetch questions. Is your backend running on http://localhost:5000?');
    }
  };

  const handleSubmit = async () => {
    if (text.trim() === '') return;
    try {
      await axios.post('http://localhost:5000/api/questions', { text });
      setText('');
      fetchQuestions();
    } catch (error) {
      console.error('Error adding question:', error);
      setError('Failed to add question.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await axios.delete(`http://localhost:5000/api/questions/${id}`);
      setAnswers((prev) => {
        const newAnswers = { ...prev };
        delete newAnswers[id];
        return newAnswers;
      });
      setAnswerInputs((prev) => {
        const newInputs = { ...prev };
        delete newInputs[id];
        return newInputs;
      });
      fetchQuestions();
    } catch (error) {
      console.error('Error deleting question:', error);
      setError('Failed to delete question.');
    }
  };

  const handleEditStart = (id: string, currentText: string) => {
    setEditingId(id);
    setEditText(currentText);
  };

  const handleEditSave = async (id: string) => {
    if (editText.trim() === '') return;
    try {
      await axios.put(`http://localhost:5000/api/questions/${id}`, { text: editText });
      setEditingId(null);
      setEditText('');
      fetchQuestions();
    } catch (error) {
      console.error('Error updating question:', error);
      setError('Failed to update question.');
    }
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleAnswerChange = (id: string, value: string) => {
    setAnswerInputs((prev) => ({ ...prev, [id]: value }));
  };

  const handleAnswerSubmit = (id: string) => {
    if (answerInputs[id]?.trim()) {
      setAnswers((prev) => ({ ...prev, [id]: answerInputs[id] }));
      setAnswerInputs((prev) => ({ ...prev, [id]: '' }));
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  return (
    <>
      <div className="p-4 w-[900px] bg-card border border-default rounded-lg shadow-sm">
        {/* Error Message */}
        {error && (
          <div className="text-red-500 text-size-body mb-2">
            {error}
          </div>
        )}

        {/* Debug Message */}
        <div className="text-primary text-size-body mb-5">
          Debug: {questions.length} questions loaded
        </div>

        {/* Header */}
        <h2 className="text-size-header text-primary mb-2">Mint Software testing</h2>

        {/* Textarea and Add Button */}
        <div className="flex items-start space-x-3">
          <div className="flex-1">
            <textarea
              className="w-full h-32 p-3 border border-default rounded-md bg-white text-primary text-size-body placeholder:text-secondary focus:outline-none resize-none"
              placeholder="Enter your long answer question"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
            />
            <div className="text-size-small text-secondary mt-1">
              {text.length}/2000
            </div>
          </div>
          <button
            onClick={handleSubmit}
            className="mt-1 px-4 py-2 bgblue text-white rounded-md transition-colors text-size-body"
          >
            Add Question
          </button>
        </div>
      </div>

      <ul className="space-y-4 mt-10">
        {questions.map((q, index) => (
          <li key={q._id} className="flex flex-col">
            {editingId === q._id ? (
              <div className="flex-1 flex flex-col space-y-2">
                <span className="text-primary text-size-body font-medium mb-5">
                  Question No {index + 1}
                </span>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="flex-1 p-2 border border-default rounded-md bg-white text-primary text-size-body focus:outline-none"
                  />
                  <button
                    onClick={() => handleEditSave(q._id)}
                    className="text-white bg-green-600 px-5 py-1 text-size-body"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleEditCancel}
                    className="text-white bg-red-600 px-5 py-1 text-size-body"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span className="text-primary text-size-body font-medium">
                  Question No {index + 1}
                </span>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="flex-1 p-2 text-primary text-size-body">
                    {q.text}
                  </span>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEditStart(q._id, q.text)}
                      className="icon-default icon-edit-hover"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDelete(q._id)}
                      className="icon-default icon-delete-hover"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5-4h4m-4 0a1 1 0 00-1 1v1h6V3a1 1 0 00-1-1h-4z"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
                {/* Answer Input Field */}
                <div className="mt-2 flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Enter your answer"
                    value={answerInputs[q._id] || ''}
                    onChange={(e) => handleAnswerChange(q._id, e.target.value)}
                    className="flex-1 p-2 border border-default rounded-md bg-white text-primary text-size-body focus:outline-none"
                  />
                  <button
                    onClick={() => handleAnswerSubmit(q._id)}
                    className="px-4 py-2 bgblue text-white rounded-md text-size-body"
                  >
                    Submit Answer
                  </button>
                </div>
                {/* Display Submitted Answer */}
                {answers[q._id] && (
                  <div className="mt-2 p-2 bg-gray-100 rounded-md text-primary text-size-body">
                    <span className="font-medium">Answer:</span> {answers[q._id]}
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}