import { GoogleGenAI, Type } from "@google/genai";
import { Invoice, Client, BusinessProfile } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateInvoiceEmail = async (
  invoice: Invoice,
  client: Client,
  business: BusinessProfile
): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing. Cannot generate email.";

  const prompt = `
    You are an assistant for a business named "${business.name}".
    Draft a polite and professional email to "${client.name}" regarding Invoice #${invoice.invoiceNumber}.
    
    Details:
    - Amount Due: ${business.currency} ${invoice.total.toFixed(2)}
    - Due Date: ${invoice.dueDate}
    - Status: ${invoice.status}
    
    If the status is UNPAID and the due date has passed, make it a gentle reminder.
    If the status is PAID, make it a thank you note.
    Keep it concise.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Could not generate email.";
  } catch (error) {
    console.error("Gemini Email Error:", error);
    return "Error generating email. Please try again.";
  }
};

export const analyzeFinancials = async (invoices: Invoice[]): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing.";

  // Simplify data for token efficiency
  const summary = invoices.map(inv => ({
    date: inv.date,
    amount: inv.total,
    status: inv.status
  }));

  const prompt = `
    Analyze the following invoice data and provide a brief financial insight summary (max 3 bullet points).
    Focus on cash flow, pending payments, and recent trends.
    Data: ${JSON.stringify(summary)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 } // Speed over depth
      }
    });
    return response.text || "No insights available.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Could not analyze data.";
  }
};

export const suggestInvoiceNote = async (items: {name: string}[], businessType: string = "General"): Promise<string> => {
    if (!process.env.API_KEY) return "";

    const itemNames = items.map(i => i.name).join(", ");
    const prompt = `Generate a short, professional "Thank You" note or Terms snippet for an invoice containing these items: ${itemNames}. Business type: ${businessType}. Max 30 words.`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });
        return response.text || "";
    } catch (e) {
        return "";
    }
}