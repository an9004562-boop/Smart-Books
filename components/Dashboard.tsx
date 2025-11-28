import React, { useEffect, useState } from 'react';
import { Invoice, Currency } from '../types';
import { Card, Badge, Button } from './UIComponents';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { DollarSign, FileText, Users, TrendingUp, Sparkles } from 'lucide-react';
import { analyzeFinancials } from '../services/geminiService';

interface DashboardProps {
  invoices: Invoice[];
  clientCount: number;
  currency: Currency;
  onNewInvoice: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ invoices, clientCount, currency, onNewInvoice }) => {
  const [aiInsight, setAiInsight] = useState<string>("");
  const [loadingAi, setLoadingAi] = useState(false);

  // Derived Statistics
  const totalRevenue = invoices.reduce((acc, inv) => acc + (inv.status === 'PAID' ? inv.total : 0), 0);
  const totalPending = invoices.reduce((acc, inv) => acc + (inv.status !== 'PAID' ? inv.total : 0), 0);
  const paidInvoices = invoices.filter(i => i.status === 'PAID').length;

  // Helper for Indian Currency Formatting
  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: currency,
        maximumFractionDigits: 0
    }).format(amount);
  }

  // Chart Data Preparation
  const chartData = invoices.reduce((acc: any[], inv) => {
    const date = new Date(inv.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    const existing = acc.find(item => item.name === date);
    if (existing) {
      existing.amount += inv.total;
    } else {
      acc.push({ name: date, amount: inv.total });
    }
    return acc;
  }, []).slice(-7); // Last 7 active days

  const handleAiAnalysis = async () => {
    setLoadingAi(true);
    const result = await analyzeFinancials(invoices);
    setAiInsight(result);
    setLoadingAi(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500">Overview of your business performance</p>
        </div>
        <div className="flex gap-2">
            <Button onClick={handleAiAnalysis} variant="secondary" icon={Sparkles} disabled={loadingAi}>
                {loadingAi ? 'Analyzing...' : 'AI Insights'}
            </Button>
            <Button onClick={onNewInvoice} icon={FileText}>New Invoice</Button>
        </div>
      </div>

      {aiInsight && (
         <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 flex gap-3">
            <Sparkles className="w-5 h-5 text-indigo-600 mt-1 flex-shrink-0" />
            <div>
                <h4 className="font-semibold text-indigo-900 text-sm mb-1">AI Financial Analysis</h4>
                <p className="text-indigo-800 text-sm whitespace-pre-line leading-relaxed">{aiInsight}</p>
            </div>
         </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
            title="Total Revenue" 
            value={formatMoney(totalRevenue)} 
            icon={DollarSign} 
            color="text-green-600" 
            bgColor="bg-green-100" 
        />
        <StatCard 
            title="Pending Payments" 
            value={formatMoney(totalPending)} 
            icon={TrendingUp} 
            color="text-orange-600" 
            bgColor="bg-orange-100"
        />
        <StatCard 
            title="Invoices Paid" 
            value={paidInvoices.toString()} 
            icon={FileText} 
            color="text-blue-600" 
            bgColor="bg-blue-100"
        />
        <StatCard 
            title="Active Clients" 
            value={clientCount.toString()} 
            icon={Users} 
            color="text-purple-600" 
            bgColor="bg-purple-100"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <Card className="lg:col-span-2" title="Revenue Trend">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} tickFormatter={(val) => val.toString()} />
                <Tooltip 
                    cursor={{fill: '#f1f5f9'}}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(val: number) => [formatMoney(val), 'Revenue']}
                />
                <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Recent Activity */}
        <Card title="Recent Invoices">
            <div className="flex flex-col gap-3">
                {invoices.slice().reverse().slice(0, 5).map(inv => (
                    <div key={inv.id} className="flex justify-between items-center p-2 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-slate-100">
                        <div>
                            <div className="font-medium text-sm text-slate-800">{inv.invoiceNumber}</div>
                            <div className="text-xs text-slate-500">{new Date(inv.date).toLocaleDateString('en-IN')}</div>
                        </div>
                        <div className="text-right">
                             <div className="font-bold text-sm text-slate-800">{formatMoney(inv.total)}</div>
                             <Badge type={inv.status === 'PAID' ? 'success' : inv.status === 'UNPAID' ? 'danger' : 'warning'}>
                                {inv.status}
                             </Badge>
                        </div>
                    </div>
                ))}
                {invoices.length === 0 && <div className="text-center text-slate-400 py-8 text-sm">No invoices yet.</div>}
            </div>
        </Card>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color, bgColor }: any) => (
  <Card className="flex items-center p-4">
    <div className={`p-3 rounded-full ${bgColor} mr-4`}>
      <Icon className={`w-6 h-6 ${color}`} />
    </div>
    <div>
      <p className="text-slate-500 text-sm font-medium">{title}</p>
      <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
    </div>
  </Card>
);