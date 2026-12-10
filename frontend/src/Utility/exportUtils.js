import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';

/* ============================================================
   EXCEL EXPORT
   ============================================================ */
export const exportToExcel = (data, fileName, sheetName = 'Sheet1') => {
  if (!data || data.length === 0) {
    alert('No data to export');
    return;
  }

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  const colWidths = Object.keys(data[0]).map((key) => {
    const maxLen = Math.max(
      key.length,
      ...data.map((row) => String(row[key] || '').length)
    );
    return { wch: Math.min(maxLen + 2, 40) };
  });
  ws['!cols'] = colWidths;

  XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
};

/* ============================================================
   PDF EXPORT — FIXED
   ============================================================ */
export const exportToPDF = async ({
  title,
  data,
  columns,
  chartElementId,
  fileName,
  orientation = 'portrait',
  meta = {},
}) => {
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  /* ============ HEADER BAR ============ */
  doc.setFillColor(30, 108, 224);
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('PayFlow ERP', 14, 12);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Payroll Management System', 14, 18);

  doc.setFontSize(9);
  doc.text(
    `Generated: ${new Date().toLocaleDateString('en-IN')}`,
    pageWidth - 14,
    12,
    { align: 'right' }
  );
  doc.text(
    new Date().toLocaleTimeString('en-IN'),
    pageWidth - 14,
    18,
    { align: 'right' }
  );

  /* ============ TITLE ============ */
  let yPos = 34;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, yPos);

  yPos += 4;
  doc.setDrawColor(30, 108, 224);
  doc.setLineWidth(0.8);
  doc.line(14, yPos, pageWidth - 14, yPos);

  yPos += 8;

  /* ============ META ============ */
  if (Object.keys(meta).length > 0) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);

    Object.entries(meta).forEach(([key, value]) => {
      doc.text(`${key}: ${value}`, 14, yPos);
      yPos += 5;
    });
    yPos += 3;
  }

  /* ============ CHART (if element exists) ============ */
  if (chartElementId) {
    try {
      const chartEl = document.getElementById(chartElementId);
      if (chartEl) {
        const canvas = await html2canvas(chartEl, {
          scale: 2,
          backgroundColor: '#ffffff',
          logging: false,
          useCORS: true,
        });
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = pageWidth - 28;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        // Page break if needed
        if (yPos + imgHeight > pageHeight - 20) {
          doc.addPage();
          yPos = 20;
        }

        doc.addImage(imgData, 'PNG', 14, yPos, imgWidth, imgHeight);
        yPos += imgHeight + 10;
      }
    } catch (err) {
      console.warn('Chart capture failed:', err);
    }
  }

  /* ============ TABLE — Using autoTable function directly ============ */
  if (data && data.length > 0 && columns) {
    // Page break check
    if (yPos > pageHeight - 40) {
      doc.addPage();
      yPos = 20;
    }

    autoTable(doc, {
      startY: yPos,
      head: [columns.map((c) => c.header)],
      body: data.map((row) =>
        columns.map((col) => {
          const val = row[col.key];
          return col.format ? col.format(val, row) : val ?? '—';
        })
      ),
      theme: 'striped',
      headStyles: {
        fillColor: [30, 108, 224],
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold',
        halign: 'left',
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: [51, 65, 85],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      styles: {
        cellPadding: 3,
        lineColor: [226, 232, 240],
        lineWidth: 0.1,
      },
      margin: { left: 14, right: 14 },
    });

    yPos = doc.lastAutoTable?.finalY || yPos + 50;
  }

  /* ============ FOOTER ============ */
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 8, {
      align: 'right',
    });
    doc.text('PayFlow ERP © 2026', 14, pageHeight - 8);
  }

  /* ============ SAVE ============ */
  try {
    doc.save(`${fileName}_${new Date().toISOString().slice(0, 10)}.pdf`);
  } catch (err) {
    console.error('PDF save failed:', err);
    alert('PDF generation failed. Please try again.');
  }
};