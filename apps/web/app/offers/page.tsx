'use client';

import { useState } from 'react';
import { Navbar } from '@/components/navbar';
import { JobOffersList } from '@/components/job-offers/job-offers-list';
import { Card } from '@/components/ui/card';

export default function OffersPage() {
  const [activeTab, setActiveTab] = useState<'received' | 'sent'>('received');

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-3xl font-bold mb-8">Job Offers</h1>

          <Card className="p-0 mb-6">
            <div className="flex border-b">
              <button
                onClick={() => setActiveTab('received')}
                className={`flex-1 py-4 font-medium ${
                  activeTab === 'received'
                    ? 'border-b-2 border-blue-600 text-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Received Offers
              </button>
              <button
                onClick={() => setActiveTab('sent')}
                className={`flex-1 py-4 font-medium ${
                  activeTab === 'sent'
                    ? 'border-b-2 border-blue-600 text-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Sent Offers
              </button>
            </div>

            <div className="p-6">
              <JobOffersList type={activeTab} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
