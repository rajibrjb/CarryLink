'use client';

import { useState, useEffect, Suspense } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { unwrapApiData } from '@/lib/api-response';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { AuthLayout } from '@/components/auth-layout';
import { PlacesAutocomplete } from '@/components/places-autocomplete';

interface RequestFormData {
  pickupCity: string;
  pickupCountry: string;
  pickupAddress: string;
  dropoffCity: string;
  dropoffCountry: string;
  dropoffAddress: string;
  itemTitle: string;
  itemCategories: string[];
  itemDescription: string;
  weightKg: number;
  budget: number;
  currency: string;
  neededBy: string;
}

const itemCategories = [
  'Electronics',
  'Documents',
  'Clothing',
  'Food',
  'Cosmetics',
  'Books',
  'Gifts',
  'Medical',
  'Other',
];

function NewRequestPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const tripId = searchParams.get('tripId');

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<RequestFormData>({
    pickupCity: '',
    pickupCountry: '',
    pickupAddress: '',
    dropoffCity: '',
    dropoffCountry: '',
    dropoffAddress: '',
    itemTitle: '',
    itemCategories: [],
    itemDescription: '',
    weightKg: 1,
    budget: 0,
    currency: 'USD',
    neededBy: '',
  });

  const createRequestMutation = useMutation({
    mutationFn: async (data: RequestFormData) => {
      const payload = {
        pickupCity: data.pickupCity,
        pickupCountry: data.pickupCountry,
        pickupAddress: data.pickupAddress,
        dropoffCity: data.dropoffCity,
        dropoffCountry: data.dropoffCountry,
        dropoffAddress: data.dropoffAddress,
        itemTitle: data.itemTitle,
        itemDescription: data.itemDescription,
        itemCategory: data.itemCategories.join(', '),
        weightKg: Number(data.weightKg),
        budget: Number(data.budget),
        currency: data.currency,
        neededBy: new Date(data.neededBy).toISOString(),
      };
      const res = await api.post('/requests', payload);
      return unwrapApiData(res.data);
    },
    onSuccess: (data) => {
      alert('Delivery request posted successfully!');
      router.push(`/requests/${data.id}`);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message;
      alert(Array.isArray(message) ? message.join(', ') : message || 'Failed to create request');
    },
  });

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
    else createRequestMutation.mutate(formData);
  };

  const handleBack = () => setStep(step - 1);

  const steps = [
    { id: 1, title: 'Route' },
    { id: 2, title: 'Item' },
    { id: 3, title: 'Details' },
  ];

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-4xl font-semibold text-gray-900">Create Delivery Request</h1>
          <p className="text-gray-600 mt-2">
            Request delivery for your item with trusted travelers
          </p>
        </div>

        {/* Stepper */}
        <div className="flex items-center justify-between mb-10">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center w-full">
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 flex items-center justify-center rounded-full text-sm font-semibold transition ${
                    step >= s.id
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {s.id}
                </div>
                <span className="text-xs mt-2 text-gray-600">{s.title}</span>
              </div>

              {i < steps.length - 1 && (
                <div
                  className={`flex-1 h-1 mx-3 rounded ${
                    step > s.id ? 'bg-green-600' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Form Card */}
        <Card className="p-8 space-y-8">
          {/* Step 1: Route */}
          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">Route & Timeline</h2>

              <div className="grid md:grid-cols-2 gap-6">
                <PlacesAutocomplete
                  label="Pickup City"
                  value={formData.pickupCity && formData.pickupCountry ? `${formData.pickupCity}, ${formData.pickupCountry}` : ''}
                  onPlaceSelect={(place) =>
                    setFormData({
                      ...formData,
                      pickupCity: place.city,
                      pickupCountry: place.country,
                    })
                  }
                  onManualInput={(value) => {
                    const parts = value.split(',').map(s => s.trim());
                    if (parts.length >= 2) {
                      setFormData({
                        ...formData,
                        pickupCity: parts[0],
                        pickupCountry: parts[1],
                      });
                    }
                  }}
                  placeholder="e.g. Paris, France"
                />

                <PlacesAutocomplete
                  label="Dropoff City"
                  value={formData.dropoffCity && formData.dropoffCountry ? `${formData.dropoffCity}, ${formData.dropoffCountry}` : ''}
                  onPlaceSelect={(place) =>
                    setFormData({
                      ...formData,
                      dropoffCity: place.city,
                      dropoffCountry: place.country,
                    })
                  }
                  onManualInput={(value) => {
                    const parts = value.split(',').map(s => s.trim());
                    if (parts.length >= 2) {
                      setFormData({
                        ...formData,
                        dropoffCity: parts[0],
                        dropoffCountry: parts[1],
                      });
                    }
                  }}
                  placeholder="e.g. Berlin, Germany"
                />
              </div>

              <Input
                type="date"
                label="Needed By Date"
                value={formData.neededBy}
                onChange={(v) => setFormData({ ...formData, neededBy: v })}
              />
            </div>
          )}

          {/* Step 2: Item */}
          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">Item Details</h2>

              <Input
                label="Item Title"
                placeholder="e.g. MacBook Pro 16-inch"
                value={formData.itemTitle}
                onChange={(v) => setFormData({ ...formData, itemTitle: v })}
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Item Category (Select one or more)
                </label>
                <div className="grid md:grid-cols-3 gap-3">
                  {itemCategories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => {
                        const isSelected = formData.itemCategories.includes(category);
                        if (isSelected) {
                          setFormData({
                            ...formData,
                            itemCategories: formData.itemCategories.filter((c) => c !== category),
                          });
                        } else {
                          setFormData({
                            ...formData,
                            itemCategories: [...formData.itemCategories, category],
                          });
                        }
                      }}
                      className={`p-3 rounded-xl border text-sm font-medium transition ${
                        formData.itemCategories.includes(category)
                          ? 'bg-green-600 text-white border-green-600'
                          : 'bg-white hover:bg-gray-50 border-gray-300'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Item Description
                </label>
                <textarea
                  rows={4}
                  value={formData.itemDescription}
                  onChange={(e) =>
                    setFormData({ ...formData, itemDescription: e.target.value })
                  }
                  placeholder="Describe your item (size, value, handling requirements...)"
                  className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-green-500"
                />
              </div>

              <Input
                type="number"
                label="Weight (kg)"
                hint="Estimated weight"
                value={formData.weightKg}
                onChange={(v) => setFormData({ ...formData, weightKg: Number(v) })}
              />
            </div>
          )}

          {/* Step 3: Details */}
          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">Final Details</h2>

              <Input
                type="number"
                label="Budget (USD)"
                hint="Total price you're willing to pay"
                value={formData.budget}
                onChange={(v) => setFormData({ ...formData, budget: Number(v) })}
              />

              <Input
                label="Pickup Address"
                placeholder="Full pickup address"
                value={formData.pickupAddress}
                onChange={(v) => setFormData({ ...formData, pickupAddress: v })}
              />

              <Input
                label="Dropoff Address"
                placeholder="Full dropoff address"
                value={formData.dropoffAddress}
                onChange={(v) => setFormData({ ...formData, dropoffAddress: v })}
              />

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="text-sm text-gray-700">
                  <strong>Note:</strong> Platform fee (15%) and payment processing fees will be added to the total.
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-6 border-t">
            {step > 1 ? (
              <button onClick={handleBack} className="text-gray-600 hover:text-black">
                ← Back
              </button>
            ) : (
              <div />
            )}

            <button
              onClick={handleNext}
              disabled={createRequestMutation.isPending}
              className="bg-green-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {step < 3
                ? 'Continue'
                : createRequestMutation.isPending
                  ? 'Posting...'
                  : 'Post Request'}
            </button>
          </div>
        </Card>
        </div>
      </div>
    </AuthLayout>
  );
}

export default function NewRequestPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    }>
      <NewRequestPageContent />
    </Suspense>
  );
}

function Input({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  hint,
}: {
  label: string;
  value: any;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <div>
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-2 w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-green-500"
      />
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}
