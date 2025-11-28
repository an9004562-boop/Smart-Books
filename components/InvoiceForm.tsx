import React, { useState, useEffect } from 'react';
import { Invoice, Client, Product, InvoiceItem, PaymentStatus, BusinessProfile, InvoiceStyle } from '../types';
import { Card, Button, Input, Select, Badge, ConfirmModal } from './UIComponents';
import { Plus, Trash2, Save, Wand2, Calendar, User, FileText, ChevronLeft, CreditCard, Hash, Palette, Check } from 'lucide-react';
import { suggestInvoiceNote } from '../services/geminiService';

interface InvoiceFormProps {
  initialData?: Invoice | null;
  clients: Client[];
  products: Product[];
  business: BusinessProfile;
  onSave: (invoice: Invoice) => void;
  onCancel: () => void;
}

// Interactive Element Wrapper for Preview
const PreviewElement = ({ label, children, className = '' }: { label: string, children: React.ReactNode, className?: string }) => (
    <div className={`cursor-help hover:ring-1 hover:ring-blue-400 hover:bg-blue-50/30 transition-all rounded-[1px] ${className}`} title={label}>
        {children}
    </div>
);

// Detailed Preview Component
const StylePreview = ({ style, invoice, business, client }: { style: InvoiceStyle, invoice: Invoice, business: BusinessProfile, client?: Client }) => {
    const isClassic = style === InvoiceStyle.CLASSIC;
    const isBold = style === InvoiceStyle.BOLD;
    const isTech = style === InvoiceStyle.TECH;
    const isMinimal = style === InvoiceStyle.MINIMAL;
    const isModern = style === InvoiceStyle.MODERN;
    const isRefrens = style === InvoiceStyle.REFRENS;
    
    const clientName = client?.name || "Client Name";
    const clientAddress = client?.address || "Client Address";
    const currency = business.currency;

    // Base container mimicking A4 paper aspect ratio
    return (
        <div className={`
            absolute bottom-full mb-3 left-1/2 -translate-x-1/2 z-50
            w-[240px] aspect-[1/1.414] bg-white shadow-2xl rounded-sm border border-slate-200 
            flex flex-col text-[6px] leading-tight overflow-hidden
            animate-in fade-in zoom-in-95 duration-200 origin-bottom
            ${isClassic ? 'font-serif' : isTech ? 'font-mono' : 'font-sans'}
        `}>
            
            {/* --- REFRENS STYLE --- */}
            {isRefrens && (
                 <div className="h-full flex flex-col p-3">
                    {/* Header */}
                    <div className="flex justify-between items-start mb-3">
                        <div className="w-1/2">
                            <PreviewElement label="Business Name">
                                <div className="font-bold text-[10px] text-slate-800">{business.name}</div>
                                <div className="text-[5px] text-slate-500 leading-tight mt-0.5">{business.address}</div>
                            </PreviewElement>
                        </div>
                        <div className="text-right w-1/2">
                            <div className="text-[12px] font-bold text-slate-600 mb-1">INVOICE</div>
                            <PreviewElement label="Meta Data">
                                <div className="text-slate-500">Invoice #: {invoice.invoiceNumber}</div>
                                <div className="text-slate-500">Date: {invoice.date}</div>
                            </PreviewElement>
                        </div>
                    </div>
                    
                    <div className="h-px bg-slate-200 mb-3"></div>

                    {/* Client Section - Boxed */}
                    <div className="bg-slate-100 p-2 mb-3 rounded-[1px] w-2/3">
                        <div className="font-bold text-slate-600 text-[5px] mb-0.5 uppercase">Bill To</div>
                        <PreviewElement label="Client">
                            <div className="font-bold text-slate-900">{clientName}</div>
                            <div className="text-slate-500">{clientAddress}</div>
                        </PreviewElement>
                    </div>

                    {/* Table */}
                    <div className="flex-1">
                        <div className="bg-slate-600 text-white p-1 flex justify-between font-bold mb-1">
                            <span>Items</span>
                            <span>Amount</span>
                        </div>
                        <div className="space-y-1 border-b border-slate-200 pb-2 mb-2">
                             {[1, 2].map(i => (
                                <div key={i} className="flex justify-between border-b border-slate-50 pb-0.5 text-slate-700">
                                    <span>Item {i}</span>
                                    <span>{currency} 0.00</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer - Sign & Total */}
                    <div className="flex justify-between items-end mt-auto">
                        <div className="w-1/2">
                            <div className="text-[5px] text-slate-400 mb-4">Terms & Conditions Apply</div>
                            <div className="w-16 h-8 bg-slate-50 border border-slate-200 flex items-center justify-center text-[4px] text-slate-300">QR Code</div>
                        </div>
                        <div className="w-1/2 text-right">
                             <div className="text-slate-500 mb-1">Total: <span className="text-slate-900 font-bold">{currency} {invoice.total.toFixed(2)}</span></div>
                             <div className="mt-4 border-t border-slate-400 pt-1 text-[5px] text-slate-500">Authorized Signatory</div>
                        </div>
                    </div>
                 </div>
            )}

            {/* --- MODERN STYLE --- */}
            {isModern && (
                <div className="h-full flex flex-col">
                    {/* Header */}
                    <div className="p-3 pb-0">
                        <div className="flex justify-between items-start mb-2">
                             <div className="flex flex-col gap-1">
                                <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-[5px]">
                                    {business.name.substring(0,1)}
                                </div>
                                <PreviewElement label="Business Name">
                                    <div className="text-slate-800 font-bold text-[8px]">{business.name}</div>
                                    <div className="text-[5px] text-slate-500">{business.email}</div>
                                </PreviewElement>
                             </div>
                             <div className="text-right">
                                <div className="text-slate-100 font-bold text-[16px] leading-none select-none">INVOICE</div>
                                <PreviewElement label="Invoice Meta">
                                    <div className="text-slate-700 font-bold text-[7px] mt-1">#{invoice.invoiceNumber}</div>
                                    <div className="text-[5px] text-slate-400">Date: {invoice.date}</div>
                                </PreviewElement>
                             </div>
                        </div>
                        <div className="h-px bg-slate-100 my-2 w-full"></div>
                    </div>
                    
                    {/* Client Section */}
                    <div className="px-3 mb-2">
                        <div className="text-blue-600 font-bold text-[6px] mb-0.5">BILL TO</div>
                        <PreviewElement label="Client Details">
                            <div className="font-bold text-slate-700">{clientName}</div>
                            <div className="text-slate-500 w-20 truncate">{clientAddress}</div>
                        </PreviewElement>
                    </div>

                    {/* Table */}
                    <div className="flex-1 px-3">
                        <div className="bg-blue-600 text-white p-1 flex justify-between rounded-[1px] mb-1 font-bold">
                            <span>Item Description</span>
                            <span>Total</span>
                        </div>
                        <div className="space-y-1">
                            {[1, 2].map(i => (
                                <div key={i} className="flex justify-between border-b border-slate-50 pb-0.5 text-slate-600">
                                    <PreviewElement label="Line Item" className="flex-1"><span>Service Item {i}</span></PreviewElement>
                                    <span>{currency} 0.00</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer Totals */}
                    <div className="p-3 pt-0 text-right">
                        <div className="border-t border-slate-100 pt-1 inline-block min-w-[60px]">
                            <PreviewElement label="Total Amount">
                                <div className="flex justify-between gap-2 text-[6px] font-bold text-slate-800">
                                    <span>Total:</span>
                                    <span>{currency} {invoice.total.toFixed(2)}</span>
                                </div>
                            </PreviewElement>
                        </div>
                    </div>
                </div>
            )}

            {/* --- BOLD STYLE --- */}
            {isBold && (
                <div className="h-full flex flex-col">
                    {/* Dark Header */}
                    <div className="bg-slate-900 text-white p-3 h-16 relative mb-4">
                        <PreviewElement label="Business Name">
                            <div className="font-bold text-[10px] mb-0.5">{business.name}</div>
                            <div className="text-[5px] text-slate-400">{business.email}</div>
                        </PreviewElement>
                        
                        <div className="absolute bottom-1 left-3 text-[18px] font-bold text-white/5 pointer-events-none">INVOICE</div>

                        {/* Floating Box */}
                        <div className="absolute top-2 right-3 bg-white text-slate-900 p-1.5 rounded-[1px] w-20 shadow-md">
                            <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-[6px]">#{invoice.invoiceNumber}</span>
                                <span className="text-[5px] text-slate-400">{invoice.date}</span>
                            </div>
                            <PreviewElement label="Grand Total">
                                <div className="text-[5px] text-slate-400 uppercase">Amount Due</div>
                                <div className="font-bold text-[8px] text-slate-900">{currency} {invoice.total.toFixed(2)}</div>
                            </PreviewElement>
                        </div>
                    </div>
                    
                    <div className="px-3 mb-3">
                        <div className="font-bold text-[6px] text-slate-900 mb-0.5">BILL TO:</div>
                        <PreviewElement label="Client Details">
                            <div className="text-slate-700">{clientName}</div>
                            <div className="text-slate-500">{clientAddress}</div>
                        </PreviewElement>
                    </div>

                    <div className="px-3 flex-1">
                         <div className="bg-slate-900 text-white p-1 flex justify-between font-bold mb-1 rounded-[1px]">
                            <span>ITEM</span>
                            <span>TOTAL</span>
                        </div>
                        <div className="space-y-1">
                            <div className="flex justify-between border-b border-slate-200 pb-0.5 text-slate-700"><span>Product A</span><span>100.00</span></div>
                            <div className="flex justify-between border-b border-slate-200 pb-0.5 text-slate-700"><span>Product B</span><span>200.00</span></div>
                        </div>
                    </div>
                </div>
            )}

            {/* --- CLASSIC STYLE --- */}
            {isClassic && (
                <div className="p-4 text-center h-full flex flex-col">
                    <PreviewElement label="Business Info" className="mb-2">
                        <div className="font-bold text-[10px] uppercase tracking-widest text-slate-900">{business.name}</div>
                        <div className="text-[5px] text-slate-500">{business.address}</div>
                    </PreviewElement>

                    <div className="border-b border-double border-slate-300 mb-0.5 w-full"></div>
                    <div className="border-b border-slate-300 mb-3 w-full"></div>
                    
                    <div className="flex justify-between text-left mb-4">
                        <div className="w-1/2 pr-2 border-r border-slate-100">
                             <div className="font-bold text-[7px] mb-1">INVOICE DETAILS</div>
                             <div className="text-slate-600">Ref: #{invoice.invoiceNumber}</div>
                             <div className="text-slate-600">Date: {invoice.date}</div>
                        </div>
                        <div className="w-1/2 pl-2">
                             <div className="font-bold text-[7px] mb-1">BILL TO</div>
                             <PreviewElement label="Client Details">
                                <div className="font-serif italic text-slate-800">{clientName}</div>
                                <div className="text-slate-500">{clientAddress}</div>
                             </PreviewElement>
                        </div>
                    </div>

                    <div className="border-t border-b border-slate-800 py-1 flex justify-between font-bold px-1 mb-1 bg-slate-50">
                        <span>Description</span>
                        <span>Amount</span>
                    </div>
                     <div className="space-y-1 px-1 text-left flex-1">
                        <div className="flex justify-between"><span>Consulting</span><span>{currency} 500.00</span></div>
                     </div>
                     
                     <div className="text-right border-t border-slate-300 pt-2 mt-auto">
                        <span className="font-bold mr-2">Total:</span>
                        <span className="font-bold">{currency} {invoice.total.toFixed(2)}</span>
                     </div>
                </div>
            )}

            {/* --- MINIMAL STYLE --- */}
            {isMinimal && (
                <div className="p-4 h-full flex flex-col">
                    <div className="flex justify-between mb-6">
                        <PreviewElement label="From" className="w-1/2">
                            <div className="text-slate-400 text-[5px]">From:</div>
                            <div className="font-bold text-slate-900">{business.name}</div>
                        </PreviewElement>
                        <PreviewElement label="To" className="w-1/2 text-right">
                             <div className="text-slate-400 text-[5px]">To:</div>
                             <div className="font-bold text-slate-900">{clientName}</div>
                        </PreviewElement>
                    </div>
                    
                    <div className="text-[18px] font-bold mb-4 tracking-tight text-slate-900">Invoice.</div>
                    
                    <div className="mb-2">
                        <span className="text-slate-400 mr-2">#{invoice.invoiceNumber}</span>
                        <span className="text-slate-400">{invoice.date}</span>
                    </div>

                    <div className="border-t border-slate-200 pt-2 flex justify-between text-slate-400 uppercase tracking-widest text-[5px] mb-1">
                        <span>Item</span>
                        <span>Amount</span>
                    </div>
                     <div className="flex justify-between font-medium text-slate-900 flex-1">
                        <span>Creative Service</span>
                        <span>{currency} {invoice.total.toFixed(2)}</span>
                    </div>
                    
                    <div className="border-t border-slate-900 pt-2 flex justify-between font-bold">
                        <span>Total Due</span>
                        <span>{currency} {invoice.total.toFixed(2)}</span>
                    </div>
                </div>
            )}

            {/* --- TECH STYLE --- */}
            {isTech && (
                 <div className="p-0 bg-slate-50 h-full flex flex-col font-mono text-slate-800">
                    <div className="bg-slate-900 text-green-500 p-1 text-[5px] flex justify-between items-center mb-2">
                        <span>>>> SYSTEM_ONLINE</span>
                        <span>PROT_V2</span>
                    </div>
                    
                    <div className="px-2 mb-2">
                        <div className="text-[10px] font-bold mb-1">INVOICE: #{invoice.invoiceNumber}</div>
                        <div className="text-[5px] text-slate-500">TS: {invoice.date}</div>
                    </div>

                    <div className="mx-2 mb-3 border border-slate-800 bg-white p-1 relative">
                        <div className="absolute top-0 bottom-0 left-[50%] w-px bg-slate-800"></div>
                        <div className="flex">
                            <div className="w-1/2 pr-1">
                                <div className="font-bold text-[5px] mb-1">[ SOURCE ]</div>
                                <div className="truncate">{business.name}</div>
                            </div>
                            <div className="w-1/2 pl-1">
                                <div className="font-bold text-[5px] mb-1">[ TARGET ]</div>
                                <PreviewElement label="Client">
                                    <div className="truncate">{clientName}</div>
                                </PreviewElement>
                            </div>
                        </div>
                    </div>
                    
                    <div className="px-2 flex-1">
                        <div className="bg-slate-200 p-1 flex justify-between font-bold mb-1 text-[5px] border-y border-slate-300">
                            <span>// TASK_ID</span>
                            <span>// COST</span>
                        </div>
                        <div className="px-1 space-y-1 text-[5px]">
                            <div className="flex justify-between"><span>> DEV_OPS</span><span>{currency} 150</span></div>
                            <div className="flex justify-between"><span>> FE_CODE</span><span>{currency} 350</span></div>
                        </div>
                    </div>
                    
                    <div className="p-2 pt-0 text-right">
                         <div className="bg-slate-100 border border-slate-300 p-1 inline-block">
                             <div className="font-bold text-[7px] text-slate-900">EXEC_TOTAL: {currency} {invoice.total.toFixed(0)}</div>
                         </div>
                         <div className="text-[5px] text-slate-400 mt-1 text-center">>>> END_OF_FILE</div>
                    </div>
                 </div>
            )}

            {/* Style Label Tag */}
            <div className="absolute bottom-0 w-full bg-white/90 backdrop-blur-sm border-t border-slate-100 text-[6px] text-slate-500 font-medium text-center py-1 flex justify-between px-3">
                <span>{style} Preview</span>
                <span className="text-blue-500">Hover for details</span>
            </div>
        </div>
    )
}

export const InvoiceForm: React.FC<InvoiceFormProps> = ({ initialData, clients, products, business, onSave, onCancel }) => {
  const [formData, setFormData] = useState<Invoice>(initialData || {
    id: crypto.randomUUID(),
    invoiceNumber: `INV-${Date.now().toString().slice(-4)}`,
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    clientId: '',
    items: [],
    subTotal: 0,
    taxTotal: 0,
    total: 0,
    status: PaymentStatus.DRAFT,
    notes: '',
    style: InvoiceStyle.MODERN
  });

  const [aiLoading, setAiLoading] = useState(false);
  const [hoveredStyle, setHoveredStyle] = useState<InvoiceStyle | null>(null);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  
  const selectedClient = clients.find(c => c.id === formData.clientId);

  // Recalculate totals whenever items change
  useEffect(() => {
    const sub = formData.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const tax = formData.items.reduce((acc, item) => acc + (item.price * item.quantity * (item.taxRate / 100)), 0);
    setFormData(prev => ({ ...prev, subTotal: sub, taxTotal: tax, total: sub + tax }));
  }, [formData.items]);

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { id: crypto.randomUUID(), name: '', quantity: 1, price: 0, taxRate: business.taxRate }]
    }));
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const removeItem = (index: number) => {
    // Check if item has data to prevent accidental loss
    const item = formData.items[index];
    if (item.name || item.price > 0) {
        setItemToDelete(index);
    } else {
        // Safe to delete immediately if empty
        executeRemoveItem(index);
    }
  };

  const executeRemoveItem = (index: number) => {
    setFormData(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));
    setItemToDelete(null);
  }

  const handleProductSelect = (index: number, productId: string) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      const newItems = [...formData.items];
      newItems[index] = {
        ...newItems[index],
        productId: product.id,
        name: product.name,
        price: product.price,
      };
      setFormData({ ...formData, items: newItems });
    }
  };

  const handleAiNote = async () => {
    if (formData.items.length === 0) return;
    setAiLoading(true);
    const note = await suggestInvoiceNote(formData.items);
    setFormData(prev => ({...prev, notes: note}));
    setAiLoading(false);
  }

  // Style definitions for the UI selector
  const invoiceStyles = [
    { id: InvoiceStyle.REFRENS, label: 'Professional', class: 'bg-slate-600 border-slate-700 text-white', text: 'Pr' },
    { id: InvoiceStyle.MODERN, label: 'Modern', class: 'bg-blue-600 border-blue-600', text: 'Aa' },
    { id: InvoiceStyle.CLASSIC, label: 'Classic', class: 'bg-white border-slate-300 text-slate-800 font-serif', text: 'Tn' },
    { id: InvoiceStyle.BOLD, label: 'Bold', class: 'bg-slate-900 border-black', text: 'Bb' },
    { id: InvoiceStyle.MINIMAL, label: 'Minimal', class: 'bg-slate-50 border-slate-200 text-slate-600', text: 'Mm' },
    { id: InvoiceStyle.TECH, label: 'Tech', class: 'bg-green-500 border-green-600 font-mono', text: '<>' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <ConfirmModal 
        isOpen={itemToDelete !== null}
        onClose={() => setItemToDelete(null)}
        onConfirm={() => itemToDelete !== null && executeRemoveItem(itemToDelete)}
        title="Remove Item?"
        message="Are you sure you want to remove this line item? You will lose the entered details."
        type="warning"
        confirmText="Remove"
      />

      {/* Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8 border-b border-slate-200 pb-6">
        <div>
            <Button variant="ghost" size="sm" onClick={onCancel} className="-ml-3 mb-2 text-slate-500 hover:text-slate-900 group">
                <ChevronLeft className="w-4 h-4 mr-1 group-hover:-translate-x-1 transition-transform" /> Back to Invoices
            </Button>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                {initialData ? 'Edit Invoice' : 'Create New Invoice'}
            </h1>
            <p className="text-slate-500 mt-1">Manage invoice details, items, and status.</p>
        </div>
        <div className="flex items-center gap-3">
            <Button variant="outline" onClick={onCancel} className="bg-white">Discard</Button>
            <Button icon={Save} onClick={() => onSave(formData)} className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20">Save Invoice</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Left Column: Form Content */}
        <div className="xl:col-span-2 space-y-8">
            
            {/* Section 1: Invoice Details & Client */}
            <Card className="ring-1 ring-slate-200 shadow-sm p-6 md:p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                    {/* Invoice Info */}
                    <div className="space-y-5">
                        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 mb-4">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                                <Hash className="w-4 h-4" />
                            </div>
                            <h3 className="font-semibold text-slate-900">Invoice Details</h3>
                        </div>
                        
                        <Input 
                            label="Invoice Number" 
                            value={formData.invoiceNumber} 
                            onChange={e => setFormData({...formData, invoiceNumber: e.target.value})} 
                            className="font-mono"
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <Input label="Issue Date" type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
                            <Input label="Due Date" type="date" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} />
                        </div>
                    </div>

                    {/* Client Info */}
                    <div className="space-y-5">
                        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 mb-4">
                             <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                                <User className="w-4 h-4" />
                            </div>
                            <h3 className="font-semibold text-slate-900">Customer</h3>
                        </div>

                        <Select 
                            label="Bill To"
                            value={formData.clientId}
                            onChange={e => setFormData({...formData, clientId: e.target.value})}
                        >
                            <option value="">Select a Client...</option>
                            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </Select>
                        
                        {selectedClient ? (
                             <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-sm space-y-1">
                                <div className="font-semibold text-slate-900">{selectedClient.name}</div>
                                <div className="text-slate-500">{selectedClient.email}</div>
                                <div className="text-slate-500">{selectedClient.phone}</div>
                                <div className="text-slate-500 truncate pt-1">{selectedClient.address}</div>
                             </div>
                        ) : (
                            <div className="rounded-xl border-2 border-dashed border-slate-200 p-6 flex flex-col items-center justify-center text-center text-slate-400">
                                <User className="w-8 h-8 mb-2 opacity-50" />
                                <span className="text-xs font-medium">No Client Selected</span>
                            </div>
                        )}
                    </div>
                </div>
            </Card>

            {/* Section 2: Line Items */}
            <Card className="ring-1 ring-slate-200 shadow-sm overflow-hidden" noPadding>
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                        Items & Services
                        <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full font-medium">{formData.items.length}</span>
                    </h3>
                    <Button variant="ghost" size="sm" onClick={addItem} icon={Plus} className="text-blue-600 hover:bg-blue-50">Add Item</Button>
                </div>
                
                <div className="overflow-x-auto">
                    <div className="min-w-[600px]">
                         {/* Table Header */}
                        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-slate-100/50 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                            <div className="col-span-5">Description</div>
                            <div className="col-span-2 text-right">Qty</div>
                            <div className="col-span-2 text-right">Price</div>
                            <div className="col-span-2 text-right">Tax %</div>
                            <div className="col-span-1"></div>
                        </div>

                        {/* List Items */}
                        <div className="divide-y divide-slate-100">
                            {formData.items.map((item, idx) => (
                                <div key={item.id} className="grid grid-cols-12 gap-4 items-start px-6 py-4 hover:bg-slate-50/80 transition-colors group">
                                    <div className="col-span-5 space-y-2">
                                         <select 
                                            className="w-full text-xs text-slate-500 border border-slate-200 rounded p-1 mb-1 focus:ring-2 focus:ring-blue-100 outline-none"
                                            onChange={(e) => handleProductSelect(idx, e.target.value)}
                                            value={item.productId || ""}
                                        >
                                            <option value="">Select product template...</option>
                                            {products.map(p => <option key={p.id} value={p.id}>{p.name} - {business.currency}{p.price}</option>)}
                                        </select>
                                        <input 
                                            className="w-full font-medium text-slate-900 bg-transparent border-b border-slate-200 focus:border-blue-500 outline-none pb-1 transition-all placeholder:text-slate-300"
                                            placeholder="Item name or description"
                                            value={item.name}
                                            onChange={e => updateItem(idx, 'name', e.target.value)}
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <input type="number" className="w-full text-right bg-slate-50 border border-slate-200 rounded-md px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all" min="1" value={item.quantity} onChange={e => updateItem(idx, 'quantity', Number(e.target.value))} />
                                    </div>
                                    <div className="col-span-2">
                                        <div className="relative">
                                            <span className="absolute left-2 top-1.5 text-slate-400 text-xs">{business.currency}</span>
                                            <input type="number" className="w-full text-right bg-slate-50 border border-slate-200 rounded-md pl-6 pr-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all" min="0" value={item.price} onChange={e => updateItem(idx, 'price', Number(e.target.value))} />
                                        </div>
                                    </div>
                                    <div className="col-span-2">
                                        <div className="relative">
                                            <input type="number" className="w-full text-right bg-slate-50 border border-slate-200 rounded-md pr-6 pl-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all" value={item.taxRate} onChange={e => updateItem(idx, 'taxRate', Number(e.target.value))} />
                                            <span className="absolute right-2 top-1.5 text-slate-400 text-xs">%</span>
                                        </div>
                                    </div>
                                    <div className="col-span-1 flex justify-end">
                                        <button onClick={() => removeItem(idx)} className="text-slate-300 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-all">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {formData.items.length === 0 && (
                                <div className="py-12 text-center text-slate-400">
                                    <p>No items added yet.</p>
                                    <Button variant="ghost" size="sm" onClick={addItem} className="mt-2 text-blue-600 hover:text-blue-700">Add your first item</Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                
                {formData.items.length > 0 && (
                    <div className="p-4 bg-slate-50 border-t border-slate-200">
                         <Button variant="outline" onClick={addItem} className="w-full border-dashed border-2 py-2 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-all">
                            <Plus className="w-4 h-4 mr-2" /> Add Another Line Item
                         </Button>
                    </div>
                )}
            </Card>

            {/* Section 3: Notes */}
            <Card className="ring-1 ring-slate-200 shadow-sm p-6">
                 <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-slate-900">Notes & Terms</h3>
                    <Button size="sm" variant="secondary" className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-0" icon={Wand2} onClick={handleAiNote} disabled={aiLoading}>
                        {aiLoading ? 'Generating...' : 'AI Auto-Draft'}
                    </Button>
                </div>
                <textarea 
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all placeholder:text-slate-400 resize-y min-h-[120px]" 
                    placeholder="Enter payment terms, thank you notes, or other comments..."
                    value={formData.notes}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                />
            </Card>
        </div>

        {/* Right Column: Status & Summary */}
        <div className="space-y-6">
            
            {/* Status Card */}
            <Card className="ring-1 ring-slate-200 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-4">
                    <CreditCard className="w-5 h-5 text-slate-400" />
                    <h3 className="font-semibold text-slate-900">Payment Status</h3>
                </div>
                <Select 
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value as PaymentStatus})}
                    className={`font-semibold py-2.5 ${
                        formData.status === 'PAID' ? 'text-green-600 bg-green-50 border-green-200' : 
                        formData.status === 'UNPAID' ? 'text-red-600 bg-red-50 border-red-200' : 'text-orange-600 bg-orange-50 border-orange-200'
                    }`}
                >
                    {Object.values(PaymentStatus).map(s => <option key={s} value={s}>{s}</option>)}
                </Select>
            </Card>

             {/* Style Selector Card */}
             <Card className="ring-1 ring-slate-200 shadow-sm p-6 !overflow-visible">
                <div className="flex items-center gap-2 mb-4">
                    <Palette className="w-5 h-5 text-slate-400" />
                    <h3 className="font-semibold text-slate-900">PDF Style</h3>
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 relative">
                    {invoiceStyles.map((style) => (
                        <div 
                            key={style.id} 
                            className="relative group"
                            onMouseEnter={() => setHoveredStyle(style.id)}
                            onMouseLeave={() => setHoveredStyle(null)}
                        >
                            <button
                                onClick={() => setFormData({...formData, style: style.id})}
                                className={`
                                    w-full relative flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200 outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500
                                    ${formData.style === style.id 
                                        ? 'border-blue-600 bg-blue-50/50' 
                                        : 'border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm'
                                    }
                                `}
                                type="button"
                            >
                                <div className={`w-10 h-10 rounded-lg shadow-sm mb-2 flex items-center justify-center text-xs font-bold ${style.class} ${style.id === InvoiceStyle.CLASSIC || style.id === InvoiceStyle.MINIMAL ? '' : 'text-white'}`}>
                                    {style.text}
                                </div>
                                <span className={`text-xs font-medium ${formData.style === style.id ? 'text-blue-700' : 'text-slate-600'}`}>
                                    {style.label}
                                </span>
                                {formData.style === style.id && (
                                    <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                                        <Check className="w-2.5 h-2.5" />
                                    </div>
                                )}
                            </button>
                            
                            {/* Hover Preview Tooltip */}
                            {hoveredStyle === style.id && (
                                <StylePreview style={style.id} invoice={formData} business={business} client={selectedClient} />
                            )}
                        </div>
                    ))}
                </div>
            </Card>

            {/* Summary Card (Dark) */}
            <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl shadow-slate-900/10 ring-1 ring-slate-950/5 relative overflow-hidden">
                {/* Decorative background blob */}
                <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-blue-500 rounded-full blur-3xl opacity-20"></div>
                <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-32 h-32 bg-purple-500 rounded-full blur-3xl opacity-20"></div>

                <h3 className="relative text-sm font-semibold text-slate-400 uppercase tracking-wider mb-6 border-b border-slate-800 pb-4">
                    Invoice Summary
                </h3>
                
                <div className="relative space-y-4">
                    <div className="flex justify-between items-center text-slate-300 text-sm">
                        <span>Subtotal</span>
                        <span className="font-mono">{business.currency} {formData.subTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300 text-sm">
                        <span>Tax</span>
                        <span className="font-mono">{business.currency} {formData.taxTotal.toFixed(2)}</span>
                    </div>
                    
                    <div className="h-px bg-slate-800 my-4"></div>
                    
                    <div className="flex justify-between items-end">
                        <span className="font-bold text-lg">Total Due</span>
                        <div className="text-right">
                             <div className="font-bold text-3xl font-mono text-white tracking-tight">{business.currency} {formData.total.toFixed(2)}</div>
                             <div className="text-xs text-slate-400 mt-1">Includes all taxes</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Helper Info */}
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                <div className="flex items-start gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600 mt-0.5">
                        <FileText className="w-4 h-4" />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-blue-900 mb-1">Pro Tip</h4>
                        <p className="text-xs text-blue-700 leading-relaxed">
                            Use the AI Auto-Draft button in the notes section to quickly generate professional terms based on the items you've added.
                        </p>
                    </div>
                </div>
            </div>

        </div>
      </div>
    </div>
  );
};