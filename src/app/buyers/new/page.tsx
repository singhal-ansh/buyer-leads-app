'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { csvBuyerSchema } from '@/lib/schema';
import { ZodError } from 'zod';

export default function NewBuyerPage() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: 'Chandigarh',
    propertyType: 'Apartment',
    bhk: '',
    purpose: 'Buy',
    budgetMin: '',
    budgetMax: '',
    timeline: '0-3m',
    source: 'Website',
    status: 'New',
    notes: '',
    tags: ''
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  // Prepare payload
  const payload = {
    ...formData,
    email: formData.email || '',                // ensure string
    bhk: formData.bhk ? formData.bhk : undefined, // only set if valid
    budgetMin: formData.budgetMin ? formData.budgetMin.toString() : undefined,
    budgetMax: formData.budgetMax ? formData.budgetMax.toString() : undefined,
    tags: formData.tags || '',                  // always string
  };

  // ✅ Add this for debugging Zod validation
  try {
    const validated = csvBuyerSchema.parse(payload);
    console.log('Validated payload:', validated);
  } catch (e) {
    if (e instanceof ZodError) {
      console.error('Zod validation errors:', e.issues);
      return; // stop here, don't call API yet
    }
  }

  try {
    const res = await fetch('/api/buyers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) throw data;

    console.log('Buyer created:', data);
  } catch (err) {
    console.error('Failed to create buyer:', err);
  }
};




  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-8">
      <div className="w-full max-w-2xl bg-white rounded-lg shadow p-8 text-gray-900">
        <h1 className="text-2xl font-bold mb-6">Add New Buyer</h1>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Grid of inputs */}
          <div className="grid grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Full Name *</label>
              <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} required className="form-control" />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} className="form-control" />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Phone *</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required className="form-control" />
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700">City *</label>
              <select name="city" value={formData.city} onChange={handleChange} className="form-control">
                <option value="Chandigarh">Chandigarh</option>
                <option value="Mohali">Mohali</option>
                <option value="Zirakpur">Zirakpur</option>
                <option value="Panchkula">Panchkula</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Property Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Property Type *</label>
              <select name="propertyType" value={formData.propertyType} onChange={handleChange} className="form-control">
                <option value="Apartment">Apartment</option>
                <option value="Villa">Villa</option>
                <option value="Plot">Plot</option>
                <option value="Office">Office</option>
                <option value="Retail">Retail</option>
              </select>
            </div>

            {/* BHK */}
            {['Apartment', 'Villa'].includes(formData.propertyType) && (
              <div>
                <label className="block text-sm font-medium text-gray-700">BHK *</label>
                <select name="bhk" value={formData.bhk} onChange={handleChange} required className="form-control">
                  <option value="">Select BHK</option>
                  <option value="1">1 BHK</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4 BHK</option>
                  <option value="Studio">Studio</option>
                </select>
              </div>
            )}

            {/* Purpose */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Purpose *</label>
              <select name="purpose" value={formData.purpose} onChange={handleChange} className="form-control">
                <option value="Buy">Buy</option>
                <option value="Rent">Rent</option>
              </select>
            </div>

            {/* Budget Min */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Budget Min (Lakhs)</label>
              <input type="number" name="budgetMin" value={formData.budgetMin} onChange={handleChange} className="form-control" />
            </div>

            {/* Budget Max */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Budget Max (Lakhs)</label>
              <input type="number" name="budgetMax" value={formData.budgetMax} onChange={handleChange} className="form-control" />
            </div>

            {/* Timeline */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Timeline *</label>
              <select name="timeline" value={formData.timeline} onChange={handleChange} className="form-control">
                <option value="0-3m">0-3 months</option>
                <option value="3-6m">3-6 months</option>
                <option value=">6m">More than 6 months</option>
                <option value="Exploring">Just exploring</option>
              </select>
            </div>

            {/* Source */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Source *</label>
              <select name="source" value={formData.source} onChange={handleChange} className="form-control">
                <option value="Website">Website</option>
                <option value="Referral">Referral</option>
                <option value="Walk-in">Walk-in</option>
                <option value="Call">Call</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Status</label>
              <select name="status" value={formData.status} onChange={handleChange} className="form-control">
                <option value="New">New</option>
                <option value="Qualified">Qualified</option>
                <option value="Contacted">Contacted</option>
                <option value="Visited">Visited</option>
                <option value="Negotiation">Negotiation</option>
                <option value="Converted">Converted</option>
                <option value="Dropped">Dropped</option>
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Tags (comma-separated)</label>
            <input type="text" name="tags" value={formData.tags} onChange={handleChange} placeholder="urgent, premium, etc." className="form-control" />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Notes</label>
            <textarea name="notes" value={formData.notes} onChange={handleChange} rows={3} className="form-control" />
          </div>

          {/* Buttons */}
          <div className="flex gap-4">
            <button type="submit" disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Creating...' : 'Create Buyer'}
            </button>
            <button type="button" onClick={() => router.push('/buyers')} className="bg-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-400">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
