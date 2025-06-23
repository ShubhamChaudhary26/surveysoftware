
"use client";

import Image from 'next/image';

const logos = [
  '/logos/godrej.png',
  '/logos/maxlife.png',
  '/logos/marriott.png',
  '/logos/samsung.png',
  '/logos/skills.png',
  '/logos/itc.png',
  '/logos/adani.png',
  '/logos/adityabirla.png',
];

export default function ClientSlider() {
  return (
    <section className="py-12 bg-[var(--background-color)]">
      <div className="text-center mb-6">
        <h2 className="h2 text-[var(--secondary-color)]">It's time to shift from knowing to understanding!</h2>
        <p className="p2 text-secondary">Join the ranks of industry leaders who use our online survey maker for insights that inspire growth!</p>
      </div>

      <div className="overflow-hidden relative bg-card">
        <div className="flex animate-scroll whitespace-nowrap gap-12">
          {logos.concat(logos).map((src, i) => (
            <Image
              key={i}
              src={src}
              alt={`logo-${i}`}
              width={150}
              height={56}
              className="h-10 md:h-14 inline-block object-contain flex-shrink-0"
            />
          ))}
        </div>
      </div>
    </section>
  );
}