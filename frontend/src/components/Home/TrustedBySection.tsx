
"use client";

import React from "react";

export default function DashboardPreview() {
  return (
    <section className="w-full bg-[var(--background-color)] px-4 md:px-16 py-16">
      <div className="rounded-xl overflow-hidden border border-default shadow-lg bg-card relative">
        {/* Top Bar */}
        <div className="flex justify-between items-center p-4 border-b border-default bg-sidebar">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-primary rounded-full"></div>
            <span className="font-semibold text-[var(--secondary-color)]">Survey</span>
          </div>
          <div className="flex-1 text-center font-medium text-[var(--secondary-color)]">My Surveys</div>
          <div className="text-sm text-secondary">
            Department: <strong>Julian Scott</strong>
          </div>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Sidebar */}
          <aside className="bg-sidebar w-full md:w-64 p-6 border-r border-default">
            <div className="text-center mb-6">
              <h2 className="h2 text-[var(--secondary-color)]">92</h2>
              <p className="p2 text-secondary">SURVEYS</p>
            </div>
            <div className="flex justify-between mb-6 text-sm">
              <div className="text-[var(--primary-color)] font-semibold">
                43<br />
                <span className="text-secondary">Published</span>
              </div>
              <div className="text-[var(--primary-color)] font-semibold">
                49<br />
                <span className="text-secondary">Drafts</span>
              </div>
            </div>
            <button className="b1 w-full">Create Survey</button>
          </aside>

          {/* Survey List */}
          <main className="flex-1 p-6">
            {[
              {
                title: "Customer Satisfaction Survey",
                modified: "Jan 07, 2025",
                created: "Jan 06, 2025",
                responses: 0,
                published: true,
              },
              {
                title: "Employee Engagement",
                modified: "Dec 20, 2024",
                created: "Dec 20, 2024",
                responses: 5966,
              },
              {
                title: "Market Research Survey",
                modified: "Dec 20, 2024",
                created: "Dec 20, 2024",
                published: true,
              },
              {
                title: "Patient Experience",
                modified: "Nov 21, 2024",
                created: "Nov 21, 2024",
                responses: 4327,
              },
            ].map((survey, i) => (
              <div key={i} className="border-b border-default py-4 flex justify-between items-center">
                <div>
                  <h3 className="h3 text-[var(--secondary-color)]">{survey.title}</h3>
                  <p className="text-xs text-secondary">
                    Modified on: {survey.modified} | Created on: {survey.created}<br />
                    Owned by: Julian Scott
                  </p>
                </div>
                {survey.responses ? (
                  <div className="text-primary font-bold text-right">
                    {survey.responses}
                    <div className="text-xs text-secondary">Responses</div>
                  </div>
                ) : (
                  survey.published && (
                    <button className="b1 px-4 py-1">PUBLISH</button>
                  )
                )}
              </div>
            ))}
          </main>
        </div>
      </div>
    </section>
  );
}