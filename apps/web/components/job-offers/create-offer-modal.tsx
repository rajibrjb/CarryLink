'use client';

import { useState } from 'react';
import { jobOffersApi } from '@/lib/api-job-offers';
import { CreateJobOfferDto } from '@carryspace/shared';
import { Card } from '@/components/ui/card';

interface CreateOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: string;
  requestId: string;
  suggestedPrice?: number;
  onSuccess?: () => void;
}

export function CreateOfferModal({
  isOpen,
  onClose,
  tripId,
  requestId,
  suggestedPrice = 0,
  onSuccess,
}: CreateOfferModalProps) {
  const [proposedPrice, setProposedPrice] = useState<number>(suggestedPrice || 0);
  const [message, setMessage] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const platformFeePercent = 0.15;
  const platformFee = proposedPrice * platformFeePercent;
  const travelerPayout = proposedPrice - platformFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (proposedPrice <= 0) {
      setError('Proposed price must be greater than 0');
      return;
    }

    try {
      setLoading(true);
      const dto: CreateJobOfferDto = {
        tripId,
        requestId,
        proposedPrice,
        message: message || undefined,
      };

      await jobOffersApi.create(dto);
      setProposedPrice(suggestedPrice || 0);
      setMessage('');
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create offer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md shadow-2xl">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Make an Offer</h2>
            <p className="text-xs text-gray-500 mt-1">Set your price for this request</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
            disabled={loading}
          >
            ✕
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 bg-red-50 text-red-700 p-3 rounded text-sm border border-red-200">
            {error}
          </div>
        )}

        {/* Modal Content */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Price Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Proposed Price (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={proposedPrice}
              onChange={(e) => setProposedPrice(parseFloat(e.target.value) || 0)}
              placeholder="Enter your price"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            />
          </div>

          {/* Pricing Breakdown */}
          {proposedPrice > 0 && (
            <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1 border border-gray-200">
              <div className="flex justify-between text-gray-700">
                <span>Your Price:</span>
                <span className="font-medium">${proposedPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span className="text-xs">Platform Fee (15%):</span>
                <span className="text-xs">-${platformFee.toFixed(2)}</span>
              </div>
              <div className="border-t border-gray-300 pt-1 flex justify-between text-green-700 font-semibold">
                <span>You Receive:</span>
                <span>${travelerPayout.toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Message Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Message <span className="text-gray-500">(optional)</span>
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a personal message to your offer..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm h-20 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            />
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 bg-gray-200 text-gray-700 hover:bg-gray-300 py-2 rounded-lg font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={loading || proposedPrice <= 0}
            className="flex-1 bg-blue-600 text-white hover:bg-blue-700 py-2 rounded-lg font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Sending...' : 'Send Offer'}
          </button>
        </div>
      </Card>
    </div>
  );
}
