'use client';

import Image from 'next/image';
import { useState, useEffect } from 'react';

const MainContent = () => {
  const [currentDateTime, setCurrentDateTime] = useState('');

  useEffect(() => {
    const updateDateTime = () => {
      const date = new Date();
      setCurrentDateTime(
        date.toLocaleString('en-US', {
          weekday: 'long',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Kolkata',
        }).replace(',', '')
      );
    };
    updateDateTime();
    // const interval = setInterval(updateDateTime, 60000);
    // return () => clearInterval(interval);
  }, []);

  return (
    <main className="container mx-auto px-4 py-6 mt-20">
      <div className="zw-template-inner">
        <div className="features-banner-wrap bg-light p-6 rounded-lg">
          <div className="content-wrap">
            <div className="features-banner-content text-center">
              <h1 className="h1">Create Surveys</h1>
              <p className="p1 text-secondary">Create your perfect survey in no time. It's easy when you have all the tools Zoho Survey provides.</p>
              <a className="b1 inline-block px-6 py-3" href="/survey/signup.html">
                Sign up now
              </a>
              <div className="survey-lev1-topbanner-illustration flex justify-center mt-4">
                <Image
                  src="/images/survey/create-surveys-header.png"
                  alt="Create Surveys"
                  width={635}
                  height={371}
                  className="object-contain"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="mt-6 space-y-8">
          {[
            {
              id: 'features-1',
              title: 'Question Types',
              description: 'With over 25 different question types to choose from, your participants’ answers will always be in the format you need.',
              link: '/survey/question-types.html',
              imgSrc: '/images/survey/question-type.png',
              imgWidth: 1130,
              imgHeight: 403,
            },
            {
              id: 'features-2',
              title: 'Drag-and-drop Questions',
              description: 'Get your survey out there in the shortest time possible. Our intuitive interface lets you quickly create questions, personalize settings, and publish the final result.',
              imgSrc: '/images/survey/drag-drop.gif',
              imgWidth: 1130,
              imgHeight: 560,
            },
            {
              id: 'features-3',
              title: 'In-mail Survey',
              description: 'Embed a question into your email and campaigns. A click from your respondent gets registered as a response.',
              link: '/survey/inline-email-survey.html',
              imgSrc: '/images/survey/in-mail-survey.png',
              imgWidth: 1130,
              imgHeight: 403,
            },
            {
              id: 'features-4',
              title: 'Scoring',
              description: 'Scoring offers a single metric to represent how things are going, with your respondents and with your business as a whole.',
              link: '/survey/scoring-survey-results.html',
              imgSrc: '/images/survey/score.png',
              imgWidth: 1130,
              imgHeight: 606,
            },
            {
              id: 'features-5',
              title: 'Skip Logic',
              description: 'Do away with the constraints of a traditional paper survey. Using question and page logic, you can set questions or pages to appear only after a specific answer is given.',
              imgSrc: '/images/survey/skiplogic.gif',
              imgWidth: 1130,
              imgHeight: 567,
            },
            {
              id: 'features-6',
              title: '200+ Templates',
              description: 'Find templates for frequently used survey types, fine-tuned by experts. They span a range of verticals and can give you a head-start on creating your perfect survey.',
              imgSrc: false,
            },
            {
              id: 'features-7',
              title: 'Multi-lingual Surveys',
              description: 'What if your audience speaks a different language than you do? With Zoho Survey, you can have your survey translated and edited in over 30 different languages.',
              link: '/translate-survey.html',
              imgSrc: '/images/survey/multi-language.png',
              imgWidth: 545,
              imgHeight: 319,
              reverse: true,
            },
            {
              id: 'features-8',
              title: 'Custom Variables',
              description: 'Pass on any additional information you need with custom variables. Whether it’s an email address or a customer’s unique identification number, it won’t require any action from your respondents.',
              imgSrc: '/images/survey/custom.png',
              imgWidth: 1130,
              imgHeight: 700,
            },
          ].map((feature) => (
            <div key={feature.id} className="features-item bg-card border-default border rounded-lg p-6">
              <div
                className={`content-wrap flex flex-col ${
                  feature.reverse ? 'md:flex-row-reverse' : 'md:flex-row'
                } items-center`}
              >
                <div className="cont-part w-full md:w-1/2 p-4">
                  <h2 className="h2">{feature.title}</h2>
                  <p className="p2 text-secondary">{feature.description}</p>
                  {feature.link && (
                    <a className="text-primary hover:underline" href={feature.link}>
                      Learn More
                    </a>
                  )}
                </div>
                {/* {feature.imgSrc && (
                  <div className="image-part w-full md:w-1/2 p-4">
                    <Image
                      src={feature.imgSrc}
                      alt={feature.title}
                      width={feature.imgWidth}
                      height={feature.imgHeight}
                      className="object-contain"
                    />
                  </div>
                )} */}
                {feature.id === 'features-6' && (
                  <div className="image-part w-full md:w-1/2 p-4">
                    <div className="ztemplate-slick grid grid-cols-3 gap-4">
                      {[
                        { src: '/images/survey/survey-customerfeedback.jpeg', alt: 'Customer satisfaction', text: 'Customer Feedback' },
                        { src: '/images/survey/survey-marketingsurvey.jpeg', alt: 'Marketing', text: 'Marketing' },
                        { src: '/images/survey/survey-hr.jpeg', alt: 'Human Resources', text: 'Human Resources' },
                        { src: '/images/survey/survey-education.jpeg', alt: 'Education', text: 'Education' },
                        { src: '/images/survey/survey-event.jpeg', alt: 'Events', text: 'Events' },
                        { src: '/images/survey/survey-health.jpeg', alt: 'Healthcare', text: 'Healthcare' },
                        { src: '/images/survey/survey-business.jpeg', alt: 'Business', text: 'Business' },
                        { src: '/images/survey/survey-nonprofit.jpeg', alt: 'Non-profit', text: 'Non-profit Organization' },
                        { src: '/images/survey/survey-government.jpeg', alt: 'Government and Political', text: 'Government and Political' },
                      ].map((item, index) => (
                        <div key={index} className="text-center">
                          <Image
                            src={item.src}
                            alt={item.alt}
                            width={300}
                            height={200}
                            className="object-contain mx-auto"
                          />
                          <span className="p2">{item.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="text-size-small text-center mt-4 text-primary">Current Date and Time: {currentDateTime} IST</p>
    </main>
  );
};

export default MainContent;