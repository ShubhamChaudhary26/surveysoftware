// src/app/component/RecognitionSection.tsx
import Image from 'next/image';

const badges = [
  {
    src: '/badges/software-reviews-top-rated-2024.png', // Placeholder path
    alt: 'Software Reviews Top Rated 2024 badge',
  },
  {
    src: '/badges/software-advice-frontrunners-2024.png', // Placeholder path
    alt: 'Software Advice FrontRunners 2024 badge',
  },
  {
    src: '/badges/g2-customer-choice-2024.png', // Placeholder path
    alt: 'G2 Customer Choice 2024 badge',
  },
  {
    src: '/badges/capterra-shortlist-2023.png', // Placeholder path
    alt: 'Capterra Shortlist 2023 badge',
  },
  {
    src: '/badges/getapp-category-leader-2023.png', // Placeholder path
    alt: 'GetApp Category Leader 2023 badge',
  },
  {
    src: '/badges/trustradius-champion-2024.png', // Placeholder path
    alt: 'TrustRadius Champion 2024 badge',
  },
  {
    src: '/badges/g2-leader-enterprise-fall-2024.png', // Placeholder path
    alt: 'G2 Leader Enterprise Fall 2024 badge',
  },
  {
    src: '/badges/g2-leader-fall-2024.png', // Placeholder path
    alt: 'G2 Leader Fall 2024 badge',
  },
];

export default function RecognitionSection() {
  return (
    <section className="bg-background py-16 px-4 md:px-8 text-center">
      <div className="max-w-3xl mx-auto mb-12">
        <h2 className="h2 text-text !text-2xl md:!text-3xl font-bold"> {/* Adjusted text size to match image */}
          Our commitment to delivering value pays off, and<br /> we're proud of the recognition we've received!
        </h2>
      </div>

      <div className="max-w-6xl mx-auto flex flex-wrap justify-center items-center gap-2 md:gap-4"> {/* Using flex-wrap for basic responsiveness */}
        {badges.map((badge, index) => (
          <div
            key={index}
            className="flex-shrink-0 w-28 h-28 md:w-32 md:h-32 bg-white rounded-lg shadow-md flex items-center justify-center p-2 border border-gray-100"
          >
            <Image
              src={badge.src}
              alt={badge.alt}
              width={100} // Adjust based on actual badge size
              height={100} // Adjust based on actual badge size
              className="object-contain"
            />
          </div>
        ))}
      </div>
    </section>
  );
}