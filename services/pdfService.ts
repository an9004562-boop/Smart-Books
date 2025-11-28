import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { Invoice, BusinessProfile, Client, InvoiceStyle } from '../types';

// Helper to generate QR Code Data URL
const generateQR = async (text: string): Promise<string> => {
  try {
    return await QRCode.toDataURL(text, { width: 100, margin: 1, color: { dark: '#000000', light: '#ffffff' } });
  } catch (err) {
    console.error("QR Gen Error", err);
    return '';
  }
};

// Helper to load image dimensions for proper aspect ratio rendering
const getImageProperties = (dataUrl: string): Promise<{ w: number, h: number }> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = dataUrl;
        img.onload = () => resolve({ w: img.width, h: img.height });
        img.onerror = (e) => reject(e);
    });
};

// Helper to draw logo while preserving aspect ratio within a bounding box
const drawLogo = async (doc: jsPDF, logoUrl: string, x: number, y: number, maxWidth: number, maxHeight: number) => {
    try {
        const { w, h } = await getImageProperties(logoUrl);
        // Calculate scaling factor to fit within max width/height
        const scale = Math.min(maxWidth / w, maxHeight / h);
        const finalW = w * scale;
        const finalH = h * scale;
        
        doc.addImage(logoUrl, x, y, finalW, finalH);
        return { width: finalW, height: finalH };
    } catch (e) {
        console.error("Failed to load logo", e);
        return { width: 0, height: 0 };
    }
};

// PDF Fonts generally do not support the Unicode Rupee Symbol (₹) without custom font files.
// To ensure professional compatibility, we use 'Rs.' for Indian contexts or the currency code for others.
const getSafeCurrency = (currency: string) => {
    return currency === 'INR' ? 'Rs.' : currency;
}

export const generateInvoicePDF = async (invoice: Invoice, business: BusinessProfile, client: Client) => {
  const doc = new jsPDF();
  const style = invoice.style || InvoiceStyle.MODERN;
  
  // QR Content: Standardized payment string (UPI compatible format or generic text)
  const qrText = `upi://pay?pa=${business.phone}&pn=${encodeURIComponent(business.name)}&am=${invoice.total.toFixed(2)}&cu=${business.currency}&tn=Invoice${invoice.invoiceNumber}`;
  const qrDataUrl = await generateQR(qrText);

  // Switch based on Style (now async)
  switch (style) {
    case InvoiceStyle.REFRENS:
      await drawRefrens(doc, invoice, business, client, qrDataUrl);
      break;
    case InvoiceStyle.CLASSIC:
      await drawClassic(doc, invoice, business, client, qrDataUrl);
      break;
    case InvoiceStyle.BOLD:
      await drawBold(doc, invoice, business, client, qrDataUrl);
      break;
    case InvoiceStyle.MINIMAL:
      await drawMinimal(doc, invoice, business, client, qrDataUrl);
      break;
    case InvoiceStyle.TECH:
      await drawTech(doc, invoice, business, client, qrDataUrl);
      break;
    case InvoiceStyle.MODERN:
    default:
      await drawModern(doc, invoice, business, client, qrDataUrl);
      break;
  }

  doc.save(`Invoice-${invoice.invoiceNumber}.pdf`);
};

// --- STYLE IMPLEMENTATIONS ---

const drawRefrens = async (doc: jsPDF, invoice: Invoice, business: BusinessProfile, client: Client, qrUrl: string) => {
  const currencySymbol = getSafeCurrency(business.currency);
  const primaryColor = [71, 85, 105]; // Slate 600 - Professional Grey/Blue
  const accentColor = [241, 245, 249]; // Slate 100 - Light Grey Background

  doc.setFont("helvetica", "normal");
  
  // 1. Header Section
  let yOffset = 20;

  // Logo Logic
  if (business.logoUrl) {
      await drawLogo(doc, business.logoUrl, 14, 10, 30, 30);
      yOffset = 45; // Move text down if logo exists
  }

  // Business Name (Left)
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 41, 59); // Slate 800
  doc.text(business.name, 14, yOffset);

  // Business Meta (Left)
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139); // Slate 500
  doc.text(business.address, 14, yOffset + 6, { maxWidth: 80 });
  doc.text(`${business.phone}  •  ${business.email}`, 14, yOffset + 14);
  if (business.taxLabel) {
    doc.text(`${business.taxLabel}: ${business.taxRate}%`, 14, yOffset + 19);
  }

  // Invoice Label & Details (Right)
  // Ensure "INVOICE" stays at top right regardless of logo
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("INVOICE", 196, 20, { align: "right" });

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  
  const metaStartX = 140;
  doc.text("Invoice #:", metaStartX, 30);
  doc.text(invoice.invoiceNumber, 196, 30, { align: "right" });
  
  doc.text("Date:", metaStartX, 35);
  doc.text(invoice.date, 196, 35, { align: "right" });
  
  doc.text("Due Date:", metaStartX, 40);
  doc.text(invoice.dueDate, 196, 40, { align: "right" });

  // Divider
  // Move divider down if logo pushed text down
  const dividerY = Math.max(50, yOffset + 25);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(14, dividerY, 196, dividerY);

  // 2. Client Section (Boxed style often seen in Refrens)
  // Gray box background for 'Bill To'
  const boxY = dividerY + 5;
  doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.rect(14, boxY, 90, 30, 'F');
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(71, 85, 105);
  doc.text("BILL TO", 18, boxY + 6);
  
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42); // Slate 900
  doc.text(client.name, 18, boxY + 12);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(client.address, 18, boxY + 17, { maxWidth: 80 });
  
  // 3. Table
  const tableRows = invoice.items.map(item => [
      item.name,
      item.quantity,
      `${currencySymbol} ${item.price.toFixed(2)}`,
      `${item.taxRate}%`,
      `${currencySymbol} ${(item.quantity * item.price * (1 + item.taxRate/100)).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: boxY + 35,
    head: [["Items", "Quantity", "Rate", "Tax", "Amount"]],
    body: tableRows,
    theme: 'grid',
    headStyles: { 
        fillColor: primaryColor, 
        textColor: [255, 255, 255], 
        fontStyle: 'bold',
        halign: 'left'
    },
    styles: { 
        font: "helvetica",
        fontSize: 9, 
        cellPadding: 4, 
        textColor: [51, 65, 85],
        lineColor: [226, 232, 240],
        lineWidth: 0.1
    },
    columnStyles: {
        0: { cellWidth: 'auto' },
        4: { halign: 'right', fontStyle: 'bold' }
    }
  });

  addTotalsAndFooter(doc, invoice, business, qrUrl, accentColor);
};

const drawModern = async (doc: jsPDF, invoice: Invoice, business: BusinessProfile, client: Client, qrUrl: string) => {
  const primaryColor = [37, 99, 235]; // Blue 600
  const secondaryColor = [30, 41, 59]; // Slate 800
  const textMuted = [100, 116, 139];   // Slate 500
  const currencySymbol = getSafeCurrency(business.currency);

  // 1. Header Layout
  
  let textX = 35;
  if (business.logoUrl) {
      await drawLogo(doc, business.logoUrl, 14, 15, 20, 20);
      textX = 40; // Adjust text slightly right to not overlap if logo is wide
  } else {
      // Placeholder Circle
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.circle(20, 20, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(business.name.substring(0, 1).toUpperCase(), 20, 23.5, { align: 'center' });
  }

  // Business Name & Details (Left)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text(business.name, textX, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.text(business.email, textX, 26);
  doc.text(business.phone, textX, 30);
  if (business.taxLabel) {
      doc.text(`${business.taxLabel}: ${business.taxRate}%`, textX, 34);
  }

  // Invoice Meta (Right)
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(226, 232, 240); // Very light grey for watermark feel
  doc.text("INVOICE", 196, 25, { align: "right" });

  doc.setFontSize(11);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text(`#${invoice.invoiceNumber}`, 196, 35, { align: "right" });

  doc.setFontSize(9);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.setFont("helvetica", "normal");
  doc.text(`Issued: ${invoice.date}`, 196, 40, { align: "right" });
  doc.text(`Due: ${invoice.dueDate}`, 196, 44, { align: "right" });

  // Divider
  doc.setDrawColor(241, 245, 249);
  doc.setLineWidth(1);
  doc.line(14, 50, 196, 50);

  // 2. Client Section
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("BILL TO", 14, 60);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text(client.name, 14, 66);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.text(client.address, 14, 71, { maxWidth: 80 });
  doc.text(client.email, 14, 80); // Fixed position, assumes address isn't huge

  // 3. Items Table
  const tableRows = invoice.items.map(item => [
      item.name,
      item.quantity,
      `${currencySymbol} ${item.price.toFixed(2)}`,
      `${item.taxRate}%`,
      `${currencySymbol} ${(item.quantity * item.price * (1 + item.taxRate/100)).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: 90,
    head: [["Item Description", "Qty", "Price", "Tax", "Total"]],
    body: tableRows,
    theme: 'grid',
    headStyles: { 
        fillColor: [255, 255, 255], 
        textColor: primaryColor, 
        fontStyle: 'bold', 
        lineWidth: { bottom: 0.5 },
        lineColor: [226, 232, 240]
    },
    styles: { 
        font: "helvetica",
        fontSize: 9, 
        cellPadding: 4, 
        textColor: secondaryColor,
        lineColor: [241, 245, 249],
        lineWidth: { bottom: 0.5 }
    },
    columnStyles: {
        0: { cellWidth: 'auto' },
        4: { halign: 'right', fontStyle: 'bold' }
    }
  });

  addTotalsAndFooter(doc, invoice, business, qrUrl);
};

const drawClassic = async (doc: jsPDF, invoice: Invoice, business: BusinessProfile, client: Client, qrUrl: string) => {
  const currencySymbol = getSafeCurrency(business.currency);
  // Traditional Serif look
  doc.setFont("times", "roman");
  
  let yStart = 25;
  // Logo Centered
  if (business.logoUrl) {
      // Assume page width 210. Center is 105. Max width 30.
      await drawLogo(doc, business.logoUrl, 105 - 15, 10, 30, 30);
      yStart = 45;
  }

  // Centered Header
  doc.setFontSize(28);
  doc.setTextColor(0, 0, 0);
  doc.text(business.name.toUpperCase(), 105, yStart, { align: 'center' });
  
  doc.setFontSize(10);
  doc.text(business.address, 105, yStart + 7, { align: 'center' });
  doc.text(`${business.taxLabel || 'Tax ID'}: ${business.phone} • ${business.email}`, 105, yStart + 12, { align: 'center' });

  // Separator
  const lineY = yStart + 20;
  doc.setLineWidth(0.5);
  doc.line(20, lineY, 190, lineY);
  doc.line(20, lineY + 2, 190, lineY + 2);

  // Invoice Details
  const detailsY = lineY + 15;
  doc.setFontSize(12);
  doc.text("INVOICE", 20, detailsY);
  doc.setFontSize(10);
  doc.text(`Reference: #${invoice.invoiceNumber}`, 20, detailsY + 6);
  doc.text(`Date: ${invoice.date}`, 20, detailsY + 11);

  // Client Details (Right Aligned relative to center or right)
  doc.text("BILL TO:", 140, detailsY);
  doc.setFont("times", "bold");
  doc.text(client.name, 140, detailsY + 6);
  doc.setFont("times", "roman");
  doc.text(client.address, 140, detailsY + 11, { maxWidth: 50 });

  // Table
  const tableRows = invoice.items.map(item => [
      item.name,
      item.quantity,
      `${currencySymbol} ${item.price.toFixed(2)}`,
      `${item.taxRate}%`,
      `${currencySymbol} ${(item.quantity * item.price * (1 + item.taxRate/100)).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: detailsY + 25,
    head: [["Description", "Quantity", "Unit Price", "Tax", "Line Total"]],
    body: tableRows,
    theme: 'plain',
    styles: { font: 'times', fontSize: 10, lineColor: [0,0,0], lineWidth: 0 },
    headStyles: { 
        fillColor: [255, 255, 255], 
        textColor: [0, 0, 0], 
        fontStyle: 'bold', 
        lineWidth: { bottom: 0.5, top: 0.5 } 
    },
    columnStyles: {
        4: { halign: 'right' }
    }
  });

  addTotalsAndFooter(doc, invoice, business, qrUrl);
};

const drawBold = async (doc: jsPDF, invoice: Invoice, business: BusinessProfile, client: Client, qrUrl: string) => {
  const bgDark = [15, 23, 42]; // Slate 900
  const currencySymbol = getSafeCurrency(business.currency);

  // Massive Dark Header
  doc.setFillColor(bgDark[0], bgDark[1], bgDark[2]);
  doc.rect(0, 0, 210, 70, 'F');

  let textX = 14;
  if (business.logoUrl) {
      await drawLogo(doc, business.logoUrl, 14, 15, 25, 25);
      textX = 45;
  }

  // Business Name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.setTextColor(255, 255, 255);
  doc.text(business.name, textX, 25);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(203, 213, 225);
  doc.text(business.email, textX, 32);

  // Big 'INVOICE'
  doc.setFontSize(40);
  doc.setTextColor(255, 255, 255, 0.1); // Transparent-ish if supported, else light grey
  doc.text("INVOICE", 14, 60);

  // Info Box (Floating on dark background)
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(120, 10, 80, 50, 2, 2, 'F');
  
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.text("INVOICE #", 125, 20);
  doc.setFont("helvetica", "bold");
  doc.text(invoice.invoiceNumber, 160, 20);
  
  doc.setFont("helvetica", "normal");
  doc.text("DATE", 125, 30);
  doc.text(invoice.date, 160, 30);

  doc.text("AMOUNT DUE", 125, 45);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(bgDark[0], bgDark[1], bgDark[2]);
  doc.text(`${currencySymbol} ${invoice.total.toFixed(2)}`, 125, 52);

  // Client Section
  doc.setTextColor(0,0,0);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("BILL TO:", 14, 85);
  doc.setFont("helvetica", "normal");
  doc.text(client.name, 14, 91);
  doc.text(client.address, 14, 96);

  // Table
  const tableRows = invoice.items.map(item => [
      item.name,
      item.quantity,
      `${currencySymbol} ${item.price.toFixed(2)}`,
      `${item.taxRate}%`,
      `${currencySymbol} ${(item.quantity * item.price * (1 + item.taxRate/100)).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: 110,
    head: [["ITEM", "QTY", "RATE", "TAX", "TOTAL"]],
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: bgDark, textColor: [255,255,255], fontStyle: 'bold' },
    styles: { cellPadding: 3, fontSize: 10 },
    columnStyles: { 4: { halign: 'right', fontStyle: 'bold' } }
  });

  addTotalsAndFooter(doc, invoice, business, qrUrl);
};

const drawMinimal = async (doc: jsPDF, invoice: Invoice, business: BusinessProfile, client: Client, qrUrl: string) => {
  const currencySymbol = getSafeCurrency(business.currency);
  doc.setFont("helvetica", "normal");
  
  let yStart = 20;
  if (business.logoUrl) {
      await drawLogo(doc, business.logoUrl, 14, 10, 25, 25);
      yStart = 45;
  }

  // Very sparse header
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text("From:", 14, yStart);
  doc.setTextColor(0, 0, 0);
  doc.text(business.name, 14, yStart + 5);
  
  doc.setTextColor(100, 100, 100);
  doc.text("To:", 100, yStart);
  doc.setTextColor(0, 0, 0);
  doc.text(client.name, 100, yStart + 5);

  const titleY = Math.max(50, yStart + 20);
  doc.setFontSize(40);
  doc.text("Invoice.", 14, titleY);

  doc.setFontSize(10);
  doc.text(`#${invoice.invoiceNumber}`, 14, titleY + 10);
  doc.text(invoice.date, 40, titleY + 10);

  // Divider
  doc.setDrawColor(0,0,0);
  doc.setLineWidth(0.1);
  doc.line(14, titleY + 15, 196, titleY + 15);

  // Table
  const tableRows = invoice.items.map(item => [
      item.name,
      item.quantity,
      `${currencySymbol} ${item.price.toFixed(2)}`,
      `${item.taxRate}%`,
      `${currencySymbol} ${(item.quantity * item.price * (1 + item.taxRate/100)).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: titleY + 25,
    head: [["Item", "Qty", "Price", "Tax", "Amount"]],
    body: tableRows,
    theme: 'plain',
    headStyles: { fontStyle: 'normal', textColor: [150, 150, 150] },
    bodyStyles: { textColor: [0, 0, 0] },
    columnStyles: { 4: { halign: 'right' } }
  });

  addTotalsAndFooter(doc, invoice, business, qrUrl);
};

const drawTech = async (doc: jsPDF, invoice: Invoice, business: BusinessProfile, client: Client, qrUrl: string) => {
  const currencySymbol = getSafeCurrency(business.currency);
  // Color Palette: Cyber / Tech
  const colors = {
    bg: [255, 255, 255],
    text: [30, 41, 59], // Slate 800
    accent: [16, 185, 129], // Emerald 500
    line: [203, 213, 225], // Slate 300
    headerBg: [15, 23, 42] // Slate 900
  };

  doc.setFont("courier", "bold");
  
  // 1. Top Bar / Status Line
  doc.setFillColor(colors.headerBg[0], colors.headerBg[1], colors.headerBg[2]);
  doc.rect(0, 0, 210, 15, 'F');
  
  doc.setTextColor(colors.accent[0], colors.accent[1], colors.accent[2]);
  doc.setFontSize(10);
  doc.text(">>> SYSTEM_STATUS: ONLINE", 14, 10);
  doc.text(`>>> PROTOCOL: INVOICE_GEN_V2`, 140, 10);

  if (business.logoUrl) {
      // Tech logo top right below header
      await drawLogo(doc, business.logoUrl, 170, 20, 25, 25);
  }

  // 2. Header Block
  doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
  doc.setFontSize(22);
  doc.text(`INVOICE: #${invoice.invoiceNumber}`, 14, 30);
  
  doc.setFontSize(10);
  doc.setFont("courier", "normal");
  doc.text(`TIMESTAMP: ${invoice.date}`, 14, 36);
  doc.text(`DUE_DATE:  ${invoice.dueDate}`, 14, 41);

  // 3. Data Grid (Sender / Receiver)
  // Draw a "Terminal" box
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.rect(14, 50, 182, 35); // Outer Box
  doc.line(105, 50, 105, 85); // Vertical Split

  // Sender Data
  doc.setFont("courier", "bold");
  doc.setFontSize(8);
  doc.text("[ SOURCE_NODE ]", 18, 56);
  doc.setFont("courier", "normal");
  doc.setFontSize(10);
  doc.text(business.name, 18, 62);
  doc.setFontSize(9);
  doc.text(business.email, 18, 67);
  doc.text(business.phone, 18, 72);
  doc.text(business.address, 18, 77, { maxWidth: 80 });

  // Receiver Data
  doc.setFont("courier", "bold");
  doc.setFontSize(8);
  doc.text("[ TARGET_NODE ]", 109, 56);
  doc.setFont("courier", "normal");
  doc.setFontSize(10);
  doc.text(client.name, 109, 62);
  doc.setFontSize(9);
  doc.text(client.email, 109, 67);
  doc.text(client.phone, 109, 72);
  doc.text(client.address, 109, 77, { maxWidth: 80 });

  // 4. Items Table
  const tableRows = invoice.items.map(item => [
      `> ${item.name}`,
      item.quantity,
      item.price.toFixed(2),
      `${item.taxRate}%`,
      (item.quantity * item.price * (1 + item.taxRate/100)).toFixed(2)
  ]);

  autoTable(doc, {
    startY: 95,
    head: [["// PROCESS_ID", "// QTY", "// UNIT_COST", "// TAX", "// EXEC_TOTAL"]],
    body: tableRows,
    theme: 'plain',
    styles: { 
        font: 'courier', 
        fontSize: 9,
        lineColor: [200, 200, 200],
        lineWidth: { bottom: 0.1 }
    },
    headStyles: { 
        fillColor: [241, 245, 249], 
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        lineWidth: { top: 0.5, bottom: 0.5 },
        lineColor: [0,0,0]
    },
    columnStyles: { 
        0: { cellWidth: 80 },
        4: { halign: 'right', fontStyle: 'bold' } 
    }
  });

  // 5. Summary / Footer
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  
  // Code block style for totals
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(200, 200, 200);
  doc.rect(120, finalY, 76, 35, 'FD');

  doc.setFontSize(9);
  doc.text(`SUBTOTAL:   ${currencySymbol} ${invoice.subTotal.toFixed(2)}`, 125, finalY + 10);
  doc.text(`TAX_CALC:   ${currencySymbol} ${invoice.taxTotal.toFixed(2)}`, 125, finalY + 18);
  
  doc.setFontSize(11);
  doc.setFont("courier", "bold");
  doc.text(`TOTAL_EXEC: ${currencySymbol} ${invoice.total.toFixed(2)}`, 125, finalY + 28);

  // QR Code
  if(qrUrl) {
    doc.addImage(qrUrl, 'PNG', 14, finalY, 25, 25);
    doc.setFontSize(8);
    doc.setFont("courier", "normal");
    doc.text("SCAN_FOR_AUTH", 14, finalY + 30);
  }

  // Footer Tag
  doc.setFontSize(8);
  doc.text(">>> END_OF_TRANSMISSION", 105, 280, { align: 'center' });
};

// Shared Footer Logic
const addTotalsAndFooter = (doc: jsPDF, invoice: Invoice, business: BusinessProfile, qrUrl: string, accentColor?: number[]) => {
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  const currencySymbol = getSafeCurrency(business.currency);
  
  // Right Align Calculations
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const colRight = pageWidth - margin;
  const colLabel = pageWidth - margin - 40;

  doc.setFontSize(10);
  doc.setTextColor(0,0,0);
  
  // Subtotal
  doc.text("Subtotal:", colLabel, finalY, { align: 'right' });
  doc.text(`${currencySymbol} ${invoice.subTotal.toFixed(2)}`, colRight, finalY, { align: 'right' });

  // Tax
  doc.text("Tax Total:", colLabel, finalY + 6, { align: 'right' });
  doc.text(`${currencySymbol} ${invoice.taxTotal.toFixed(2)}`, colRight, finalY + 6, { align: 'right' });

  // Divider
  doc.setDrawColor(200, 200, 200);
  doc.line(colLabel - 20, finalY + 10, colRight, finalY + 10);

  // Total
  // Use accent bar if provided (like in Refrens)
  if (accentColor) {
      doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
      doc.rect(colLabel - 25, finalY + 12, 70, 10, 'F');
  }

  doc.setFontSize(14);
  doc.setFont(doc.getFont().fontName, "bold");
  doc.text("Total:", colLabel, finalY + 18, { align: 'right' });
  doc.text(`${currencySymbol} ${invoice.total.toFixed(2)}`, colRight, finalY + 18, { align: 'right' });

  // Authorized Signatory (For Refrens style or Professional ones)
  // Check if we are in Refrens style via implicit check (accentColor exists) or just standard footer
  if (accentColor) {
    const signY = finalY + 50;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`For ${business.name}`, 196, signY - 15, { align: 'right' });
    
    doc.setDrawColor(71, 85, 105);
    doc.line(146, signY, 196, signY);
    doc.text("Authorized Signatory", 196, signY + 4, { align: 'right' });
  }

  // QR Code Area (Bottom Left)
  if(qrUrl) {
    doc.addImage(qrUrl, 'PNG', 14, finalY, 25, 25);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(150, 150, 150);
    doc.text("UPI Payment / Verification", 14, finalY + 28);
  }

  // Notes Area
  if (invoice.notes) {
    const noteY = finalY + 35;
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text("Notes / Terms:", 14, noteY);
    doc.setFont(doc.getFont().fontName, "normal");
    doc.text(invoice.notes, 14, noteY + 5, { maxWidth: 120 });
  }

  // Branding Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.text("Generated by SmartBooks AI", pageWidth / 2, pageHeight - 10, { align: 'center' });
};