import { Injectable } from '@nestjs/common';
import {
  AnalysisReport,
  ClauseFinding,
  Contract,
  ContractVersion,
} from '@prisma/client';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import PDFDocument from 'pdfkit';

export type ExportableReport = AnalysisReport & {
  findings: ClauseFinding[];
};

export interface ExportContext {
  contract: Contract;
  version: ContractVersion;
  report: ExportableReport;
}

@Injectable()
export class ExportService {
  async buildPdfSummary(ctx: ExportContext): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 48, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(18).text(`Pasal Guard - Contract Review Report`);
      doc.moveDown(0.5);
      doc.fontSize(11).text(`Contract: ${ctx.contract.title} (v${ctx.version.versionNumber})`);
      if (ctx.contract.counterpartyName) {
        doc.text(`Counterparty: ${ctx.contract.counterpartyName}`);
      }
      doc.text(`Reviewed As: ${ctx.contract.userRoleContext}`);
      doc.text(`Contract Health Score: ${ctx.report.overallRiskScore}/100`);
      doc.moveDown();

      doc.fontSize(13).text('Executive Summary', { underline: true });
      doc.moveDown(0.25);
      doc.fontSize(10).text(ctx.report.executiveSummary);
      doc.moveDown();

      const missing = Array.isArray(ctx.report.missingClauses)
        ? ctx.report.missingClauses.map(String)
        : [];
      if (missing.length > 0) {
        doc.fontSize(13).text('Missing Protective Clauses', { underline: true });
        doc.moveDown(0.25);
        for (const item of missing) {
          doc.fontSize(10).text(`• ${item}`);
        }
        doc.moveDown();
      }

      if (ctx.report.negotiationDraft) {
        doc.fontSize(13).text('Negotiation Message Draft', { underline: true });
        doc.moveDown(0.25);
        doc.fontSize(10).text(ctx.report.negotiationDraft);
        doc.moveDown();
      }

      doc.fontSize(13).text('Clause Findings', { underline: true });
      doc.moveDown(0.5);

      for (const finding of ctx.report.findings) {
        doc
          .fontSize(11)
          .text(
            `[${finding.riskLevel}] ${finding.clauseTitle} (${finding.category}, p.${finding.pageNumber})`,
          );
        doc.fontSize(9.5).text(`Original: "${finding.originalText}"`);
        doc.text(`Risk: ${finding.riskExplanation}`);
        doc.text(`Moderate Revision: ${finding.suggestedRevisionModerate}`);
        doc.text(`Strict Revision: ${finding.suggestedRevisionStrict}`);
        doc.moveDown(0.75);
      }

      doc.end();
    });
  }

  async buildDocxReport(ctx: ExportContext): Promise<Buffer> {
    const missing = Array.isArray(ctx.report.missingClauses)
      ? ctx.report.missingClauses.map(String)
      : [];

    const children: Paragraph[] = [
      new Paragraph({
        text: `Pasal Guard — ${ctx.contract.title} (v${ctx.version.versionNumber})`,
        heading: HeadingLevel.HEADING_1,
      }),
      new Paragraph({
        children: [
          new TextRun({ text: `Role Context: ${ctx.contract.userRoleContext} | `, bold: true }),
          new TextRun({ text: `Health Score: ${ctx.report.overallRiskScore}/100`, bold: true }),
        ],
      }),
      new Paragraph({ text: '' }),
      new Paragraph({ text: 'Executive Summary', heading: HeadingLevel.HEADING_2 }),
      new Paragraph({ text: ctx.report.executiveSummary }),
    ];

    if (missing.length > 0) {
      children.push(
        new Paragraph({ text: 'Missing Clauses', heading: HeadingLevel.HEADING_2 }),
        ...missing.map((m) => new Paragraph({ text: `• ${m}` })),
      );
    }

    if (ctx.report.negotiationDraft) {
      children.push(
        new Paragraph({ text: 'Negotiation Message Draft', heading: HeadingLevel.HEADING_2 }),
        new Paragraph({ text: ctx.report.negotiationDraft }),
      );
    }

    children.push(
      new Paragraph({ text: 'Clause Findings & Suggested Revisions', heading: HeadingLevel.HEADING_2 }),
    );

    for (const f of ctx.report.findings) {
      children.push(
        new Paragraph({
          text: `[${f.riskLevel}] ${f.clauseTitle} (${f.category}, Page ${f.pageNumber})`,
          heading: HeadingLevel.HEADING_3,
        }),
        new Paragraph({ children: [new TextRun({ text: 'Original: ', bold: true }), new TextRun(f.originalText)] }),
        new Paragraph({ children: [new TextRun({ text: 'Why Risky: ', bold: true }), new TextRun(f.riskExplanation)] }),
        new Paragraph({
          children: [new TextRun({ text: 'Moderate Revision: ', bold: true }), new TextRun(f.suggestedRevisionModerate)],
        }),
        new Paragraph({
          children: [new TextRun({ text: 'Strict Revision: ', bold: true }), new TextRun(f.suggestedRevisionStrict)],
        }),
        new Paragraph({ text: '' }),
      );
    }

    const document = new Document({
      sections: [{ children }],
    });

    return Packer.toBuffer(document);
  }
}

