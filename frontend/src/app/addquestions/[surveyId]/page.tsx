'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AddQuestionsPage({ params }: { params: { surveyId: string } }) {
  const router = useRouter();
  const { surveyId } = params;

  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState('ShortAnswer');
  const [isRequired, setIsRequired] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const res = await fetch(`http://localhost:5000/api/questions/${surveyId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: questionText,
          type: questionType,
          required: isRequired,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage('✅ Question added!');
        setQuestionText('');
        setQuestionType('ShortAnswer');
        setIsRequired(false);
      } else {
        setMessage(`❌ ${data.message}`);
      }
    } catch (err) {
      setMessage('❌ Something went wrong.');
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Add Questions to Survey</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-medium">Question Text</label>
          <input
            type="text"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            className="w-full p-2 border rounded"
            required
          />
        </div>

        <div>
          <label className="block font-medium">Question Type</label>
          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value)}
            className="w-full p-2 border rounded"
          >
            <option value="ShortAnswer">Short Answer</option>
            <option value="LongAnswer">Long Answer</option>
            <option value="MultipleChoiceOne">Multiple Choice (One)</option>
            <option value="MultipleChoiceMany">Multiple Choice (Many)</option>
          </select>
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            checked={isRequired}
            onChange={(e) => setIsRequired(e.target.checked)}
            className="mr-2"
          />
          <label>Required?</label>
        </div>

        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Add Question
        </button>

        {message && <p className="mt-2 text-sm">{message}</p>}
      </form>
    </div>
  );
}
