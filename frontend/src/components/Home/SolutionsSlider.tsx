
"use client";

import { useRef } from 'react';
import Image from 'next/image';

const solutionCards = [
  {
    category: 'CUSTOMER EXPERIENCE',
    title: 'Create frictionless, rewarding interactions',
    description: 'From impression metrics like NPS and CSAT to loyalty assessments. Capture crucial feedback to delight your customers at every touchpoint.',
    linkText: 'Optimise touchpoints',
    imageSrc: '/solutions/customer-experience.jpg',
    imageAlt: 'A person smiling and looking at a screen, possibly representing customer interaction.',
  },
  {
    category: 'EMPLOYEE EXPERIENCE',
    title: 'Build a workplace that inspires and retains',
    description: 'Great workplace listen. Does you? Leverage employee feedback and workplace assessments to build a motivated workforce.',
    linkText: 'Drive growth',
    imageSrc: '/solutions/employee-experience.jpg',
    imageAlt: 'A woman wearing glasses, looking thoughtfully, possibly in an office environment.',
  },
  {
    category: 'MARKET RESEARCH',
    title: 'Turn market data into smart strategies',
    description: 'Trends change fast, and keeping up isn’t optional. Use research driven insights to adapt, innovate, and lead your industry.',
    linkText: 'Know your market',
    imageSrc: '/solutions/market-research.jpg',
    imageAlt: 'Two people, potentially colleagues, looking at a tablet together in an office.',
  },
  {
    category: 'BRAND EXPERIENCE',
    title: 'Forge meaningful, lasting connections',
    description: 'Brand loyalty isn’t given but earned. Use data-driven insights to boost brand engagement and advocacy.',
    linkText: 'Elevate your brand',
    imageSrc: '/solutions/brand-experience.jpg',
    imageAlt: 'A woman smiling and looking upwards, holding a cup.',
  },
  {
    category: 'PRODUCT DEVELOPMENT',
    title: 'Innovate with user-centric design',
    description: 'Gather feedback throughout the product lifecycle to build features and products that truly resonate with users.',
    linkText: 'Develop products',
    imageSrc: '/solutions/product-development.jpg',
    imageAlt: 'People collaborating on product design.',
  },
  {
    category: 'ACADEMIC RESEARCH',
    title: 'Empower your studies with robust data',
    description: 'Conduct surveys for academic purposes, collect data for dissertations, and analyze findings with powerful tools.',
    linkText: 'Explore research',
    imageSrc: '/solutions/academic-research.jpg',
    imageAlt: 'A person working on a laptop with research papers.',
  },
];

export default function SolutionsSlider() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const cardWidthWithGap = window.innerWidth > 768 ? 380 + 32 : 320 + 32;
      if (direction === 'left') {
        scrollContainerRef.current.scrollBy({ left: -cardWidthWithGap, behavior: 'smooth' });
      } else {
        scrollContainerRef.current.scrollBy({ left: cardWidthWithGap, behavior: 'smooth' });
      }
    }
  };

  return (
    <section className="bg-[var(--background-color)] py-20 px-4 md:px-8 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-12">
          <h2 className="h2 text-[var(--secondary-color)] max-w-2xl">
            Data-driven survey solutions for <br /> optimized experience management
          </h2>
          <div className="hidden md:flex gap-4">
            <button
              onClick={() => scroll('left')}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-default text-secondary hover:text-[var(--secondary-color)] hover:border-[var(--secondary-color)] transition-colors duration-300"
              aria-label="Scroll left"
            >
              &lt;
            </button>
            <button
              onClick={() => scroll('right')}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-default text-secondary hover:text-[var(--secondary-color)] hover:border-[var(--secondary-color)] transition-colors duration-300"
              aria-label="Scroll right"
            >
              &gt;
            </button>
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          className="flex gap-8 overflow-x-auto pb-6 custom-scrollbar-hide snap-x snap-mandatory"
        >
          {solutionCards.map((card, index) => (
            <div
              key={index}
              className="flex-none w-[calc(100vw-32px)] sm:w-[calc(50vw-48px)] md:w-[320px] lg:w-[380px] xl:w-[420px] h-[520px] bg-card rounded-lg shadow-lg overflow-hidden border border-default snap-start"
            >
              <div className="relative w-full h-[60%]">
                <Image
                  src={card.imageSrc}
                  alt={card.imageAlt}
                  fill
                  style={{ objectFit: 'cover' }}
                  className="rounded-t-lg"
                />
              </div>
              <div className="p-6 h-[40%] flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold text-secondary uppercase tracking-wider mb-2">{card.category}</p>
                  <h3 className="h3 text-[var(--secondary-color)] mb-3">{card.title}</h3>
                  <p className="p2 text-secondary text-sm leading-snug mb-4">{card.description}</p>
                </div>
                <a href="#" className="text-[var(--secondary-color)] font-semibold hover:text-[var(--icon-color)] transition-colors duration-300 flex items-center gap-2">
                  {card.linkText} <span className="font-bold">→</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}