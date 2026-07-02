package com.CaterPro.util;

import com.CaterPro.dto.response.InvoiceResponse;
import com.CaterPro.dto.response.QuotationItemResponse;
import com.CaterPro.dto.response.QuotationResponse;
import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.kernel.colors.Color;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.*;
import com.itextpdf.layout.properties.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
@Slf4j
public class PdfGenerationService {

    // ── Company Constants ────────────────────────────────────────────────
    private static final String COMPANY_NAME    = "CaterPro ERP";
    private static final String COMPANY_TAGLINE = "Professional Catering Services";
    private static final String COMPANY_ADDR    = "Latur, Maharashtra – 413512";
    private static final String COMPANY_PHONE   = "+91 98765 00000";
    private static final String COMPANY_GST     = "GSTIN: 27AAAAA0000A1Z5";

    // ── Brand Colours ────────────────────────────────────────────────────
    private static final Color PRIMARY  = new DeviceRgb(26,  60,  94);   // #1a3c5e
    private static final Color SUCCESS  = new DeviceRgb(22,  163, 74);   // #16a34a
    private static final Color DANGER   = new DeviceRgb(220, 38,  38);   // #dc2626
    private static final Color WARNING  = new DeviceRgb(217, 119, 6);    // #d97706
    private static final Color ACCENT   = new DeviceRgb(245, 158, 11);   // #f59e0b
    private static final Color LIGHT_BG = new DeviceRgb(248, 250, 252);  // #f8fafc
    private static final Color BORDER   = new DeviceRgb(226, 232, 240);  // #e2e8f0
    private static final Color TEXT2    = new DeviceRgb(100, 116, 139);  // #64748b

    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy");
    private static final NumberFormat INR_FMT =
            NumberFormat.getNumberInstance(new Locale("en", "IN"));

    // ═══════════════════════════════════════════════════════════════════
    //  QUOTATION PDF
    // ═══════════════════════════════════════════════════════════════════
    public byte[] generateQuotationPdf(QuotationResponse q) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter   writer = new PdfWriter(baos);
            PdfDocument pdf    = new PdfDocument(writer);
            Document    doc    = new Document(pdf, PageSize.A4);
            doc.setMargins(0, 36, 36, 36);

            PdfFont bold   = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);
            PdfFont normal = PdfFontFactory.createFont(StandardFonts.HELVETICA);

            // ── Header ──────────────────────────────────────────────
            addHeader(doc, bold, normal, "QUOTATION", q.getQno(), PRIMARY, ACCENT);

            // ── Info boxes ──────────────────────────────────────────
            doc.add(new Paragraph("").setMarginBottom(6));
            Table info = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .setWidth(UnitValue.createPercentValue(100)).setMarginTop(12);

            // Bill To
            info.addCell(infoBox(bold, normal,
                    "BILL TO",
                    new String[]{
                            q.getCustomerName(),
                            "Ph: " + nvl(q.getCustomerPhone()),
                            nvl(q.getCustomerAddress())
                    }));

            // Quotation Details
            String[] details = {
                    "Date:        " + fmt(q.getDate()),
                    "Valid Till:  " + fmt(q.getValidTill()),
                    "Discount:    " + q.getDiscount() + "%",
                    "Status:      " + q.getStatus().toUpperCase()
            };
            info.addCell(infoBox(bold, normal, "QUOTATION DETAILS", details));
            doc.add(info);

            // ── Line Items Table ─────────────────────────────────────
            doc.add(sectionGap());
            doc.add(lineItemsTable(bold, normal, q.getItems(), null));

            // ── Totals ───────────────────────────────────────────────
            doc.add(totalsTable(bold, normal,
                    q.getSubtotal(), q.getDiscount().intValue(),
                    q.getDiscountAmount(), q.getTaxAmount(), q.getGrandTotal(),
                    null, null));

            // ── Notes ────────────────────────────────────────────────
            if (q.getNotes() != null && !q.getNotes().isBlank()) {
                doc.add(notesBlock(normal, q.getNotes()));
            }

            // ── Terms ────────────────────────────────────────────────
            doc.add(termsBlock(normal,
                    "This is a computer-generated quotation. Valid until the date mentioned above."));
            addFooter(doc, normal);

            doc.close();
            return baos.toByteArray();

        } catch (Exception e) {
            log.error("Error generating quotation PDF", e);
            throw new RuntimeException("PDF generation failed: " + e.getMessage(), e);
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  INVOICE PDF
    // ═══════════════════════════════════════════════════════════════════
    public byte[] generateInvoicePdf(InvoiceResponse inv) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter   writer = new PdfWriter(baos);
            PdfDocument pdf    = new PdfDocument(writer);
            Document    doc    = new Document(pdf, PageSize.A4);
            doc.setMargins(0, 36, 36, 36);

            PdfFont bold   = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);
            PdfFont normal = PdfFontFactory.createFont(StandardFonts.HELVETICA);

            // Header colour depends on status
            Color headerColor = switch (inv.getStatus()) {
                case "paid"    -> SUCCESS;
                case "partial" -> WARNING;
                default        -> DANGER;
            };

            addHeader(doc, bold, normal, "TAX INVOICE", inv.getInvNo(), headerColor, ColorConstants.WHITE);

            // Status badge
            doc.add(statusBadge(bold, inv.getStatus(), headerColor));

            doc.add(new Paragraph("").setMarginBottom(6));
            Table info = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .setWidth(UnitValue.createPercentValue(100)).setMarginTop(12);

            info.addCell(infoBox(bold, normal, "BILL TO", new String[]{
                    inv.getCustomerName(),
                    "Ph: " + nvl(inv.getCustomerPhone()),
                    nvl(inv.getCustomerAddress())
            }));

            info.addCell(infoBox(bold, normal, "INVOICE DETAILS", new String[]{
                    "Invoice Date: " + fmt(inv.getDate()),
                    inv.getDueDate() != null ? "Due Date:     " + fmt(inv.getDueDate()) : "",
                    "Event:        " + nvl(inv.getEventName()),
                    "Status:       " + inv.getStatus().toUpperCase()
            }));
            doc.add(info);

            doc.add(sectionGap());

            // Line items (convert InvoiceItemResponse → QuotationItemResponse for reuse)
            var qItems = inv.getItems().stream().map(i ->
                    QuotationItemResponse.builder()
                            .description(i.getDescription())
                            .quantity(i.getQuantity()).unit(i.getUnit())
                            .rate(i.getRate()).taxPercent(i.getTaxPercent())
                            .amount(i.getAmount()).build()).toList();
            doc.add(lineItemsTable(bold, normal, qItems, headerColor));

            BigDecimal paidAmt = inv.getPaidAmount() != null ? inv.getPaidAmount() : BigDecimal.ZERO;
            BigDecimal balance = inv.getBalanceDue()  != null ? inv.getBalanceDue()  : BigDecimal.ZERO;

            doc.add(totalsTable(bold, normal,
                    inv.getSubtotal(), inv.getDiscount() != null ? inv.getDiscount().intValue() : 0,
                    inv.getDiscountAmount(), inv.getTaxAmount(), inv.getGrandTotal(),
                    paidAmt, balance));

            if (inv.getNotes() != null && !inv.getNotes().isBlank()) {
                doc.add(notesBlock(normal, inv.getNotes()));
            }

            // PAID watermark
            if ("paid".equals(inv.getStatus())) {
                doc.add(watermarkParagraph(bold));
            }

            doc.add(termsBlock(normal, "Payment is due as per terms mentioned above."));
            addFooter(doc, normal);

            doc.close();
            return baos.toByteArray();

        } catch (Exception e) {
            log.error("Error generating invoice PDF", e);
            throw new RuntimeException("PDF generation failed: " + e.getMessage(), e);
        }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  SHARED BUILDING BLOCKS
    // ═══════════════════════════════════════════════════════════════════

    private void addHeader(Document doc, PdfFont bold, PdfFont normal,
                           String docType, String docNo,
                           Color bgColor, Color accentColor) throws Exception {
        Table header = new Table(UnitValue.createPercentArray(new float[]{60, 40}))
                .setWidth(UnitValue.createPercentValue(100))
                .setBackgroundColor(bgColor);

        // Left: Company info
        Cell left = new Cell().setBorder(Border.NO_BORDER)
                .setPadding(24).setPaddingTop(20);
        left.add(new Paragraph(COMPANY_NAME)
                .setFont(bold).setFontSize(22).setFontColor(ColorConstants.WHITE));
        left.add(new Paragraph(COMPANY_TAGLINE)
                .setFont(normal).setFontSize(9)
                .setFontColor(new DeviceRgb(200,220,240)).setMarginTop(2));
        left.add(new Paragraph(COMPANY_ADDR)
                .setFont(normal).setFontSize(9)
                .setFontColor(new DeviceRgb(200,220,240)));
        left.add(new Paragraph(COMPANY_PHONE + "  |  " + COMPANY_GST)
                .setFont(normal).setFontSize(8)
                .setFontColor(new DeviceRgb(200,220,240)));
        header.addCell(left);

        // Right: Document type + number
        Cell right = new Cell().setBorder(Border.NO_BORDER)
                .setPadding(24).setPaddingTop(20)
                .setTextAlignment(TextAlignment.RIGHT);
        right.add(new Paragraph(docType)
                .setFont(bold).setFontSize(20).setFontColor(accentColor));
        right.add(new Paragraph(docNo != null ? docNo : "")
                .setFont(normal).setFontSize(11)
                .setFontColor(new DeviceRgb(200,230,255)));
        header.addCell(right);

        doc.add(header);
    }

    private Cell infoBox(PdfFont bold, PdfFont normal, String label, String[] lines) {
        Cell cell = new Cell().setBorder(new SolidBorder(BORDER, 1))
                .setBackgroundColor(LIGHT_BG).setPadding(14);
        cell.add(new Paragraph(label)
                .setFont(bold).setFontSize(8).setFontColor(TEXT2)
                .setCharacterSpacing(0.8f));
        for (String line : lines) {
            if (line != null && !line.isBlank()) {
                cell.add(new Paragraph(line)
                        .setFont(normal).setFontSize(9)
                        .setFontColor(new DeviceRgb(30, 41, 59))
                        .setMarginTop(2));
            }
        }
        return cell;
    }

    private Table lineItemsTable(PdfFont bold, PdfFont normal,
                                 List<QuotationItemResponse> items, Color headerBg) throws Exception {
        float[] cols = {10, 200, 40, 40, 55, 35, 60};
        Table table = new Table(cols).setWidth(UnitValue.createPercentValue(100)).setMarginTop(16);

        Color hdrBg = headerBg != null ? headerBg : PRIMARY;
        String[] headers = {"#","Description","Unit","Qty","Rate (₹)","Tax%","Amount (₹)"};
        for (String h : headers) {
            table.addHeaderCell(new Cell()
                    .setBackgroundColor(hdrBg)
                    .setBorder(Border.NO_BORDER)
                    .setPadding(7)
                    .add(new Paragraph(h).setFont(bold).setFontSize(8)
                            .setFontColor(ColorConstants.WHITE)));
        }

        int i = 0;
        for (var item : items) {
            boolean alt = (i % 2 == 1);
            Color rowBg = alt ? LIGHT_BG : ColorConstants.WHITE;
            BigDecimal amount = item.getAmount() != null ? item.getAmount()
                    : item.getQuantity().multiply(item.getRate());

            table.addCell(dataCell(bold, String.valueOf(i + 1), rowBg, TextAlignment.CENTER));
            table.addCell(dataCell(normal, nvl(item.getDescription()), rowBg, TextAlignment.LEFT));
            table.addCell(dataCell(normal, nvl(item.getUnit()), rowBg, TextAlignment.CENTER));
            table.addCell(dataCell(normal, fmt(item.getQuantity()), rowBg, TextAlignment.CENTER));
            table.addCell(dataCell(normal, "₹" + inr(item.getRate()), rowBg, TextAlignment.RIGHT));
            table.addCell(dataCell(normal, item.getTaxPercent() + "%", rowBg, TextAlignment.CENTER));
            table.addCell(dataCell(bold, "₹" + inr(amount), rowBg, TextAlignment.RIGHT));
            i++;
        }
        return table;
    }

    private Table totalsTable(PdfFont bold, PdfFont normal,
                              BigDecimal subtotal, int discPct, BigDecimal discAmt,
                              BigDecimal tax, BigDecimal grand,
                              BigDecimal paid, BigDecimal balance) {
        Table t = new Table(UnitValue.createPercentArray(new float[]{60, 40}))
                .setWidth(UnitValue.createPercentValue(100)).setMarginTop(8);

        // Left cell — empty
        t.addCell(new Cell().setBorder(Border.NO_BORDER));

        // Right cell — totals block
        Table totals = new Table(UnitValue.createPercentArray(new float[]{60, 40}))
                .setWidth(UnitValue.createPercentValue(100));

        addTotalRow(totals, normal, "Subtotal", "₹" + inr(subtotal), LIGHT_BG, false);
        addTotalRow(totals, normal, "Discount (" + discPct + "%)", "- ₹" + inr(discAmt), ColorConstants.WHITE, false);
        addTotalRow(totals, normal, "GST / Tax", "₹" + inr(tax), LIGHT_BG, false);

        // Grand Total (dark row)
        Table grandRow = new Table(UnitValue.createPercentArray(new float[]{60, 40}))
                .setWidth(UnitValue.createPercentValue(100));
        Cell gL = new Cell().setBorder(Border.NO_BORDER)
                .setBackgroundColor(PRIMARY).setPadding(8)
                .add(new Paragraph("Grand Total").setFont(bold).setFontSize(11)
                        .setFontColor(ColorConstants.WHITE));
        Cell gR = new Cell().setBorder(Border.NO_BORDER)
                .setBackgroundColor(PRIMARY).setPadding(8)
                .setTextAlignment(TextAlignment.RIGHT)
                .add(new Paragraph("₹" + inr(grand)).setFont(bold).setFontSize(11)
                        .setFontColor(ColorConstants.WHITE));
        grandRow.addCell(gL); grandRow.addCell(gR);
        totals.addCell(new Cell(1,2).setBorder(Border.NO_BORDER).add(grandRow));

        // Paid / Balance rows (only for invoices)
        if (paid != null) {
            addTotalRow(totals, bold, "Paid", "₹" + inr(paid),
                    new DeviceRgb(240, 253, 244), false);
        }
        if (balance != null && balance.compareTo(BigDecimal.ZERO) > 0) {
            addTotalRow(totals, bold, "Balance Due", "₹" + inr(balance),
                    new DeviceRgb(254, 242, 242), false);
        }

        t.addCell(new Cell().setBorder(Border.NO_BORDER).add(totals));
        return t;
    }

    private void addTotalRow(Table t, PdfFont font, String label, String value,
                             Color bg, boolean isBold) {
        t.addCell(new Cell().setBackgroundColor(bg).setBorder(Border.NO_BORDER)
                .setPadding(6).setPaddingLeft(10)
                .add(new Paragraph(label).setFont(font).setFontSize(9)
                        .setFontColor(TEXT2)));
        t.addCell(new Cell().setBackgroundColor(bg).setBorder(Border.NO_BORDER)
                .setPadding(6).setTextAlignment(TextAlignment.RIGHT)
                .add(new Paragraph(value).setFont(font).setFontSize(9)
                        .setFontColor(new DeviceRgb(30,41,59))));
    }

    private Paragraph statusBadge(PdfFont bold, String status, Color color) {
        return new Paragraph(status.toUpperCase())
                .setFont(bold).setFontSize(10)
                .setFontColor(ColorConstants.WHITE)
                .setBackgroundColor(color)
                .setPadding(4).setPaddingLeft(12).setPaddingRight(12)
                .setTextAlignment(TextAlignment.RIGHT)
                .setMarginRight(0);
    }

    private Paragraph watermarkParagraph(PdfFont bold) {
        return new Paragraph("✓  PAID")
                .setFont(bold).setFontSize(48)
                .setFontColor(new DeviceRgb(22, 163, 74))
                .setOpacity(0.08f)
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(20).setMarginBottom(20);
    }

    private Paragraph notesBlock(PdfFont normal, String notes) {
        return new Paragraph("Notes: " + notes)
                .setFont(normal).setFontSize(8)
                .setFontColor(TEXT2).setMarginTop(12);
    }

    private Paragraph termsBlock(PdfFont normal, String text) {
        return new Paragraph(text)
                .setFont(normal).setFontSize(7.5f)
                .setFontColor(TEXT2).setMarginTop(10)
                .setBorderTop(new SolidBorder(BORDER, 0.5f)).setPaddingTop(6);
    }

    private void addFooter(Document doc, PdfFont normal) {
        doc.add(new Paragraph(
                "Thank you for choosing CaterPro ERP  |  " + COMPANY_PHONE +
                        "  |  " + COMPANY_ADDR)
                .setFont(normal).setFontSize(7)
                .setFontColor(TEXT2)
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(6)
                .setBorderTop(new SolidBorder(BORDER, 0.5f)).setPaddingTop(4));
    }

    private Paragraph sectionGap() {
        return new Paragraph("").setMarginBottom(4);
    }

    private Cell dataCell(PdfFont font, String text, Color bg, TextAlignment align) {
        return new Cell()
                .setBackgroundColor(bg)
                .setBorder(new SolidBorder(BORDER, 0.3f))
                .setPadding(6)
                .setTextAlignment(align)
                .add(new Paragraph(nvl(text)).setFont(font).setFontSize(8.5f)
                        .setFontColor(new DeviceRgb(30, 41, 59)));
    }

    // ── Formatters ────────────────────────────────────────────────────

    private String fmt(Object date) {
        if (date == null) return "—";
        if (date instanceof java.time.LocalDate d) return d.format(DATE_FMT);
        return date.toString();
    }

    private String fmt(BigDecimal n) {
        if (n == null) return "0";
        return n.stripTrailingZeros().toPlainString();
    }

    private String inr(BigDecimal n) {
        if (n == null) return "0";
        return INR_FMT.format(n.longValue());
    }

    private String nvl(String s) {
        return s != null ? s : "";
    }
}