"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { unwrapApiData } from "@/lib/api-response";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/auth-layout";
import { PlacesAutocomplete } from "@/components/places-autocomplete";

interface TripFormData {
  originCity: string;
  originCountry: string;
  destCity: string;
  destCountry: string;
  departureDate: string;
  arrivalDate: string;
  transportType: string;
  capacityKg: number;
  pricePerKg: number;
  currency: string;
  notes: string;
  blockedCategories: string[];
}

const steps = [
  { id: 1, title: "Route" },
  { id: 2, title: "Capacity" },
  { id: 3, title: "Items" },
];

export default function NewTripPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState<TripFormData>({
    originCity: "",
    originCountry: "",
    destCity: "",
    destCountry: "",
    departureDate: "",
    arrivalDate: "",
    transportType: "flight",
    capacityKg: 5,
    pricePerKg: 10,
    currency: "USD",
    notes: "",
    blockedCategories: [],
  });

  const mutation = useMutation({
    mutationFn: async (data: TripFormData) => {
      const payload = {
        ...data,
        capacityKg: Number(data.capacityKg),
        pricePerKg: Number(data.pricePerKg),
      };
      const res = await api.post("/trips", payload);
      return unwrapApiData(res.data);
    },
    onSuccess: (data) => {
      alert('Trip posted successfully!');
      router.push(`/trips/${data.id}`);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message;
      alert(Array.isArray(message) ? message.join(', ') : message || 'Failed to create trip');
    },
  });

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
    else mutation.mutate(formData);
  };

  const handleBack = () => setStep(step - 1);

  const itemTypes = [
    "Electronics",
    "Documents",
    "Clothing",
    "Food",
    "Cosmetics",
    "Books",
  ];

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-10">
        {/* HEADER */}
        <div className="mb-10">
          <h1 className="text-4xl font-semibold text-gray-900">Create Trip</h1>
          <p className="text-gray-600 mt-2">
            List your travel route and earn by delivering items along the way.
          </p>
        </div>

        {/* STEPPER */}
        <div className="flex items-center justify-between mb-10">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center w-full">
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 flex items-center justify-center rounded-full text-sm font-semibold transition ${
                    step >= s.id
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-500"
                  }`}
                >
                  {s.id}
                </div>
                <span className="text-xs mt-2 text-gray-600">{s.title}</span>
              </div>

              {i < steps.length - 1 && (
                <div
                  className={`flex-1 h-1 mx-3 rounded ${
                    step > s.id ? "bg-blue-600" : "bg-gray-200"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* CARD */}
        <div className="bg-white rounded-2xl shadow-sm border p-8 space-y-8">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">
                Route & Dates
              </h2>

              <div className="grid md:grid-cols-2 gap-6">
                <PlacesAutocomplete
                  label="Origin City"
                  value={formData.originCity && formData.originCountry ? `${formData.originCity}, ${formData.originCountry}` : ''}
                  onPlaceSelect={(place) =>
                    setFormData({
                      ...formData,
                      originCity: place.city,
                      originCountry: place.country,
                    })
                  }
                  onManualInput={(value) => {
                    const parts = value.split(',').map(s => s.trim());
                    if (parts.length >= 2) {
                      setFormData({
                        ...formData,
                        originCity: parts[0],
                        originCountry: parts[1],
                      });
                    }
                  }}
                  placeholder="e.g. Sydney, Australia"
                />

                <PlacesAutocomplete
                  label="Destination City"
                  value={formData.destCity && formData.destCountry ? `${formData.destCity}, ${formData.destCountry}` : ''}
                  onPlaceSelect={(place) =>
                    setFormData({
                      ...formData,
                      destCity: place.city,
                      destCountry: place.country,
                    })
                  }
                  onManualInput={(value) => {
                    const parts = value.split(',').map(s => s.trim());
                    if (parts.length >= 2) {
                      setFormData({
                        ...formData,
                        destCity: parts[0],
                        destCountry: parts[1],
                      });
                    }
                  }}
                  placeholder="e.g. Tokyo, Japan"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <Input
                  type="date"
                  label="Departure Date"
                  value={formData.departureDate}
                  onChange={(v) =>
                    setFormData({ ...formData, departureDate: v })
                  }
                />

                <Input
                  type="date"
                  label="Arrival Date"
                  value={formData.arrivalDate}
                  onChange={(v) => setFormData({ ...formData, arrivalDate: v })}
                />
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">
                Capacity & Pricing
              </h2>

              <Input
                type="number"
                label="Available Capacity (kg)"
                hint="Min 0.1kg, Max 50kg"
                value={formData.capacityKg}
                onChange={(v) =>
                  setFormData({ ...formData, capacityKg: Number(v) })
                }
              />

              <Input
                type="number"
                label="Price per kg (USD)"
                hint="Typical: $5–20"
                value={formData.pricePerKg}
                onChange={(v) =>
                  setFormData({ ...formData, pricePerKg: Number(v) })
                }
              />
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-800">Items & Notes</h2>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-3 block">
                  Blocked Categories (Optional)
                </label>
                <div className="grid md:grid-cols-3 gap-3">
                  {itemTypes.map((type) => {
                    const blocked = formData.blockedCategories.includes(type);
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          const updated = blocked
                            ? formData.blockedCategories.filter((t) => t !== type)
                            : [...formData.blockedCategories, type];
                          setFormData({
                            ...formData,
                            blockedCategories: updated,
                          });
                        }}
                        className={`p-3 rounded-xl border text-sm font-medium transition ${
                          blocked
                            ? "bg-red-100 text-red-700 border-red-300"
                            : "bg-white hover:bg-gray-50 border-gray-300"
                        }`}
                      >
                        {blocked ? "🚫 " : ""}{type}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      notes: e.target.value,
                    })
                  }
                  placeholder="e.g. Prefer hand-carry only, no liquids, fragile items welcome..."
                  className="mt-2 w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          {/* ACTIONS */}
          <div className="flex items-center justify-between pt-6 border-t">
            {step > 1 ? (
              <button
                onClick={handleBack}
                className="text-gray-600 hover:text-black"
              >
                ← Back
              </button>
            ) : (
              <div />
            )}

            <button
              onClick={handleNext}
              disabled={mutation.isPending}
              className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {step < 3
                ? "Continue"
                : mutation.isPending
                  ? "Posting..."
                  : "Publish Trip"}
            </button>
          </div>
        </div>
        </div>
      </div>
    </AuthLayout>
  );
}

/* ---------------- COMPONENTS ---------------- */

function Input({
  label,
  value,
  onChange,
  type = "text",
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
        className="mt-2 w-full border rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500"
      />
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}
