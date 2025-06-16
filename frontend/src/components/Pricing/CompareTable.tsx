"use client";

import React from "react";
import { CheckCircle2, MinusCircle, Layout, Palette, Users, Lock, Banknote, LifeBuoy } from "lucide-react";

// Sample structure for compareSections (keeping it as is)
const compareSections = [
  {
    title: "Active presentations",
    data: [
      {
        feature: "Participants per month",
        plans: ["50", "Unlimited", "Unlimited", "Unlimited"],
      },
      {
        feature: "Slide types",
        plans: ["23", "Unlimited", "Unlimited", "Unlimited"],
      },
      {
        feature: "Q&A",
        plans: [true, true, true, true],
      },
      {
        feature: "Import presentations",
        plans: [false, true, true, true],
      },
      {
        feature: "Make presentations private",
        plans: [false, true, true, true],
      },
      {
        feature: "Participant names",
        plans: [false, false, true, true],
      },
      {
        feature: "Verify participants with SSO",
        plans: [false, false, false, true],
      },
    ],
  },
  {
    title: "Branding & customization",
    data: [
      {
        feature: "Quick layouts",
        plans: [true, true, true, true],
      },
      {
        feature: "Custom colors",
        plans: [false, false, true, true],
      },
      {
        feature: "Custom themes",
        plans: [false, false, true, true],
      },
      {
        feature: "Company branding",
        plans: [false, false, true, true],
      },
      {
        feature: "Add your own logotype",
        plans: [false, false, true, true],
      },
    ],
  },
  {
    title: "Teams",
    data: [
      {
        feature: "Collaborative workspace",
        plans: [true, true, true, true],
      },
      {
        feature: "Workspace roles",
        plans: [false, true, true, true],
      },
      {
        feature: "Maximum number of Member lite",
        plans: ["N/A", "20", "20", "Custom"],
      },
      {
        feature: "Edit workspace presentations together with your team members",
        plans: [true, true, true, true],
      },
      {
        feature: "Invite anyone to edit a private presentation",
        plans: [false, false, true, true],
      },
      {
        feature: "Private sharing permissions",
        plans: [false, false, true, true],
      },
      {
        feature: "Create presentation templates",
        plans: [false, false, true, true],
      },
      {
        feature: "Create groups",
        plans: [false, false, false, true],
      },
      {
        feature: "Workspace insights",
        plans: [false, false, false, true],
      },
    ],
  },
  {
    title: "Privacy & control",
    data: [
      {
        feature: "Access levels",
        plans: [false, false, true, true],
      },
      {
        feature: "Join settings",
        plans: [false, false, true, true],
      },
      {
        feature: "SSO",
        plans: [false, false, false, true],
      },
      {
        feature: "SCIM",
        plans: [false, false, false, true],
      },
      {
        feature: "Custom data retention",
        plans: [false, false, false, true],
      },
    ],
  },
  {
    title: "Payment",
    data: [
      {
        feature: "Pay via bank transfer",
        plans: [false, false, true, true],
      },
    ],
  },
  {
    title: "Support",
    data: [
      {
        feature: "Online support",
        plans: ["Help center", true, true, true],
      },
      {
        feature: "Priority support",
        plans: [false, false, false, true],
      },
      {
        feature: "Custom onboarding",
        plans: [false, false, false, true],
      },
    ],
  },
];

// Section icons (keeping it as is)
const sectionIcons: Record<string, JSX.Element> = {
  "Active presentations": <Layout className="inline-block w-4 h-4 mr-1" />,
  "Branding & customization": <Palette className="inline-block w-4 h-4 mr-1" />,
  "Teams": <Users className="inline-block w-4 h-4 mr-1" />,
  "Privacy & control": <Lock className="inline-block w-4 h-4 mr-1" />,
  "Payment": <Banknote className="inline-block w-4 h-4 mr-1" />,
  "Support": <LifeBuoy className="inline-block w-4 h-4 mr-1" />,
};

const CompareTable = () => {
  return (
    // We need a React Fragment to return multiple top-level elements
    <React.Fragment>
      {/* Main container for the table content (kept relative and overflow-x-auto) */}
      <div className="relative overflow-x-auto w-full mt-10">
        <table className="table-auto w-full text-sm border-separate border-spacing-y-0">
          <thead>
            <tr className="text-left bg-white border-b text-gray-900 text-base">
              <th className="p-3"> </th>
              <th className="p-3 font-semibold">Free</th>
              <th className="p-3 font-semibold">Basic</th>
              <th className="p-3 font-semibold">Pro</th>
              <th className="p-3 font-semibold">Enterprise</th>
            </tr>
          </thead>
          <tbody>
            {compareSections.map((section, sectionIndex) => (
              <React.Fragment key={sectionIndex}>
                {/* Spacer row between sections */}
                {sectionIndex !== 0 && (
                  <tr>
                    <td colSpan={5} className="h-12"></td>
                  </tr>
                )}

                {/* Section title with icon */}
                <tr>
                  <td colSpan={5} className="bg-gray-100 text-left font-semibold text-base py-4 px-3 border-t border-b">
                    {sectionIcons[section.title] || null} {section.title}
                  </td>
                </tr>

                {/* Feature rows */}
                {section.data.map((row, rowIndex) => (
                  <tr key={rowIndex} className="odd:bg-gray-50">
                    <td className="text-sm p-3">{row.feature}</td>
                    {row.plans.map((value, planIndex) => (
                      <td key={planIndex} className="text-center p-3">
                        {typeof value === "boolean" ? (
                          value ? (
                            <CheckCircle2 className="text-green-600 w-5 h-5 mx-auto" />
                          ) : (
                            <MinusCircle className="text-gray-400 w-5 h-5 mx-auto" />
                          )
                        ) : (
                          <span>{value}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
        {/* Placeholder div at the very bottom of the table's content.
            The sticky buttons will attach to the viewport once this div scrolls past the bottom.
            This creates the initial "below the table" position before sticking. */}
        <div className="h-20 w-full" id="buttons-initial-position"></div>
      </div>

      {/* This is the button container that will be sticky
          Moved OUTSIDE the table's scrolling div to stick to viewport */}
      <div
        className="sticky bottom-0 z-50 flex justify-end gap-10  py-4 px-10  bg-white rounded-t-lg shadow-xl"
        // The `bottom-0` will make it stick to the bottom of the viewport
        // Ensure there's no conflicting `overflow` on a parent between this and the body/html
      >
        <button className="border border-gray-300 text-gray-800 text-sm font-semibold py-2 px-4 rounded-full hover:bg-gray-100 transition-colors duration-200 whitespace-nowrap">
          Get started
        </button>
        <button className="border border-gray-300 text-gray-800 text-sm font-semibold py-2 px-4 rounded-full hover:bg-gray-100 transition-colors duration-200 whitespace-nowrap">
          Buy Basic
        </button>
        <button className="bg-green-600 text-white text-sm font-bold py-2 px-4 rounded-full hover:bg-green-700 transition-colors duration-200 whitespace-nowrap">
          Buy Pro
        </button>
        <button className="border border-gray-300 text-gray-800 text-sm font-semibold py-2 px-4 rounded-full hover:bg-green-700 transition-colors duration-200 whitespace-nowrap">
          Learn more
        </button>
      </div>
    </React.Fragment>
  );
};

export default CompareTable;