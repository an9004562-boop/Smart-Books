import React, { useState } from 'react';
import { Client } from '../types';
import { Card, Button, Input } from './UIComponents';
import { Save, User, Mail, Phone, MapPin, ChevronLeft, MessageCircle, PhoneCall } from 'lucide-react';

interface ClientFormProps {
  initialData?: Client | null;
  onSave: (client: Client) => void;
  onCancel: () => void;
}

export const ClientForm: React.FC<ClientFormProps> = ({ initialData, onSave, onCancel }) => {
  const [formData, setFormData] = useState<Client>(initialData || {
    id: crypto.randomUUID(),
    name: '',
    email: '',
    phone: '',
    address: '',
  });

  const [errors, setErrors] = useState<{name?: string, email?: string}>({});

  const handleSubmit = () => {
    const newErrors: any = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave(formData);
  };

  const handleCall = () => {
    if (formData.phone) window.location.href = `tel:${formData.phone}`;
  };

  const handleWhatsApp = () => {
    if (formData.phone) {
        // Strip non-numeric characters for WhatsApp API
        const cleanNumber = formData.phone.replace(/[^0-9]/g, '');
        window.open(`https://wa.me/${cleanNumber}`, '_blank');
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6 animate-in slide-in-from-bottom-4 duration-500">
      
      <div className="mb-8">
        <Button variant="ghost" size="sm" onClick={onCancel} className="-ml-3 mb-2 text-slate-500 hover:text-slate-900 group">
             <ChevronLeft className="w-4 h-4 mr-1 group-hover:-translate-x-1 transition-transform" /> Back to Clients
        </Button>
        <div className="flex justify-between items-center">
             <div>
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{initialData ? 'Edit Client Profile' : 'Add New Client'}</h1>
                <p className="text-slate-500 mt-1">Manage contact details and billing information.</p>
             </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden ring-1 ring-slate-200">
          
          {/* Quick Actions Header for Existing Clients */}
          {initialData && formData.phone && (
             <div className="bg-slate-50 border-b border-slate-200 px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                 <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                        {formData.name.substring(0,2).toUpperCase()}
                     </div>
                     <div>
                        <div className="font-semibold text-slate-900">{formData.name}</div>
                        <div className="text-xs text-slate-500">Active Client</div>
                     </div>
                 </div>
                 <div className="flex gap-3">
                    <Button size="sm" variant="outline" icon={PhoneCall} onClick={handleCall} className="bg-white hover:bg-slate-50 text-slate-700">
                        Call
                    </Button>
                    <Button size="sm" variant="outline" icon={MessageCircle} onClick={handleWhatsApp} className="bg-white hover:bg-green-50 text-green-700 border-green-200 hover:border-green-300">
                        WhatsApp
                    </Button>
                 </div>
             </div>
          )}

          <div className="p-8 space-y-8">
                {/* Personal Info */}
                <div>
                   <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-5 pb-2 border-b border-slate-100 flex items-center gap-2">
                      <User className="w-4 h-4 text-blue-500" /> Contact Information
                   </h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div className="space-y-1">
                            <Input 
                                label="Full Name" 
                                value={formData.name} 
                                onChange={e => {
                                    setFormData({...formData, name: e.target.value});
                                    if(errors.name) setErrors({...errors, name: undefined});
                                }} 
                                className={errors.name ? 'border-red-300 focus:ring-red-200' : ''}
                                placeholder="e.g. Acme Corp"
                            />
                            {errors.name && <p className="text-xs text-red-500 font-medium">{errors.name}</p>}
                       </div>
                       
                       <div className="space-y-1">
                            <Input 
                                label="Email Address" 
                                type="email" 
                                value={formData.email} 
                                onChange={e => {
                                    setFormData({...formData, email: e.target.value});
                                    if(errors.email) setErrors({...errors, email: undefined});
                                }}
                                className={errors.email ? 'border-red-300 focus:ring-red-200' : ''}
                                placeholder="e.g. contact@acme.com"
                            />
                            {errors.email && <p className="text-xs text-red-500 font-medium">{errors.email}</p>}
                       </div>
                   </div>
                </div>

                {/* Additional Details */}
                <div>
                   <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-5 pb-2 border-b border-slate-100 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-purple-500" /> Billing Details
                   </h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Input 
                            label="Phone Number" 
                            type="tel"
                            value={formData.phone} 
                            onChange={e => setFormData({...formData, phone: e.target.value})} 
                            placeholder="+1 (555) 000-0000"
                        />
                        
                        <Input 
                            label="Complete Address" 
                            value={formData.address} 
                            onChange={e => setFormData({...formData, address: e.target.value})} 
                            placeholder="Street, City, Zip Code"
                        />
                   </div>
                </div>
          </div>

          <div className="px-8 py-5 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
                <Button variant="outline" onClick={onCancel} className="bg-white">Cancel</Button>
                <Button icon={Save} onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700">
                    {initialData ? 'Update Profile' : 'Save New Client'}
                </Button>
          </div>
      </div>
    </div>
  );
};