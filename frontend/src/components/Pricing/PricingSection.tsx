'use client';

import { AwaitedReactNode, JSXElementConstructor, Key, ReactElement, ReactNode, ReactPortal, useState } from 'react';
import { cn } from './utils'; // optional className helper

const pricingData = {
  yearly: [
    {
      title: 'Free',
      price: '$0',
      description: 'Easiest way to try Mentimeter.',
      button: 'Get started',
      features: [
        '50 participants per month',
        'Multiple question types',
        'Open access',
      ],
    },
    {
      title: 'Basic',
      price: '$13',
      description: 'Advanced engagement for presenters.',
      button: 'Buy Basic',
      features: [
        'Unlimited participants',
        'Integrate slides into Mentimeter',
        'Export results to Excel',
      ],
    },
    {
      title: 'Pro',
      price: '$27',
      description: 'Powerful tools for growing teams.',
      recommended: true, // Highlighted green in yearly
      button: 'Buy Pro',
      features: [
        'More design capabilities',
        'Custom templates',
        'Flexible access',
        'Moderate Q&A sessions',
      ],
    },
    {
      title: 'Enterprise',
      price: 'Custom',
      description: 'Customized for larger organizations.',
      button: 'Learn more',
      features: [
        'Single Sign-On (SSO)',
        'Verify participants',
        'SCIM',
        'Tailored onboarding',
        'Workspace insights',
      ],
    },
  ],
  monthly: [
    {
      title: 'Free',
      price: '$0',
      description: 'Easiest way to try Mentimeter.',
      button: 'Get started',
      features: [
        '50 participants per month',
        'Multiple question types',
        'Open access',
      ],
    },
    {
      title: 'Basic',
      price: '$19',
      description: 'Advanced engagement for presenters.',
      button: 'Buy Basic',
      recommended: true, // Highlighted green in monthly
      features: [
        'Unlimited participants',
        'Integrate slides into Mentimeter',
        'Export results to Excel',
      ],
    },
    {
      title: 'Pro',
      price: '$35',
      description: 'Powerful tools for growing teams.',
      button: 'Buy Pro',
      features: [
        'More design capabilities',
        'Custom templates',
        'Flexible access',
        'Moderate Q&A sessions',
      ],
    },
    {
      title: 'Enterprise',
      price: 'Custom',
      description: 'Customized for larger organizations.',
      button: 'Learn more',
      features: [
        'Single Sign-On (SSO)',
        'Verify participants',
        'SCIM',
        'Tailored onboarding',
        'Workspace insights',
      ],
    },
  ],
};


export default function PricingSection() {
  const [activeTab, setActiveTab] = useState('individual');
  const [billingCycle, setBillingCycle] = useState<'yearly' | 'monthly'>('yearly');

  return (
    <section className="py-16 bg-white">
      <h2 className="text-4xl font-bold text-center mb-6">Plans that get people talking.</h2>

      {/* Tabs */}
      <div className="flex justify-start gap-8 border-b ml-10 mx-auto text-sm text-gray-600 font-medium mb-8">
        <button
          onClick={() => setActiveTab('individual')}
          className={cn("pb-2", activeTab === 'individual' && 'border-b-2 border-black text-black')}
        >
          For individuals or teams
        </button>
        <button
          onClick={() => setActiveTab('students')}
          className={cn("pb-2", activeTab === 'students' && 'border-b-2 border-black text-black')}
        >
          For teachers and students
        </button>
      </div>

      {/* Billing Toggle */}
      <div className="flex justify-end mr-20 mb-20 gap-4 text-sm">
        {['yearly', 'monthly'].map(option => (
          <button
            key={option}
            className={cn(
              'px-4 py-1 border rounded-full',
              billingCycle === option
                ? 'bg-black text-white'
                : 'bg-gray-100 text-black'
            )}
            onClick={() => setBillingCycle(option as 'yearly' | 'monthly')}
          >
            Pay {option}
          </button>
        ))}
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2  lg:grid-cols-4 gap-6 max-w-7xl mx-auto px-4">
        {pricingData[billingCycle].map((plan, idx) => (
          <div
            key={idx}
            className={cn(
              'border rounded-2xl p-6 flex h-[550px] flex-col justify-between shadow-sm',
              plan.recommended ? 'bg-green-100 border-green-600' : 'bg-white'
            )}
          >
              <div>
           {plan.recommended && (
  <div className="absolute top-0 left-0 w-full rounded-t-lg bg-green-700 text-white text-sm py-1 text-center">
    ★ Recommended
  </div>
)}
              <h3 className="text-xl font-semibold mb-1">{plan.title}</h3>
              <p className="text-sm text-gray-600 mt-10 mb-4">{plan.description}</p>
              <div className="text-2xl font-bold mb-6">{plan.price}<span className="text-sm font-normal"> USD</span></div>
              <button className="w-full py-2 border border-black rounded-full mt-10 font-medium hover:bg-black hover:text-white transition">
                {plan.button}
              </button>
              <div className="mt-10 text-sm">
                <h4 className="font-semibold mb-2 mt-5">Includes:</h4>
                <ul className="space-y-1 text-gray-800">
                  {plan.features.map((feature: string | number | bigint | boolean | ReactElement<any, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<AwaitedReactNode> | null | undefined, i: Key | null | undefined) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-xl">•</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
