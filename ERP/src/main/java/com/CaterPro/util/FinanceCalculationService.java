package com.CaterPro.util;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * THE single source of truth for all invoice/quotation total calculations.
 * Mirrors the original JS calcTotalFromItems() logic exactly.
 */
@Component
public class FinanceCalculationService {

    public record LineItemInput(BigDecimal quantity, BigDecimal rate, BigDecimal taxPercent) {}

    public record FinanceTotals(BigDecimal subtotal, BigDecimal discountAmount,
                                BigDecimal taxAmount, BigDecimal grandTotal) {}

    public FinanceTotals calculate(List<LineItemInput> items, BigDecimal discountPercent) {
        if (items == null || items.isEmpty()) {
            return new FinanceTotals(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO);
        }

        BigDecimal disc = discountPercent != null ? discountPercent : BigDecimal.ZERO;

        // subtotal = sum of (qty * rate) for each item
        BigDecimal subtotal = items.stream()
                .map(it -> it.quantity().multiply(it.rate()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // discountAmount = subtotal * (discount / 100), rounded to 2 dp
        BigDecimal discountAmount = subtotal
                .multiply(disc)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        // For each item: taxAmt = (qty*rate - qty*rate*(disc/100)) * (tax/100)
        BigDecimal totalTax = items.stream()
                .map(it -> {
                    BigDecimal lineBase = it.quantity().multiply(it.rate());
                    BigDecimal lineDisc = lineBase.multiply(disc)
                            .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
                    BigDecimal afterDisc = lineBase.subtract(lineDisc);
                    return afterDisc.multiply(it.taxPercent())
                            .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // grandTotal = subtotal - discountAmount + totalTax, rounded to nearest rupee
        BigDecimal grandTotal = subtotal
                .subtract(discountAmount)
                .add(totalTax)
                .setScale(0, RoundingMode.HALF_UP);

        return new FinanceTotals(
                subtotal.setScale(0, RoundingMode.HALF_UP),
                discountAmount.setScale(0, RoundingMode.HALF_UP),
                totalTax.setScale(0, RoundingMode.HALF_UP),
                grandTotal
        );
    }

    /** Convenience: compute per-item amount (qty * rate) */
    public BigDecimal itemAmount(BigDecimal qty, BigDecimal rate) {
        return qty.multiply(rate).setScale(2, RoundingMode.HALF_UP);
    }
}