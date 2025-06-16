// src/app/page.tsx
"use client"
import Sidebar from '@/components/DesignSurvey/Sidebar';
import LongAnswerForm from '@/components/LongAnswerCard/LongAnswerCard';
import { useState } from 'react';
import Home from '@/components/Home/Home';

export default function HomePage() {
  const [showLongAnswer, setShowLongAnswer] = useState(false);

  return (
    // <div className="flex">
    //   <Sidebar  />
    //   <div className="flex-1">
    //     {showLongAnswer && <LongAnswerForm />}
    //   </div>
    // </div>
    <div>
      <Home/>
    </div>
  );
}
