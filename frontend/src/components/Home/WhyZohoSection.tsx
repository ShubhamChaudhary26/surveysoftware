// src/app/component/WhyChooseSection.tsx
import Image from 'next/image';

const features = [
  {
    icon: (
      <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.105 0 2 .895 2 2S13.105 12 12 12s-2-.895-2-2 1.343-2 3-2zm0-4V3a1 1 0 00-2 0v1m0 16v1a1 1 0 002 0v-1m-4-8h-1a1 1 0 000 2h1m8-2h1a1 1 0 000-2h-1m-6.707 1.707l-.707.707a1 1 0 000 1.414l.707.707M17.707 6.293l.707.707a1 1 0 000 1.414l-.707.707M6.293 17.707l-.707-.707a1 1 0 000-1.414l.707-.707M17.707 17.707l.707-.707a1 1 0 000-1.414l-.707-.707"></path>
      </svg>
    ), // Pricing icon
    title: 'Transparent pricing',
    description: 'Get flexible plans that fit any budget, from small businesses to large enterprises. Check out our pricing page for more details.',
  },
  {
    icon: (
      <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l3 3m0 0l3-3m-3 3v4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>
    ), // Integrations icon
    title: 'Seamless integrations',
    description: 'Connect with a wide range of in-house and third-party apps to keep your insights organized and easily accessible.',
  },
  {
    icon: (
      <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 12l3-3m0 0l3 3m-3-3v4m-2 10a9 9 0 1118 0H7z"></path>
      </svg>
    ), // Key metrics icon
    title: 'Key experience metrics',
    description: 'Measure key metrics like NPS (Net Promoter Score), CSAT (Customer Satisfaction Score), and CES (Customer Effort Score) to make smarter decisions.',
  },
  {
    icon: (
      <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h2a2 2 0 002-2V4a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h2m0 0l3-3m-3 3V13a2 2 0 012-2h2a2 2 0 012 2v7m-4 0h6"></path>
      </svg>
    ), // Trusted panel icon
    title: 'Trusted audience panel',
    description: 'Gain insights from our efficient research panel, trusted for accurate and reliable feedback.',
  },
];

export default function WhyChooseSection() {
  return (
    <section className="bg-background py-20 px-4 md:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1  lg:grid-cols-2 gap-16 md:gap-8">
        {/* Left Column: Why Zoho Survey? */}
        <div> 
          <h2 className="h2 text-text  ">Why Zoho Survey?</h2> {/* Increased bottom margin for heading */}

          {/* New Grid for individual feature cards */}
          <div className=" sm:grid-cols-2 gap-8"> {/* Added grid for features, gap-8 for spacing */}
            {features.map((feature, index) => (
              <div key={index} className="bg-white mt-[60px] rounded-lg p-6 shadow-md flex items-start gap-4"> {/* Applied card styling to each feature */}
                <div className="icon-default flex-shrink-0 pt-1 ">
                  {feature.icon}
                </div>
                <div>
                  <h3 className="h3 --text-color mb-5">{feature.title}</h3>
                  <p className="p2 text-text text-sm leading-snug">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Free Mobile Apps */}
        <div className=" rounded-lg p-6 md:p-10 flex flex-col items-center justify-center text-center shadow-md overflow-hidden">
          <h2 className="h2 text-text mb-4">Free Mobile Apps</h2>
          <p className="p2 text-text max-w-md mx-auto mb-6">
            Easily create and manage surveys on-the-go with our <br /> <a href="#" className="underline text-primary hover:text-secondary transition-colors">free mobile apps</a>, designed for convenience.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mb-12">
            <a href="#" aria-label="Download on the App Store">
              <Image
                src="/badges/app-store.png"
                alt="Download on the App Store"
                width={120}
                height={40}
                className="object-contain"
              />
            </a>
            <a href="#" aria-label="Get it on Google Play">
              <Image
                src="/badges/google-play.png"
                alt="Get it on Google Play"
                width={135}
                height={40}
                className="object-contain"
              />
            </a>
          </div>

          <div className="relative w-full max-w-[300px] aspect-[9/18] mx-auto bg-gray-200 rounded-[2.5rem] shadow-xl border-[10px] border-secondary overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              <Image
                src="/mobile-screenshot.png"
                alt="Mobile app screenshot"
                fill
                style={{ objectFit: 'cover' }}
                className="rounded-[1.8rem]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}