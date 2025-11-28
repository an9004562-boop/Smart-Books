export enum PaymentStatus {
  DRAFT = 'DRAFT',
  UNPAID = 'UNPAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  PAID = 'PAID',
}

export enum Currency {
  INR = 'INR',
  USD = 'USD',
  EUR = 'EUR',
  GBP = 'GBP',
}

export enum InvoiceStyle {
  MODERN = 'MODERN',
  CLASSIC = 'CLASSIC',
  BOLD = 'BOLD',
  MINIMAL = 'MINIMAL',
  TECH = 'TECH',
  REFRENS = 'REFRENS'
}

export interface BusinessProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  taxLabel: string; // e.g., GSTIN, VAT
  taxRate: number;
  currency: Currency;
  logoUrl?: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  unit: string;
  stock: number;
}

export interface InvoiceItem {
  id: string;
  productId?: string; // Optional if ad-hoc item
  name: string;
  quantity: number;
  price: number;
  taxRate: number; // Percentage
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string; // ISO Date
  dueDate: string; // ISO Date
  clientId: string;
  items: InvoiceItem[];
  subTotal: number;
  taxTotal: number;
  total: number;
  status: PaymentStatus;
  notes?: string;
  aiGeneratedNotes?: string;
  style: InvoiceStyle;
}

export type ViewState = 
  | 'DASHBOARD' 
  | 'INVOICES' 
  | 'CREATE_INVOICE' 
  | 'EDIT_INVOICE' 
  | 'CLIENTS' 
  | 'CREATE_CLIENT' 
  | 'EDIT_CLIENT' 
  | 'INVENTORY' 
  | 'SETTINGS';

export interface AppState {
  business: BusinessProfile;
  clients: Client[];
  products: Product[];
  invoices: Invoice[];
  currentView: ViewState;
  selectedInvoiceId?: string;
}