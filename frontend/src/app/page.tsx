// src/app/page.tsx
"use client"
import Sidebar from '@/components/Sidebar/Sidebar';
import LongAnswerForm from '@/components/LongAnswerCard/LongAnswerCard';
import { useState } from 'react';

export default function HomePage() {
  const [showLongAnswer, setShowLongAnswer] = useState(false);

  return (
    <div className="flex">
      <Sidebar  />
      <div className="flex-1">
        {showLongAnswer && <LongAnswerForm />}
      </div>
    </div>
  );
}
