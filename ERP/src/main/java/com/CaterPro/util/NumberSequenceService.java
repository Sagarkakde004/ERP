package com.CaterPro.util;

import com.CaterPro.entity.NumberSequence;
import com.CaterPro.repository.NumberSequenceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Thread-safe document number generator.
 * Uses pessimistic DB locking (SELECT FOR UPDATE) to prevent duplicate numbers
 * even under concurrent requests.
 *
 * Generates:
 *   Q-2025-001, Q-2025-002 ...    (Quotations)
 *   INV-2025-001, INV-2025-002 .. (Invoices)
 *   PKG-001, PKG-002 ...          (Packages)
 */
@Service
@RequiredArgsConstructor
public class NumberSequenceService {

    private final NumberSequenceRepository repo;

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public String nextQuotationNumber() {
        return nextWithYear("Q");
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public String nextInvoiceNumber() {
        return nextWithYear("INV");
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public String nextPackageNumber() {
        NumberSequence seq = getOrCreate("PKG", 0);
        seq.setLastNumber(seq.getLastNumber() + 1);
        repo.save(seq);
        return String.format("PKG-%03d", seq.getLastNumber());
    }

    private String nextWithYear(String prefix) {
        int currentYear = LocalDate.now().getYear();
        NumberSequence seq = getOrCreate(prefix, currentYear);

        // Reset counter when year changes
        if (seq.getYear() != currentYear) {
            seq.setYear(currentYear);
            seq.setLastNumber(0);
        }

        seq.setLastNumber(seq.getLastNumber() + 1);
        repo.save(seq);

        return String.format("%s-%d-%03d", prefix, currentYear, seq.getLastNumber());
    }

    private NumberSequence getOrCreate(String prefix, int year) {
        return repo.findByPrefixForUpdate(prefix)
                .orElseGet(() -> repo.save(NumberSequence.builder()
                        .prefix(prefix)
                        .year(year)
                        .lastNumber(0)
                        .build()));
    }
}