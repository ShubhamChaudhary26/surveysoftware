// src/app/component/Home/SurveyFeaturesSection.tsx
'use client';

import { useState } from 'react';
import Image from 'next/image';

// Dummy data for tabs
const tabContent = [
  {
    id: 'create',
    buttonText: 'Create',
    heading: 'Design with Ease',
    description1: 'Intuitive drag-and-drop interface helps you build surveys quickly.',
    imageSrc: '/images/create-survey.png', // Placeholder image path
    imageAlt: 'Create Survey Interface',
    description2: 'Pre-built templates and question types for any need.',
  },
  {
    id: 'customize',
    buttonText: 'Customize',
    heading: 'Personalize to Perfection',
    description1: 'Tailor your surveys with adjustable themes that align perfectly with your business aesthetics.',
    imageSrc: '/images/customize-survey.png', // Placeholder image path
    imageAlt: 'Survey Customization Options',
    description2: 'Translate your surveys into multiple languages to connect with a diverse audience globally.',
  },
  {
    id: 'brand',
    buttonText: 'Brand',
    heading: 'Brand Your Surveys',
    description1: 'Incorporate your brand logo, colors, and fonts for a consistent look and feel.',
    imageSrc: '/images/brand-survey.png', // Placeholder image path
    imageAlt: 'Survey Branding Options',
    description2: 'Create custom thank-you pages and redirects to reinforce your brand messaging.',
  },
  {
    id: 'reach',
    buttonText: 'Reach',
    heading: 'Distribute Widely',
    description1: 'Share surveys via email, social media, web links, or embed them on your website.',
    imageSrc: '/images/reach-survey.png', // Placeholder image path
    imageAlt: 'Survey Distribution Channels',
    description2: 'Integrate with popular platforms to expand your reach and collect more responses.',
  },
  {
    id: 'collect',
    buttonText: 'Collect',
    heading: 'Gather Responses Efficiently',
    description1: 'Collect data in real-time with automatic saving and secure storage.',
    imageSrc: '/images/collect-survey.png', // Placeholder image path
    imageAlt: 'Data Collection Dashboard',
    description2: 'Offline data collection capabilities for fieldwork and remote areas.',
  },
  {
    id: 'analyse',
    buttonText: 'Analyse',
    heading: 'Gain Actionable Insights',
    description1: 'Powerful analytics tools to visualize data, identify trends, and make informed decisions.',
    imageSrc: '/images/analyse-survey.png', // Placeholder image path
    imageAlt: 'Survey Analytics Dashboard',
    description2: 'Export data in various formats for further analysis or reporting.',
  },
  {
    id: 'engage',
    buttonText: 'Engage',
    heading: 'Interact and Follow-up',
    description1: 'Automate follow-up actions based on survey responses, like sending personalized emails.',
    imageSrc: '/images/engage-survey.png', // Placeholder image path
    imageAlt: 'Survey Engagement Tools',
    description2: 'Segment respondents and create targeted campaigns for better engagement.',
  },
  {
    id: 'secure',
    buttonText: 'Secure',
    heading: 'Data Security & Compliance',
    description1: 'Ensure your data is protected with enterprise-grade security features and compliance certifications.',
    imageSrc: '/images/secure-survey.png', // Placeholder image path
    imageAlt: 'Data Security Features',
    description2: 'GDPR, CCPA, and other regulatory compliance support to meet global standards.',
  },
];

export default function SurveyFeaturesSection() {
  const [activeTab, setActiveTab] = useState('customize');
  const currentContent = tabContent.find((tab) => tab.id === activeTab);

  return (
    <section className="bg-background py-20 px-8 text-center">
      <h2 className="h2 text-secondary max-w-4xl mx-auto mb-16">
        The ultimate blueprint for <br /> online surveys
      </h2>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap justify-center gap-4 mb-16">
        {tabContent.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              px-6 py-3 rounded-md font-medium transition-colors duration-300
              ${activeTab === tab.id
                ? 'bg-primary text-secondary'
                : 'bg-background text-text border border-gray-300 hover:border-secondary'
              }
            `}
          >
            {tab.buttonText}
          </button>
        ))}
      </div>

      {/* Content Area */}
      {currentContent && (
        <div className="flex flex-col md:flex-row items-center justify-center gap-16 max-w-7xl mx-auto">
          {/* Left Side: Text Content */}
          <div className="md:w-1/2 text-left space-y-8">
            <h3 className="h3 text-secondary border-b-2 border-primary pb-2 inline-block">
              {currentContent.heading}
            </h3>
            <div className="space-y-6">
              <div>
                <h4 className="h4 text-text mb-1">
                  {currentContent.description1.split('.')[0]}.
                </h4>
                <p className="p2 text-text">
                  {currentContent.description1.split('.')[1] || ''}.
                </p>
              </div>
              <div>
                <h4 className="h4 text-text mb-1">
                  {currentContent.description2.split('.')[0]}.
                </h4>
                <p className="p2 text-text">
                  {currentContent.description2.split('.')[1] || ''}.
                </p>
              </div>
            </div>
          </div>

          {/* Right Side: Image */}
          <div className="md:w-1/2 flex justify-center">
            <div className="relative w-full max-w-[600px] h-[400px] md:h-[500px] bg-gray-100 rounded-lg shadow-lg overflow-hidden">
              <Image
                src={currentContent.imageSrc}
                alt={currentContent.imageAlt}
                fill
                style={{ objectFit: 'cover' }}
                className="rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}