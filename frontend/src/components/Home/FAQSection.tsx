// src/app/component/FAQSection.tsx
'use client';

import { useState } from 'react';

const faqs = [
  {
    question: 'What is Zoho Survey?',
    answer: 'Zoho Survey is a versatile, free online tool for creating and managing surveys, quizzes, polls, and feedback forms. Whether you need customer feedback, psychometric tests, candidate assessments, or insights on employee and product experience, Zoho Survey has you covered. ',
  },
  {
    question: 'What are the pricing options for Zoho Survey?',
    answer: 'Zoho Survey offers various pricing plans, including a free version with basic features. Paid plans provide access to advanced functionalities, higher response limits, and more customization options. You can find detailed information on our pricing page.',
  },
  {
    question: 'Is there a free version of Zoho Survey?',
    answer: 'Yes, Zoho Survey offers a free version that allows you to create unlimited surveys with up to 10 questions and 100 responses per survey. It\'s a great way to start collecting feedback. Paid plans unlock additional features and higher limits.',
  },
  {
    question: 'Can I migrate from another survey tool to Zoho Survey?',
    answer: 'Yes, Zoho Survey provides tools and support to help you migrate your existing surveys and data from other platforms. Our team can assist you through the process to ensure a smooth transition without losing your valuable information.',
  },
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0); // Start with the first one open

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    // Reduced vertical padding from py-20 to py-16
    <section className="bg-[var(--secondary-color)]  py-16 px-4 md:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 md:gap-16">
        {/* Left Column: Heading */}
        <div className="lg:pr-12">
          {/* Using !text-background instead of 'Dark' class because your :root vars define text-color for 'Dark' directly */}
          {/* !text-background is more explicit for white text when bg is secondary */}
          <h2 className="h2 Dark !text-3xl md:!text-5xl lg:!text-6xl font-bold">
            Frequently asked <br /> questions
          </h2>
        </div>

        {/* Right Column: Accordion FAQs */}
        <div>
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-secondary border border-gray-700 rounded-lg overflow-hidden">
                <button
                  // Adjusted classes for clarity and ensuring text is white on dark background
                  className="w-full text-left p-6 flex justify-between items-center text-background transition-colors duration-200"
                  onClick={() => toggleFAQ(index)}
                  aria-expanded={openIndex === index}
                  aria-controls={`faq-answer-${index}`}
                >
                  <span className="font-semibold Dark p2 text-lg">{faq.question}</span>
                  <span>{openIndex === index ? '−' : '+'}</span>
                </button>
                {openIndex === index && (
                  <div id={`faq-answer-${index}`} className="p-6 pt-0 text-background/80 Dark p2 text-base leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}