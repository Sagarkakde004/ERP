package com.CaterPro.service;

import com.CaterPro.dto.request.CustomizePackageRequest;
import com.CaterPro.dto.request.SavePackageRequest;
import com.CaterPro.dto.response.*;
import com.CaterPro.entity.*;
import com.CaterPro.repository.*;
import com.CaterPro.util.NumberSequenceService;
import com.CaterPro.util.PackagePricingService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.CaterPro.entity.Package;
import com.CaterPro.dto.response.PackageQuoteResponse;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PackageService {

    private final PackageRepository       packageRepository;
    private final SavedPackageRepository  savedPackageRepository;
    private final EventRepository         eventRepository;
    private final CustomerRepository      customerRepository;
    private final NumberSequenceService   numberSequenceService;
    private final PackagePricingService   pricingService;

    // ── DEFAULT PACKAGES ──────────────────────────────────────────────────

    public List<PackageResponse> getAllDefaults() {
        return packageRepository.findAllActiveWithDetails()
                .stream().map(this::toPackageResponse).toList();
    }

    public PackageResponse getDefaultById(Long id) {
        Package pkg = packageRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Package not found: " + id));
        return toPackageResponse(pkg);
    }

    public PackageQuoteResponse calculatePrice(Long packageId, int guestCount) {
        Package pkg = packageRepository.findById(packageId)
                .orElseThrow(() -> new EntityNotFoundException("Package not found: " + packageId));
        BigDecimal perPlate = pricingService.calcPerPlate(pkg.getBaseRate(), guestCount);
        BigDecimal total    = perPlate.multiply(BigDecimal.valueOf(guestCount));
        return PackageQuoteResponse.builder()
                .packageId(pkg.getId())
                .packageName(pkg.getName())
                .guestCount(guestCount)
                .perPlate(perPlate)
                .total(total)
                .build();
    }

    public PackageQuoteResponse findBest(BigDecimal budget, int guestCount) {
        List<Package> all = packageRepository.findAllActiveWithDetails();
        Long bestId = pricingService.findBestPackage(all, budget, guestCount);
        return bestId != null ? calculatePrice(bestId, guestCount) : null;
    }

    // ── SAVED PACKAGES ────────────────────────────────────────────────────

    public List<SavedPackageResponse> getSaved(Long eventId, Long customerId) {
        return savedPackageRepository.findAllWithFilters(eventId, customerId)
                .stream().map(this::toSavedResponse).toList();
    }

    public SavedPackageResponse getSavedById(Long id) {
        SavedPackage sp = savedPackageRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Saved package not found: " + id));
        return toSavedResponse(sp);
    }

    @Transactional
    public SavedPackageResponse quickSave(SavePackageRequest req) {
        Package pkg   = packageRepository.findById(req.getPackageId())
                .orElseThrow(() -> new EntityNotFoundException("Package not found: " + req.getPackageId()));
        Event event   = eventRepository.findById(req.getEventId())
                .orElseThrow(() -> new EntityNotFoundException("Event not found: " + req.getEventId()));

        int guestCount = req.getGuestCount() != null ? req.getGuestCount() : event.getGuestCount();
        BigDecimal perPlate = pricingService.calcPerPlate(pkg.getBaseRate(), guestCount);
        BigDecimal total    = perPlate.multiply(BigDecimal.valueOf(guestCount));

        SavedPackage sp = SavedPackage.builder()
                .pkgNo(numberSequenceService.nextPackageNumber())
                .packageId(pkg.getId())
                .packageName(pkg.getName())
                .event(event)
                .customer(event.getCustomer())
                .perPlate(perPlate)
                .guestCount(guestCount)
                .total(total)
                .isCustomized(false)
                .build();

        // Copy sections and items from the default package
        for (PackageSection src : pkg.getSections()) {
            SavedPackageSection sec = SavedPackageSection.builder()
                    .savedPackage(sp)
                    .title(src.getTitle())
                    .sortOrder(src.getSortOrder())
                    .build();
            for (PackageItem item : src.getItems()) {
                sec.getItems().add(SavedPackageItem.builder()
                        .section(sec).name(item.getName()).build());
            }
            sp.getSections().add(sec);
        }

        return toSavedResponse(savedPackageRepository.save(sp));
    }

    @Transactional
    public SavedPackageResponse saveCustomized(CustomizePackageRequest req) {
        Package pkg   = packageRepository.findById(req.getPackageId())
                .orElseThrow(() -> new EntityNotFoundException("Package not found: " + req.getPackageId()));
        Event event   = eventRepository.findById(req.getEventId())
                .orElseThrow(() -> new EntityNotFoundException("Event not found: " + req.getEventId()));

        int guestCount = req.getGuestCount() != null ? req.getGuestCount() : event.getGuestCount();
        BigDecimal basePerPlate = pricingService.calcPerPlate(pkg.getBaseRate(), guestCount);

        // Count total default items and included items
        int totalDefault = pkg.getSections().stream()
                .mapToInt(s -> s.getItems().size()).sum();

        int included = 0;
        BigDecimal totalExtraCost = BigDecimal.ZERO;

        if (req.getSections() != null) {
            for (var sec : req.getSections()) {
                if (sec.getItems() != null) {
                    for (var item : sec.getItems()) {
                        if (Boolean.TRUE.equals(item.getIncluded())) {
                            included++;
                            if (item.getExtraCost() != null) {
                                totalExtraCost = totalExtraCost.add(item.getExtraCost());
                            }
                        }
                    }
                }
            }
        }
        if (req.getExtraItems() != null) {
            for (var ex : req.getExtraItems()) {
                if (ex.getCost() != null) totalExtraCost = totalExtraCost.add(ex.getCost());
            }
        }

        BigDecimal perPlate = pricingService.calcCustomizedPerPlate(
                basePerPlate, totalDefault, included, totalExtraCost);
        BigDecimal total = perPlate.multiply(BigDecimal.valueOf(guestCount));

        SavedPackage sp = SavedPackage.builder()
                .pkgNo(numberSequenceService.nextPackageNumber())
                .packageId(pkg.getId())
                .packageName(pkg.getName() + " (Customized)")
                .event(event)
                .customer(event.getCustomer())
                .perPlate(perPlate)
                .guestCount(guestCount)
                .total(total)
                .isCustomized(true)
                .build();

        // Build sections from customization
        int sOrder = 0;
        if (req.getSections() != null) {
            for (var secReq : req.getSections()) {
                SavedPackageSection sec = SavedPackageSection.builder()
                        .savedPackage(sp)
                        .title(secReq.getTitle())
                        .sortOrder(sOrder++)
                        .build();
                if (secReq.getItems() != null) {
                    for (var itemReq : secReq.getItems()) {
                        if (Boolean.TRUE.equals(itemReq.getIncluded())) {
                            String itemName = itemReq.getName() +
                                    (itemReq.getExtraCost() != null && itemReq.getExtraCost().compareTo(BigDecimal.ZERO) > 0
                                            ? " (+₹" + itemReq.getExtraCost() + ")" : "");
                            sec.getItems().add(SavedPackageItem.builder()
                                    .section(sec).name(itemName).build());
                        }
                    }
                }
                if (!sec.getItems().isEmpty()) sp.getSections().add(sec);
            }
        }
        if (req.getExtraItems() != null && !req.getExtraItems().isEmpty()) {
            SavedPackageSection extraSec = SavedPackageSection.builder()
                    .savedPackage(sp).title("Custom Add-ons").sortOrder(sOrder).build();
            for (var ex : req.getExtraItems()) {
                String name = ex.getName() + (ex.getCost() != null && ex.getCost().compareTo(BigDecimal.ZERO) > 0
                        ? " (+₹" + ex.getCost() + "/plate)" : "");
                extraSec.getItems().add(SavedPackageItem.builder().section(extraSec).name(name).build());
            }
            sp.getSections().add(extraSec);
        }

        return toSavedResponse(savedPackageRepository.save(sp));
    }

    @Transactional
    public void deleteSaved(Long id) {
        SavedPackage sp = savedPackageRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Saved package not found: " + id));
        savedPackageRepository.delete(sp);
    }

    // ── MAPPERS ───────────────────────────────────────────────────────────

    private PackageResponse toPackageResponse(Package p) {
        return PackageResponse.builder()
                .id(p.getId())
                .name(p.getName())
                .baseRate(p.getBaseRate())
                .isActive(p.getIsActive())
                .sections(p.getSections().stream().map(s ->
                        PackageSectionResponse.builder()
                                .id(s.getId()).title(s.getTitle()).sortOrder(s.getSortOrder())
                                .items(s.getItems().stream().map(i ->
                                        PackageItemResponse.builder()
                                                .id(i.getId()).name(i.getName())
                                                .extraCost(i.getExtraCost()).sortOrder(i.getSortOrder())
                                                .build()).toList())
                                .build()).toList())
                .build();
    }

    private SavedPackageResponse toSavedResponse(SavedPackage sp) {
        List<PackageSectionResponse> secs = sp.getSections().stream().map(s ->
                PackageSectionResponse.builder()
                        .id(s.getId()).title(s.getTitle()).sortOrder(s.getSortOrder())
                        .items(s.getItems().stream().map(i ->
                                PackageItemResponse.builder()
                                        .id(i.getId()).name(i.getName())
                                        .extraCost(BigDecimal.ZERO).sortOrder(0)
                                        .build()).toList())
                        .build()).toList();

        List<String> allItems = secs.stream()
                .flatMap(s -> s.getItems().stream().map(PackageItemResponse::getName))
                .collect(Collectors.toList());

        return SavedPackageResponse.builder()
                .id(sp.getId()).pkgNo(sp.getPkgNo())
                .packageId(sp.getPackageId()).packageName(sp.getPackageName())
                .eventId(sp.getEvent().getId()).eventName(sp.getEvent().getName())
                .customerId(sp.getCustomer().getId()).customerName(sp.getCustomer().getName())
                .perPlate(sp.getPerPlate()).guestCount(sp.getGuestCount())
                .total(sp.getTotal()).isCustomized(sp.getIsCustomized())
                .sections(secs).allMenuItems(allItems)
                .createdAt(sp.getCreatedAt())
                .build();
    }
}