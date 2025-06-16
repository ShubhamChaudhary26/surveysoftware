// src/app/component/TestimonialSlider.tsx
'use client';

import { useState } from 'react';
import Image from 'next/image'; // Assuming author images

const testimonials = [
  {
    quote: "Zoho Survey allowed us to ensure that our data collection process was validated and verifiable,  our client partnerships. Zoho Survey has been a game-changer in how we conduct research and analyze data efficiently.",
    author: 'Arthur Goldstuck',
    title: 'Managing Director of World Wide Worx',
    authorImage: '/testimonials/arthur-goldstuck.jpg', // Placeholder for author image
  },
  {
    quote: "Using Zoho Survey has streamlined our feedback collection process significantly.  and robust analytics features make it easy to gather insights and act on them quickly. Highly recommended for any organization looking to improve their data-driven decision making.",
    author: 'Jane Doe',
    title: 'Head of Marketing, Tech Solutions',
    authorImage: '/testimonials/jane-doe.jpg', // Placeholder for another author image
  },
  {
    quote: "The customizability of Zoho Survey's templates saved us a lot of time and effort. We were able to launch surveys quickly and get valuable feedback from our audience without any hassle. The support team is also very responsive and helpful.",
    author: 'John Smith',
    title: 'Product Manager, Global Innovators',
    authorImage: '/testimonials/john-smith.jpg', // Placeholder for another author image
  },
];

export default function TestimonialSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const totalSlides = testimonials.length;

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const currentTestimonial = testimonials[currentSlide];

  return (
    <section className="bg-background pt-20 pb-40 px-4 md:px-8 relative overflow-hidden"> {/* Increased padding bottom to make space for background image, if any */}
      {/* Background image/gradient. This part was shown in the image below the card */}
      <div
        className="absolute inset-x-0 bottom-0 h-40 md:h-64 bg-cover bg-center"
        style={{ backgroundImage: "url('/bg-testimonial.jpg')" }} // Placeholder background image
      ></div>

      <div className="max-w-5xl mx-auto relative z-10 bg-white rounded-xl shadow-lg border border-gray-100 grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-0">
        {/* Left part of the testimonial card */}
        <div className="p-8 md:p-12 border-b md:border-b-0 md:border-r border-gray-200 text-center md:text-left">
          <h2 className="text-3xl md:text-4xl font-bold text-text mb-4 leading-tight">
            Don't just take <br className="hidden md:inline" />our word for it;
          </h2>
          <p className="p2 text-text/80 mb-6 md:mb-12">
            Our customers have spoken, and they are thrilled with the results!
          </p>
          <div className="text-text/60 text-sm font-semibold">
            {currentSlide + 1}/{totalSlides}
          </div>
        </div>

        {/* Right part of the testimonial card (dynamic content) */}
        <div className="p-8 md:p-12 flex bg-light flex-col justify-between">
          <div>
            <p className="text-lg md:text-xl italic text-text mb-6">
              &ldquo;{currentTestimonial.quote}&rdquo;
            </p>
            <div className="flex items-center gap-4">
              {currentTestimonial.authorImage && (
                <div className="relative w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                  <Image
                    src={currentTestimonial.authorImage}
                    alt={currentTestimonial.author}
                    fill
                    style={{ objectFit: 'cover' }}
                  />
                </div>
              )}
              <div>
                <p className="font-bold text-text">{currentTestimonial.author}</p>
                <p className="text-sm text-text/70">{currentTestimonial.title}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Arrows */}
      <div className="absolute left-1/2 bottom-16 transform -translate-x-1/2 flex gap-4 z-20"> {/* Positioned above the background image */}
        <button
          onClick={prevSlide}
          className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-md border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-secondary transition-colors duration-300"
          aria-label="Previous testimonial"
        >
          &lt;
        </button>
        <button
          onClick={nextSlide}
          className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-md border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-secondary transition-colors duration-300"
          aria-label="Next testimonial"
        >
          &gt;
        </button>
      </div>
    </section>
  );
}