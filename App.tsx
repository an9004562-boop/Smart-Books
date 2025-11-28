import React, { useState, useEffect } from 'react';
import { AppState, Invoice, Client, Product, BusinessProfile, ViewState, Currency, PaymentStatus, InvoiceStyle } from './types';
import { generateInvoicePDF } from './services/pdfService';
import { generateInvoiceEmail } from './services/geminiService';
import { Dashboard } from './components/Dashboard';
import { InvoiceForm } from './components/InvoiceForm';
import { ClientForm } from './components/ClientForm';
import { Card, Button, Badge, Input, Select, ConfirmModal } from './components/UIComponents';
import { 
  LayoutDashboard, FileText, Users, Package, Settings, 
  Menu, X, Plus, Download, Send, Search, Edit, Trash2, Mail, Phone, Save, MessageCircle, PhoneCall, Share2, Upload, Image as ImageIcon
} from 'lucide-react';

// --- MOCK DATA FOR INITIALIZATION (INDIAN CONTEXT) ---
const INITIAL_BUSINESS: BusinessProfile = {
  id: 'biz_1',
  name: 'TechFlow India Pvt. Ltd.',
  email: 'accounts@techflow.in',
  phone: '+91 98765 43210',
  address: '402, StartUp Hub, Koramangala, Bangalore, KA - 560034',
  taxLabel: 'GSTIN',
  taxRate: 18,
  currency: Currency.INR
};

const App: React.FC = () => {
  // --- STATE ---
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [business, setBusiness] = useState<BusinessProfile>(INITIAL_BUSINESS);
  
  const [currentView, setCurrentView] = useState<ViewState>('DASHBOARD');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | undefined>();
  const [selectedClientId, setSelectedClientId] = useState<string | undefined>();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Modal State
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    type: 'INVOICE' | 'CLIENT' | null;
    id: string | null;
  }>({ isOpen: false, type: null, id: null });

  // --- PERSISTENCE ---
  useEffect(() => {
    const loadData = () => {
      const savedInv = localStorage.getItem('invoices');
      const savedCli = localStorage.getItem('clients');
      const savedProd = localStorage.getItem('products');
      const savedBiz = localStorage.getItem('business');
      
      if (savedInv) setInvoices(JSON.parse(savedInv));
      if (savedCli) setClients(JSON.parse(savedCli));
      if (savedProd) setProducts(JSON.parse(savedProd));
      if (savedBiz) setBusiness(JSON.parse(savedBiz));
      
      // Seed data if empty (Indian Context)
      if (!savedCli) {
        setClients([
            { id: 'c1', name: 'Sharma Enterprises', email: 'billing@sharmaent.com', phone: '+91 99887 76655', address: '12, MG Road, Mumbai, MH' },
            { id: 'c2', name: 'Creative Solutions', email: 'rahul@creative.io', phone: '+91 88776 65544', address: 'Sector 18, Noida, UP' }
        ]);
      }
      if (!savedProd) {
        setProducts([
            { id: 'p1', name: 'Web Development Service', price: 5000, unit: 'hr', stock: 999 },
            { id: 'p2', name: 'Annual Maintenance Contract (AMC)', price: 25000, unit: 'yr', stock: 999 }
        ]);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    localStorage.setItem('invoices', JSON.stringify(invoices));
    localStorage.setItem('clients', JSON.stringify(clients));
    localStorage.setItem('products', JSON.stringify(products));
    localStorage.setItem('business', JSON.stringify(business));
  }, [invoices, clients, products, business]);

  // --- LOGIC ---
  const getNextInvoiceNumber = () => {
    // Regex to find 'INV-XXX' pattern
    const numbers = invoices
      .map(inv => {
        const parts = inv.invoiceNumber.split('-');
        if (parts.length === 2 && !isNaN(Number(parts[1]))) {
            return Number(parts[1]);
        }
        return 0;
      });

    const maxNum = numbers.length > 0 ? Math.max(...numbers) : 0;
    return `INV-${String(maxNum + 1).padStart(3, '0')}`;
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        // Validate size (e.g., < 2MB)
        if (file.size > 2 * 1024 * 1024) {
            alert("File size too large. Please upload an image under 2MB.");
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setBusiness(prev => ({ ...prev, logoUrl: reader.result as string }));
        };
        reader.readAsDataURL(file);
    }
  };

  // --- INVOICE ACTIONS ---
  const handleSaveInvoice = (inv: Invoice) => {
    if (selectedInvoiceId) {
      setInvoices(invoices.map(i => i.id === inv.id ? inv : i));
    } else {
      setInvoices([...invoices, inv]);
    }
    setCurrentView('INVOICES');
    setSelectedInvoiceId(undefined);
  };

  const confirmDeleteInvoice = (id: string) => {
    setDeleteModal({ isOpen: true, type: 'INVOICE', id });
  };

  const confirmDeleteClient = (id: string) => {
    setDeleteModal({ isOpen: true, type: 'CLIENT', id });
  };

  const executeDelete = () => {
    if (deleteModal.type === 'INVOICE' && deleteModal.id) {
        setInvoices(invoices.filter(i => i.id !== deleteModal.id));
    } else if (deleteModal.type === 'CLIENT' && deleteModal.id) {
        setClients(clients.filter(c => c.id !== deleteModal.id));
        // Optional: Do we remove invoices associated? For now, we keep history.
    }
    setDeleteModal({ isOpen: false, type: null, id: null });
  };

  const handleDownloadPDF = async (inv: Invoice) => {
    const client = clients.find(c => c.id === inv.clientId) || clients[0];
    await generateInvoicePDF(inv, business, client);
  };

  const handleShareWhatsApp = async (inv: Invoice) => {
    const client = clients.find(c => c.id === inv.clientId);
    
    if (!client || !client.phone) {
        alert("This client does not have a phone number saved.");
        return;
    }

    // 1. Trigger PDF Download so user has it ready
    await generateInvoicePDF(inv, business, client);

    // 2. Prepare Message
    const cleanPhone = client.phone.replace(/[^0-9]/g, '');
    const amount = formatCurrency(inv.total);
    const message = 
`Hello ${client.name},

Here is the invoice *${inv.invoiceNumber}* from ${business.name}.

*Date:* ${inv.date}
*Amount Due:* ${amount}
*Due Date:* ${inv.dueDate}

I have attached the PDF file below. Please let us know if you have any questions.

Thank you!`;

    // 3. Open WhatsApp
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleAiEmail = async (inv: Invoice) => {
    const client = clients.find(c => c.id === inv.clientId);
    if (!client) return alert("Client not found");
    alert("Generating AI Draft...");
    const draft = await generateInvoiceEmail(inv, client, business);
    prompt("Copy this email draft:", draft);
  };

  // --- CLIENT ACTIONS ---
  const handleSaveClient = (client: Client) => {
    if (selectedClientId) {
      setClients(clients.map(c => c.id === client.id ? client : c));
    } else {
      setClients([...clients, client]);
    }
    setCurrentView('CLIENTS');
    setSelectedClientId(undefined);
  };

  // --- HELPER ---
  const formatCurrency = (amount: number) => {
      return new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: business.currency,
          maximumFractionDigits: 0
      }).format(amount);
  };

  // --- NAVIGATION COMPONENT ---
  const SidebarItem = ({ view, icon: Icon, label }: { view: ViewState, icon: any, label: string }) => (
    <button
      onClick={() => { 
          // Reset selections when changing main views
          if(['DASHBOARD', 'INVOICES', 'CLIENTS', 'INVENTORY', 'SETTINGS'].includes(view)) {
             setSelectedInvoiceId(undefined);
             setSelectedClientId(undefined);
          }
          setCurrentView(view); 
          if (window.innerWidth < 768) setIsSidebarOpen(false); 
      }}
      className={`w-full flex items-center px-4 py-3 text-sm font-medium transition-colors ${
        currentView === view || (view === 'INVOICES' && ['CREATE_INVOICE', 'EDIT_INVOICE'].includes(currentView)) || (view === 'CLIENTS' && ['CREATE_CLIENT', 'EDIT_CLIENT'].includes(currentView))
          ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-600' 
          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
      }`}
    >
      <Icon className="w-5 h-5 mr-3" />
      {label}
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* CONFIRMATION MODAL */}
      <ConfirmModal 
        isOpen={deleteModal.isOpen} 
        onClose={() => setDeleteModal({ isOpen: false, type: null, id: null })} 
        onConfirm={executeDelete} 
        title={deleteModal.type === 'INVOICE' ? 'Delete Invoice?' : 'Delete Client?'}
        message={deleteModal.type === 'INVOICE' 
            ? 'Are you sure you want to delete this invoice? This action cannot be undone.' 
            : 'Are you sure you want to delete this client profile? Their contact details will be removed.'}
        type="danger"
      />

      {/* SIDEBAR */}
      <aside 
        className={`fixed md:relative z-20 h-full w-64 bg-white border-r border-slate-200 shadow-xl md:shadow-none transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-br from-white to-blue-50">
          <div className="flex items-center gap-2 text-blue-700 font-bold text-xl tracking-tight">
             <div className="w-8 h-8 bg-blue-600 text-white rounded-lg flex items-center justify-center text-lg shadow-lg shadow-blue-500/30">S</div>
             SmartBooks
          </div>
          <button className="md:hidden" onClick={() => setIsSidebarOpen(false)}><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <nav className="mt-6 space-y-1">
          <SidebarItem view="DASHBOARD" icon={LayoutDashboard} label="Dashboard" />
          <SidebarItem view="INVOICES" icon={FileText} label="Invoices" />
          <SidebarItem view="CLIENTS" icon={Users} label="Clients" />
          <SidebarItem view="INVENTORY" icon={Package} label="Inventory" />
          <SidebarItem view="SETTINGS" icon={Settings} label="Settings" />
        </nav>
        <div className="absolute bottom-0 w-full p-6 border-t border-slate-100 bg-slate-50/50">
           <div className="text-xs font-semibold text-slate-400 text-center uppercase tracking-wider mb-1">Status</div>
           <div className="flex items-center justify-center gap-2 text-xs text-green-600 font-medium">
             <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
             System Online
           </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* TOP BAR */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
           <div className="flex items-center">
             <button className="md:hidden p-2 -ml-2 text-slate-600 mr-2" onClick={() => setIsSidebarOpen(true)}>
               <Menu className="w-6 h-6" />
             </button>
             <div className="text-sm font-semibold text-slate-700 hidden md:block">
               {business.name}
             </div>
           </div>
           
           <div className="flex items-center gap-4">
              <Button size="sm" variant="ghost" className="hidden md:flex" icon={Plus} onClick={() => { setSelectedInvoiceId(undefined); setCurrentView('CREATE_INVOICE'); }}>
                Quick Invoice
              </Button>
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-xs ring-2 ring-white shadow-md overflow-hidden">
                {business.logoUrl ? (
                    <img src={business.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                    business.name.substring(0,2).toUpperCase()
                )}
              </div>
           </div>
        </header>

        {/* VIEW AREA */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50/50">
          
          {currentView === 'DASHBOARD' && (
            <Dashboard 
              invoices={invoices} 
              clientCount={clients.length} 
              currency={business.currency}
              onNewInvoice={() => { setSelectedInvoiceId(undefined); setCurrentView('CREATE_INVOICE'); }}
            />
          )}

          {(currentView === 'CREATE_INVOICE' || currentView === 'EDIT_INVOICE') && (
            <InvoiceForm 
              initialData={
                selectedInvoiceId 
                  ? invoices.find(i => i.id === selectedInvoiceId) 
                  : {
                      id: crypto.randomUUID(),
                      invoiceNumber: getNextInvoiceNumber(),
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
                  }
              }
              clients={clients}
              products={products}
              business={business}
              onSave={handleSaveInvoice}
              onCancel={() => setCurrentView('INVOICES')}
            />
          )}

          {(currentView === 'CREATE_CLIENT' || currentView === 'EDIT_CLIENT') && (
            <ClientForm
              initialData={selectedClientId ? clients.find(c => c.id === selectedClientId) : null}
              onSave={handleSaveClient}
              onCancel={() => setCurrentView('CLIENTS')}
            />
          )}

          {currentView === 'INVOICES' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
                  <p className="text-slate-500 text-sm">Manage and track your billing documents</p>
                </div>
                <Button icon={Plus} onClick={() => { setSelectedInvoiceId(undefined); setCurrentView('CREATE_INVOICE'); }}>
                  Create New
                </Button>
              </div>

              <Card noPadding className="shadow-lg shadow-slate-200/50 border-0 ring-1 ring-slate-100">
                 <div className="overflow-x-auto">
                   <table className="w-full text-left text-sm text-slate-600">
                     <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b border-slate-200">
                       <tr>
                         <th className="px-6 py-4">Number</th>
                         <th className="px-6 py-4">Client</th>
                         <th className="px-6 py-4">Date</th>
                         <th className="px-6 py-4">Amount</th>
                         <th className="px-6 py-4">Status</th>
                         <th className="px-6 py-4 text-right">Actions</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100">
                       {invoices.length === 0 ? (
                         <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">No invoices found. Create one to get started.</td></tr>
                       ) : (
                         invoices.map(inv => {
                           const clientName = clients.find(c => c.id === inv.clientId)?.name || 'Unknown';
                           return (
                             <tr key={inv.id} className="hover:bg-blue-50/50 transition-colors group">
                               <td className="px-6 py-4 font-medium text-slate-900">{inv.invoiceNumber}</td>
                               <td className="px-6 py-4 font-medium">{clientName}</td>
                               <td className="px-6 py-4 text-slate-500">{inv.date}</td>
                               <td className="px-6 py-4 font-mono font-medium text-slate-800">{formatCurrency(inv.total)}</td>
                               <td className="px-6 py-4">
                                 <Badge type={inv.status === 'PAID' ? 'success' : inv.status === 'UNPAID' ? 'danger' : 'warning'}>
                                   {inv.status}
                                 </Badge>
                               </td>
                               <td className="px-6 py-4 text-right">
                                 <div className="flex justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => { setSelectedInvoiceId(inv.id); setCurrentView('EDIT_INVOICE'); }} className="p-1.5 rounded-md hover:bg-blue-100 text-blue-600 transition-colors" title="Edit"><Edit className="w-4 h-4" /></button>
                                    <button onClick={() => handleDownloadPDF(inv)} className="p-1.5 rounded-md hover:bg-green-100 text-green-600 transition-colors" title="Download PDF"><Download className="w-4 h-4" /></button>
                                    <button onClick={() => handleShareWhatsApp(inv)} className="p-1.5 rounded-md hover:bg-green-100 text-green-700 transition-colors" title="Share on WhatsApp"><Share2 className="w-4 h-4" /></button>
                                    <button onClick={() => confirmDeleteInvoice(inv.id)} className="p-1.5 rounded-md hover:bg-red-100 text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                                 </div>
                               </td>
                             </tr>
                           );
                         })
                       )}
                     </tbody>
                   </table>
                 </div>
              </Card>
            </div>
          )}

          {currentView === 'CLIENTS' && (
            <div className="space-y-6 animate-in fade-in duration-300">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Clients</h1>
                        <p className="text-slate-500 text-sm">Directory of your customers</p>
                    </div>
                    <Button icon={Plus} onClick={() => { setSelectedClientId(undefined); setCurrentView('CREATE_CLIENT'); }}>Add Client</Button>
                </div>
                
                {clients.length === 0 ? (
                    <Card className="text-center py-12 text-slate-400">
                        <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p>No clients yet. Add one to start invoicing.</p>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {clients.map(c => (
                            <div key={c.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow duration-300 overflow-hidden flex flex-col group">
                                <div className="p-6 flex-1">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                                            {c.name.substring(0,2).toUpperCase()}
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                             <button onClick={() => { setSelectedClientId(c.id); setCurrentView('EDIT_CLIENT'); }} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-blue-600"><Edit className="w-4 h-4" /></button>
                                             <button onClick={() => confirmDeleteClient(c.id)} className="p-1.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                    <h3 className="font-bold text-lg text-slate-900 mb-1">{c.name}</h3>
                                    <div className="space-y-2 mt-3 text-sm text-slate-500">
                                        <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> {c.email}</div>
                                        <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> {c.phone}</div>
                                    </div>
                                    {/* Action Buttons */}
                                    {c.phone && (
                                        <div className="grid grid-cols-2 gap-3 mt-4">
                                            <a 
                                                href={`tel:${c.phone}`}
                                                className="flex items-center justify-center gap-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 py-2 rounded-lg hover:bg-slate-100 transition-colors"
                                            >
                                                <PhoneCall className="w-3 h-3" /> Call
                                            </a>
                                            <a 
                                                href={`https://wa.me/${c.phone.replace(/[^0-9]/g, '')}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center justify-center gap-2 text-xs font-medium text-green-700 bg-green-50 border border-green-200 py-2 rounded-lg hover:bg-green-100 transition-colors"
                                            >
                                                <MessageCircle className="w-3 h-3" /> WhatsApp
                                            </a>
                                        </div>
                                    )}
                                </div>
                                <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 text-xs text-center text-slate-400 font-medium cursor-pointer hover:bg-blue-50 hover:text-blue-600 transition-colors" onClick={() => { setSelectedClientId(c.id); setCurrentView('EDIT_CLIENT'); }}>
                                    View Details
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
          )}

          {currentView === 'INVENTORY' && (
             <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400 animate-in fade-in duration-500">
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <Package className="w-10 h-10 text-slate-300" />
                </div>
                <h2 className="text-xl font-semibold text-slate-700">Inventory Management</h2>
                <p className="max-w-xs text-center mt-2">Track stock levels and manage services in future updates.</p>
             </div>
          )}

           {currentView === 'SETTINGS' && (
             <div className="max-w-xl mx-auto animate-in slide-in-from-bottom-4 duration-500">
                <h1 className="text-2xl font-bold text-slate-900 mb-6">Settings</h1>
                <Card title="Business Profile" className="shadow-lg shadow-slate-200/50 border-0 ring-1 ring-slate-100">
                    <div className="space-y-6">
                        {/* Logo Upload Section */}
                        <div>
                             <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Business Logo</label>
                             <div className="flex items-center gap-4">
                                <div className="w-20 h-20 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                                    {business.logoUrl ? (
                                        <img src={business.logoUrl} alt="Logo Preview" className="w-full h-full object-contain" />
                                    ) : (
                                        <ImageIcon className="w-8 h-8 text-slate-300" />
                                    )}
                                </div>
                                <div className="flex flex-col gap-2">
                                    <div className="relative">
                                        <input 
                                            type="file" 
                                            id="logo-upload" 
                                            accept="image/*" 
                                            className="hidden" 
                                            onChange={handleLogoChange}
                                        />
                                        <label htmlFor="logo-upload">
                                            <Button variant="outline" size="sm" icon={Upload} className="cursor-pointer bg-white" as="span">
                                                Upload Logo
                                            </Button>
                                        </label>
                                    </div>
                                    {business.logoUrl && (
                                        <button 
                                            onClick={() => setBusiness({...business, logoUrl: undefined})}
                                            className="text-xs text-red-500 hover:text-red-700 font-medium text-left"
                                        >
                                            Remove Logo
                                        </button>
                                    )}
                                    <p className="text-xs text-slate-400">Recommended: Square PNG, max 2MB.</p>
                                </div>
                             </div>
                        </div>

                        <div className="h-px bg-slate-100"></div>

                        <Input label="Business Name" value={business.name} onChange={e => setBusiness({...business, name: e.target.value})} />
                        <Input label="Email" value={business.email} onChange={e => setBusiness({...business, email: e.target.value})} />
                        <Input label="Phone" value={business.phone} onChange={e => setBusiness({...business, phone: e.target.value})} />
                        <Input label="Address" value={business.address} onChange={e => setBusiness({...business, address: e.target.value})} />
                        <Input label="Tax Label" value={business.taxLabel} onChange={e => setBusiness({...business, taxLabel: e.target.value})} placeholder="e.g. GSTIN" />
                        <div className="grid grid-cols-2 gap-4">
                            <Input label="Default Tax Rate (%)" type="number" value={business.taxRate} onChange={e => setBusiness({...business, taxRate: Number(e.target.value)})} />
                            <Select label="Currency" value={business.currency} onChange={e => setBusiness({...business, currency: e.target.value as Currency})}>
                                {Object.values(Currency).map(c => <option key={c} value={c}>{c}</option>)}
                            </Select>
                        </div>
                        <Button className="mt-4 w-full" onClick={() => alert("Settings Saved!")} icon={Save}>Save Business Profile</Button>
                    </div>
                </Card>
             </div>
          )}

        </div>
      </main>
    </div>
  );
};

export default App;