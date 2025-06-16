import React from 'react'
import PricingSection from './PricingSection'
import CompareTable from './CompareTable'

const Pricing = () => {
  return (
    <>
    <div className="px-6 md:px-20 max-w-[1440px] mx-auto py-9">
    <PricingSection/>

    <CompareTable/>
    {/* <CompareTable/> */}
    </div>
    </>
  )
}

export default Pricing