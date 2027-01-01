'use client';

import React, { useState } from 'react';
import { addressErrors } from '../../lib/validation/order';

export interface ShippingFormData {
  fullName: string;
  email: string;
  phone: string;
  streetAddress: string;
  district: string;
  orderNotes: string;
}

export interface AddressFormProps {
  initialValues?: Partial<ShippingFormData>;
  onSubmit: (data: ShippingFormData) => void;
  isLoading?: boolean;
}

const toValues = (initial?: Partial<ShippingFormData>): ShippingFormData => ({
  fullName: initial?.fullName || '',
  email: initial?.email || '',
  phone: initial?.phone || '',
  streetAddress: initial?.streetAddress || '',
  district: initial?.district || '',
  orderNotes: initial?.orderNotes || '',
});

export function AddressForm({ initialValues, onSubmit, isLoading = false }: AddressFormProps) {
  const [formData, setFormData] = useState<ShippingFormData>(() => toValues(initialValues));
  const [errors, setErrors] = useState<Partial<Record<keyof ShippingFormData, string>>>({});

  const validate = (): boolean => {
    const found = addressErrors({
      customerName: formData.fullName,
      customerPhone: formData.phone,
      customerEmail: formData.email,
      streetAddress: formData.streetAddress,
    });
    const newErrors = {
      fullName: found.customerName,
      phone: found.customerPhone,
      email: found.customerEmail,
      streetAddress: found.streetAddress,
    };
    setErrors(newErrors);
    return Object.keys(found).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof ShippingFormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Name and Phone */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="checkout-fullName" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1">
            Recipient Full Name *
          </label>
          <input
            type="text"
            name="fullName"
            autoComplete="name"
            id="checkout-fullName"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="e.g. Samira Rahman"
            className={`w-full px-3 py-2.5 text-base sm:text-xs bg-white border ${
              errors.fullName ? 'border-[#C53030]' : 'border-neutral-300'
            } rounded-[2px] outline-hidden focus:border-black`}
          />
          {errors.fullName && (
            <p className="text-[10px] text-[#C53030] mt-1 font-medium">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="checkout-phone" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1">
            Mobile Number *
          </label>
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            id="checkout-phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="+880 1712-345678"
            className={`w-full px-3 py-2.5 text-base sm:text-xs bg-white border ${
              errors.phone ? 'border-[#C53030]' : 'border-neutral-300'
            } rounded-[2px] outline-hidden focus:border-black`}
          />
          {errors.phone && (
            <p className="text-[10px] text-[#C53030] mt-1 font-medium">{errors.phone}</p>
          )}
        </div>
      </div>

      {/* Email */}
      <div>
        <label htmlFor="checkout-email" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1">
          Email (optional, to see your order in an account)
        </label>
        <input
          type="email"
          name="email"
          autoComplete="email"
            id="checkout-email"
          value={formData.email}
          onChange={handleChange}
          placeholder="samira.rahman@example.com"
          className={`w-full px-3 py-2.5 text-base sm:text-xs bg-white border ${
            errors.email ? 'border-[#C53030]' : 'border-neutral-300'
          } rounded-[2px] outline-hidden focus:border-black`}
        />
        {errors.email && (
          <p className="text-[10px] text-[#C53030] mt-1 font-medium">{errors.email}</p>
        )}
      </div>

      {/* Street Address */}
      <div>
        <label htmlFor="checkout-streetAddress" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1">
          Complete Delivery Address (House/Road/Area) *
        </label>
        <textarea
          rows={2}
          name="streetAddress"
          autoComplete="street-address"
            id="checkout-streetAddress"
          value={formData.streetAddress}
          onChange={handleChange}
          placeholder="House 14, Road 7, Block D, Banani"
          className={`w-full px-3 py-2 text-base sm:text-xs bg-white border ${
            errors.streetAddress ? 'border-[#C53030]' : 'border-neutral-300'
          } rounded-[2px] outline-hidden focus:border-black`}
        />
        {errors.streetAddress && (
          <p className="text-[10px] text-[#C53030] mt-1 font-medium">{errors.streetAddress}</p>
        )}
      </div>

      <div>
        <label htmlFor="checkout-district" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1">
          District or city (optional)
        </label>
        <input
          type="text"
          name="district"
            id="checkout-district"
          value={formData.district}
          onChange={handleChange}
          placeholder="e.g. Chattogram"
          className="w-full px-3 py-2.5 text-base sm:text-xs bg-white border border-neutral-300 rounded-[2px] outline-hidden focus:border-black"
        />
      </div>

      {/* Delivery Notes */}
      <div>
        <label htmlFor="checkout-orderNotes" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800 mb-1">
          Special Delivery Instructions (Optional)
        </label>
        <input
          type="text"
          name="orderNotes"
            id="checkout-orderNotes"
          value={formData.orderNotes}
          onChange={handleChange}
          placeholder="e.g. Leave with security guard or call upon arrival"
          className="w-full px-3 py-2 text-base sm:text-xs bg-white border border-neutral-300 rounded-[2px] outline-hidden focus:border-black"
        />
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-[#6A1B6D] hover:bg-[#521354] text-white text-xs font-bold uppercase tracking-[0.14em] py-3.5 px-6 rounded-[2px] transition-colors cursor-pointer shadow-xs"
        >
          Continue to delivery area
        </button>
      </div>
    </form>
  );
}
