import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { WorkshopReport } from '../types';

function escapeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportReportsCsv(reports: WorkshopReport[], filename = 'workshop-attendance-report.csv'): void {
  const headers = [
    'Workshop Title',
    'Category',
    'Trainer',
    'Schedule Date',
    'Location',
    'Status',
    'Participant Name',
    'Participant Email',
    'Neighborhood',
    'Present Sessions',
    'Late Sessions',
    'Absent Sessions',
    'Total Marked',
    'Attendance Rate (%)',
  ];

  const rows: string[][] = [];

  for (const w of reports) {
    if (w.participants.length === 0) {
      rows.push([
        w.title,
        w.category,
        w.trainerName || 'Unassigned',
        w.scheduleDate,
        w.location,
        w.status,
        'No participants enrolled',
        '',
        '',
        '0',
        '0',
        '0',
        '0',
        '0',
      ]);
      continue;
    }

    for (const p of w.participants) {
      rows.push([
        w.title,
        w.category,
        w.trainerName || 'Unassigned',
        w.scheduleDate,
        w.location,
        w.status,
        p.name,
        p.email,
        p.neighborhood || '-',
        String(p.presentCount),
        String(p.lateCount),
        String(p.absentCount),
        String(p.totalMarked),
        String(p.attendanceRate),
      ]);
    }
  }

  const csvLines = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))];
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportReportsPdf(reports: WorkshopReport[], filename = 'workshop-attendance-report.pdf'): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const generatedAt = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('CivicCraft Commons — Workshop Participation & Attendance Report', 40, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated on ${generatedAt}  |  Total Workshops Included: ${reports.length}`, 40, 60);

  autoTable(doc, {
    startY: 76,
    head: [
      [
        'Workshop',
        'Category',
        'Trainer',
        'Date',
        'Enrolled / Cap',
        'Sessions',
        'Present',
        'Late',
        'Absent',
        'Attendance %',
      ],
    ],
    body: reports.map((r) => [
      r.title,
      r.category,
      r.trainerName || 'Unassigned',
      r.scheduleDate,
      `${r.enrolledCount} / ${r.capacity}`,
      String(r.sessionsLogged),
      String(r.presentCount),
      String(r.lateCount),
      String(r.absentCount),
      `${r.attendanceRate}%`,
    ]),
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [29, 78, 216], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  for (const w of reports) {
    if (w.participants.length === 0) continue;
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(`${w.title} (${w.category})`, 40, 42);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Trainer: ${w.trainerName || 'Unassigned'}  |  Location: ${w.location}  |  Enrolled: ${w.enrolledCount}/${w.capacity}  |  Overall Attendance: ${w.attendanceRate}%`,
      40,
      58
    );

    autoTable(doc, {
      startY: 74,
      head: [['Participant', 'Email', 'Neighborhood', 'Present', 'Late', 'Absent', 'Marked', 'Rate']],
      body: w.participants.map((p) => [
        p.name,
        p.email,
        p.neighborhood || '-',
        String(p.presentCount),
        String(p.lateCount),
        String(p.absentCount),
        String(p.totalMarked),
        `${p.attendanceRate}%`,
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  doc.save(filename);
}
