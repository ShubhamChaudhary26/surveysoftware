import React from 'react'

const HeroSectionleft = () => {
  return (
       <div className="md:w-1/2 text-left">
        <h1 className="h1 text-[var(--secondary-color)]">Survey software<br />built for all</h1>
        <p className="p1 text-[var(--secondary-color)]">Ask, analyze, act. Turn opinions into data driven decisions</p>
        <button className="b1 px-6 py-3 border-2 border-[var(--secondary-color)] mb-6">
          REQUEST A DEMO →
        </button>
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-start gap-2 text-sm md:text-base">
          <p className="flex items-center gap-2 p2 text-[var(--secondary-color)] whitespace-nowrap">
            <span className="icon-default">🗓</span> 7 days free enterprise trial
          </p>
          <p className="flex items-center gap-2 p2 text-[var(--secondary-color)] whitespace-nowrap">
            <span className="icon-default">⏱</span> Set up in minutes
          </p>
          <p className="flex items-center gap-2 p2 text-[var(--secondary-color)] whitespace-nowrap">
            <span className="icon-default">💳</span> No credit card required
          </p>
        </div>
      </div>
  )
}

export default HeroSectionleft