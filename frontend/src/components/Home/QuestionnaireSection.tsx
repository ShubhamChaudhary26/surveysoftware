'use client';
import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image';

const categories = [
  { label: 'Events', img: '/icons/events.png' },
  { label: 'Healthcare', img: '/icons/healthcare.png' },
  { label: 'Ecommerce', img: '/icons/ecommerce.png' },
  { label: 'Business', img: '/icons/business.png' },
];

export default function QuestionnaireSlider() {
  const [startIndex, setStartIndex] = useState(0);

  const visibleCards = 4;

  const handleNext = () => {
    setStartIndex((prev) => (prev + 1) % categories.length);
  };

  const handlePrev = () => {
    setStartIndex((prev) => (prev - 1 + categories.length) % categories.length);
  };

  const getVisibleItems = () => {
    const items = [];
    for (let i = 0; i < visibleCards; i++) {
      const index = (startIndex + i) % categories.length;
      items.push(categories[index]);
    }
    return items;
  };

  return (
    <>
    
    <section className="bg-[var(--secondary-color)] p2 Dark py-16 px-6 text-center">
      <h2 className="text-3xl md:text-5xl font-bold mb-4">Ready to use</h2>
      <h3 className="text-2xl md:text-4xl font-bold mb-6">industry-specific questionnaires</h3>
      <p className="p2 max-w-3xl mx-auto Dark">
        For everything from customer experience to NGO needs, you can find a wide array of customizable survey templates at your disposal. Create surveys tailored to your specific goals and industry with expert-designed questionnaires!
      </p>
      <button className="mt-4 mb-10 bg-primary hover:bg-button-hover Dark px-6 py-2 rounded transition">
        View all template categories →
      </button>

      {/* Slider container */}
      <div className="relative mx-auto max-w-7xl">
        {/* Navigation buttons */}
        <button
          className="absolute left-0 top-1/2 -translate-y-1/2 background-color p-2 rounded-full shadow z-10"
          onClick={handlePrev}
        >
          <ArrowLeft size={20} />
        </button>

        <div className="overflow-hidden">
          <div className="flex transition-transform  duration-500 mt-10 gap-6 justify-center">
            {getVisibleItems().map((cat) => (
              <div
                key={cat.label}
                className="bg-light w-56 shrink-0 p-6  p2 black rounded-xl shadow text-center"
              >
                <Image
                  src={cat.img}
                  alt={cat.label}
                  width={60}
                  height={60}
                  className="mx-auto mb-4"
                />
                <p className=" font-medium">{cat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <button
          className="absolute right-0 top-1/2 -translate-y-1/2 p-2 rounded-full shadow z-10"
          onClick={handleNext}
        >
          <ArrowRight size={20} />
        </button>
      </div>

    </section>
      <div className="mt-20 flex justify-center flex-wrap gap-6">
        {[
          { name: 'GetApp', rating: '4.6' },
          { name: 'Capterra', rating: '4.6' },
          { name: 'G2', rating: '4.4' },
          { name: 'App Store', rating: '4.3' },
          { name: 'Google Play', rating: '4.4' },
        ].map((platform) => (
          <div key={platform.name} className="text-center">
            <p className=" ">{platform.name}</p>
            <p className='inline-flex '>{platform.rating} </p>
            <p className="text-yellow-400 ml-2 inline-flex text-xl">★★★★★</p>
          </div>
        ))}
      </div>
      </>
  );
}
