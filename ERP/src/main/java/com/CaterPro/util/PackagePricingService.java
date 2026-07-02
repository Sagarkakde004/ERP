package com.CaterPro.util;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * Tiered per-plate pricing engine.
 * Mirrors the original JS calcPerPlate() and calcCustomizePerPlate() exactly.
 */
@Component
public class PackagePricingService {

    record Tier(int minGuests, double multiplier) {}

    private static final Tier[] TIERS = {
            new Tier(2000, 0.75),
            new Tier(1500, 0.80),
            new Tier(1000, 1.00),
            new Tier(750,  1.20),
            new Tier(500,  1.375),
            new Tier(300,  1.65),
            new Tier(200,  1.95),
            new Tier(100,  2.35),
            new Tier(0,    2.80)
    };

    /**
     * Calculate per-plate price for a standard package.
     * @param baseRate  base rate at ~1000 guests
     * @param guestCount number of guests
     * @return per-plate price, rounded to nearest ₹5
     */
    public BigDecimal calcPerPlate(BigDecimal baseRate, int guestCount) {
        double multiplier = 2.80; // default for <100
        for (Tier tier : TIERS) {
            if (guestCount >= tier.minGuests()) {
                multiplier = tier.multiplier();
                break;
            }
        }
        double rawPrice = baseRate.doubleValue() * multiplier;
        return roundToNearest5(rawPrice);
    }

    /**
     * Calculate per-plate price for a CUSTOMIZED package.
     * Items removed → price decreases (up to 20% reduction proportional to items removed).
     * Extra costs added → price increases.
     * Minimum floor = 50% of basePerPlate.
     */
    public BigDecimal calcCustomizedPerPlate(BigDecimal basePerPlate,
                                             int totalDefaultItems,
                                             int includedItems,
                                             BigDecimal totalExtraCostPerPlate) {
        double base = basePerPlate.doubleValue();
        double includedRatio = (double) includedItems / Math.max(totalDefaultItems, 1);
        double reductionFromRemovals = base * 0.20 * (1 - includedRatio);
        double extraCost = totalExtraCostPerPlate != null ? totalExtraCostPerPlate.doubleValue() : 0;
        double finalPrice = base - reductionFromRemovals + extraCost;
        // Floor at 50% of base
        finalPrice = Math.max(finalPrice, base * 0.50);
        return roundToNearest5(finalPrice);
    }

    /** Find the best-matching package ID based on closest total to budget */
    public Long findBestPackage(java.util.List<com.CaterPro.entity.Package> packages,
                                BigDecimal budget, int guestCount) {
        Long bestId = null;
        double bestDiff = Double.MAX_VALUE;
        for (var pkg : packages) {
            BigDecimal perPlate = calcPerPlate(pkg.getBaseRate(), guestCount);
            BigDecimal total = perPlate.multiply(BigDecimal.valueOf(guestCount));
            double diff = Math.abs(total.subtract(budget).doubleValue());
            if (diff < bestDiff) {
                bestDiff = diff;
                bestId = pkg.getId();
            }
        }
        return bestId;
    }

    private BigDecimal roundToNearest5(double value) {
        long rounded = Math.round(value / 5.0) * 5L;
        return BigDecimal.valueOf(rounded);
    }
}