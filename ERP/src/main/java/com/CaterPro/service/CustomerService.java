package com.CaterPro.service;

import com.CaterPro.dto.request.CustomerRequest;
import com.CaterPro.dto.response.CustomerResponse;
import com.CaterPro.dto.response.CustomerSummaryResponse;
import com.CaterPro.entity.Customer;
import com.CaterPro.enums.CustomerType;
import com.CaterPro.repository.CustomerRepository;
import com.CaterPro.repository.EventRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final EventRepository eventRepository;

//    public Page<CustomerResponse> findAll(String search, String type, int page, int size, String sortBy) {
//        CustomerType customerType = null;
//        if (type != null && !type.isBlank()) {
//            try { customerType = CustomerType.valueOf(type); } catch (Exception ignored) {}
//        }
//        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
//        return customerRepository.findAllWithFilters(
//                        search == null || search.isBlank() ? null : search,
//                        customerType, pageable)
//                .map(this::toResponse);
//    }
public Page<CustomerResponse> findAll(String search,
                                      String type,
                                      int page,
                                      int size,
                                      String sortBy) {

    CustomerType customerType = null;

    if (type != null && !type.isBlank()) {
        try {
            customerType = CustomerType.valueOf(type);
        } catch (Exception ignored) {
        }
    }

    Pageable pageable = PageRequest.of(page, size);

    return customerRepository.findAllWithFilters(
            search == null || search.isBlank() ? null : search,
            customerType != null ? customerType.name() : null,
            pageable
    ).map(this::toResponse);
}
public List<CustomerSummaryResponse> getSummary() {
        return customerRepository.findAllByOrderByNameAsc().stream()
                .map(c -> CustomerSummaryResponse.builder()
                        .id(c.getId()).name(c.getName())
                        .phone(c.getPhone()).city(c.getCity())
                        .type(c.getType().name()).build())
                .toList();
    }

    public CustomerResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    @Transactional
    public CustomerResponse create(CustomerRequest req) {
        Customer c = Customer.builder()
                .name(req.getName())
                .phone(req.getPhone())
                .email(req.getEmail())
                .address(req.getAddress())
                .city(req.getCity())
                .type(parseType(req.getType()))
                .notes(req.getNotes())
                .totalEvents(0)
                .build();
        return toResponse(customerRepository.save(c));
    }

    @Transactional
    public CustomerResponse update(Long id, CustomerRequest req) {
        Customer c = getOrThrow(id);
        c.setName(req.getName());
        c.setPhone(req.getPhone());
        c.setEmail(req.getEmail());
        c.setAddress(req.getAddress());
        c.setCity(req.getCity());
        c.setType(parseType(req.getType()));
        c.setNotes(req.getNotes());
        return toResponse(customerRepository.save(c));
    }

    @Transactional
    public void delete(Long id) {
        Customer c = getOrThrow(id);
        long eventCount = eventRepository.findByCustomer_IdOrderByDateDesc(c.getId()).size();
        if (eventCount > 0) {
            throw new IllegalStateException(
                    "Cannot delete customer with " + eventCount + " associated event(s). Remove events first.");
        }
        customerRepository.delete(c);
    }

    public Map<String, Object> getStats() {
        return Map.of(
                "total", customerRepository.count(),
                "regular", customerRepository.countByType(CustomerType.Regular),
                "vip", customerRepository.countByType(CustomerType.VIP),
                "corporate", customerRepository.countByType(CustomerType.Corporate)
        );
    }

    private Customer getOrThrow(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Customer not found with id: " + id));
    }

    private CustomerType parseType(String type) {
        if (type == null) return CustomerType.Regular;
        try { return CustomerType.valueOf(type); } catch (Exception e) { return CustomerType.Regular; }
    }

    public CustomerResponse toResponse(Customer c) {
        return CustomerResponse.builder()
                .id(c.getId()).name(c.getName()).phone(c.getPhone())
                .email(c.getEmail()).address(c.getAddress()).city(c.getCity())
                .type(c.getType().name()).notes(c.getNotes())
                .totalEvents(c.getTotalEvents())
                .createdAt(c.getCreatedAt()).updatedAt(c.getUpdatedAt())
                .build();
    }
}