import React from 'react'
import HeroSection from './HeroSection'
import TrustedBySection from './TrustedBySection'
import ClientSlider from './Slider'
import SurveyFeaturesSection from './SurveyFeaturesSection'
import SolutionsSlider from './SolutionsSlider'
import QuestionnaireSection from './QuestionnaireSection'
import WhyZohoSection from './WhyZohoSection'
import TestimonialSlider from './TestimonialSlider'
import RecognitionSection from './RecognitionSection'
import FAQSection from './FAQSection'

const Home = () => {
  return (
     <div className="px-6 md:px-20 max-w-[1440px] mx-auto py-9">
      <HeroSection />
      <TrustedBySection />
      <ClientSlider/>
      <SurveyFeaturesSection />
      <SolutionsSlider/>
      <QuestionnaireSection/>
      <WhyZohoSection/>
      <TestimonialSlider/>
      <RecognitionSection/>
      <FAQSection/>
      
      {/* Add more sections as needed */}
    </div>
  )
}

export default Home