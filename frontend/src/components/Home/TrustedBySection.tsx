// components/DashboardPreview.tsx

export default function DashboardPreview() {
  return (
    <section className="w-full background-color px-4 md:px-16 py-16">
      <div className="rounded-xl overflow-hidden border shadow-lg bg-gray-50 relative">
        {/* Top Bar */}
        <div className="flex justify-between items-center p-4 border-b bg-[#f7f9f8]">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-yellow-400 rounded-full"></div>
            <span className="font-semibold">Survey</span>
          </div>
          <div className="flex-1 text-center font-medium">My Surveys</div>
          <div className="text-sm text-gray-700">Department: <strong>Julian Scott</strong></div>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Sidebar */}
          <aside className="background-color w-full md:w-64 p-6 border-r">
            <div className="text-center mb-6">
              <h2 className="text-4xl font-bold">92</h2>
              <p className="text-sm text-gray-600">SURVEYS</p>
            </div>
            <div className="flex justify-between mb-6 text-sm">
              <div className="text-blue-500 font-semibold">43<br /><span className="text-gray-500">Published</span></div>
              <div className="text-blue-500 font-semibold">49<br /><span className="text-gray-500">Drafts</span></div>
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
              <div key={i} className="border-b py-4 flex justify-between items-center">
                <div>
                  <h3 className="font-semibold">{survey.title}</h3>
                  <p className="text-xs text-gray-500">
                    Modified on: {survey.modified} | Created on: {survey.created}<br />
                    Owned by: Julian Scott
                  </p>
                </div>
                {survey.responses ? (
                  <div className="text-primary font-bold text-right">
                    {survey.responses}
                    <div className="text-xs text-gray-500">Responses</div>
                  </div>
                ) : (
                  survey.published && <button className="b1  px-4 py-1">PUBLISH</button>
                )}
              </div>
            ))}
          </main>
        </div>

        {/* Demo Card */}
        
      </div>
    </section>
  );
}
