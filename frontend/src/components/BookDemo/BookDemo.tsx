'use client';

import { useState } from 'react';
import Footer from '../Footer/Footer'; // Import the updated Footer component

interface FormData {
  name: string;
  email: string;
  mobile: string;
  hearAbout: string;
  requirements: string;
  captcha: string;
}

export default function DemoPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    hearAbout: '',
    requirements: '',
    captcha: '',
  });

  const handleChange = (e: { target: { name: any; value: any; }; }) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: { preventDefault: () => void; }) => {
    e.preventDefault();
    console.log(formData);
  };

  const currentDateTime = new Date().toLocaleString('en-US', {
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).replace(',', '');

  return (
    <div className="flex flex-col min-h-screen bg-light mt-20">
      <div className="flex flex-1 p-6">
        <div className="w-1/2 pl-10 text-primary mt-6">
          <h1 className="h1">Schedule a Demo</h1>
          <p className="p1 text-secondary mb-4">
            You don’t have to take our word for it! Let our product specialists walk you through the hassle-free Zoho Survey experience.
          </p>
          <h2 className="h2">Here’s what you’ll get:</h2>
          <ul className="list-disc pl-5 mb-4 text-size-body text-secondary">
            <li>A discussion with product specialists to present your needs.</li>
            <li>A real-time, one-on-one demonstration tailored to your needs.</li>
            <li>A Q&A session to clarify doubts.</li>
          </ul>
          <p className="text-size-small text-secondary">
            No commitments. No credit card details. This is a free knowledge-sharing meeting.
          </p>
          <p className="text-size-small mt-4 text-primary">Current Date and Time: {currentDateTime} IST</p>
        </div>
        <div className="w-1/2 pr-10 ml-4">
          <div className="bg-card p-6 rounded-lg border-default border">
            <p className="p2 text-secondary mb-4">Give us your requirements, we shall contact you shortly.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex space-x-4">
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Name *"
                  className="input-yellow bg-input-bg border-default border rounded-md p-2 w-1/2"
                  required
                />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Email *"
                  className="input-yellow bg-input-bg border-default border rounded-md p-2 w-1/2"
                  required
                />
              </div>
              <input
                type="text"
                name="mobile"
                value={formData.mobile}
                onChange={handleChange}
                placeholder="Mobile number *"
                className="input-yellow bg-input-bg border-default border rounded-md p-2 w-full"
                required
              />
              <input
                type="text"
                name="hearAbout"
                value={formData.hearAbout}
                onChange={handleChange}
                placeholder="How did you hear about Zoho Survey?"
                className="input-yellow bg-input-bg border-default border rounded-md p-2 w-full"
              />
              <input
                type="text"
                name="requirements"
                value={formData.requirements}
                onChange={handleChange}
                placeholder="Kindly mention your demo requirements"
                className="input-yellow bg-input-bg border-default border rounded-md p-2 w-full"
              />
              <p className="p2 text-secondary">Looks like Gujarat, India is your location. Change?</p>
              <input
                type="text"
                name="captcha"
                value={formData.captcha}
                onChange={handleChange}
                placeholder="Enter captcha code *"
                className="input-yellow bg-input-bg border-default border rounded-md p-2 w-1/2"
                required
              />
              <p className="text-size-small text-secondary">
                By submitting this form, you agree to the processing of personal data according to our{' '}
                <a href="#" className="text-primary hover:underline">
                  Privacy Policy
                </a>.
              </p>
              <button type="submit" className="b1 w-full">
                SUBMIT
              </button>
            </form>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}