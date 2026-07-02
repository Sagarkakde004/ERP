package com.CaterPro.service;

import com.CaterPro.dto.request.StaffRequest;
import com.CaterPro.dto.response.StaffResponse;
import com.CaterPro.entity.Staff;
import com.CaterPro.enums.Department;
import com.CaterPro.enums.StaffStatus;
import com.CaterPro.repository.StaffRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class StaffService {
    private final StaffRepository staffRepository;

    public Page<StaffResponse> findAll(String search, String status, String dept, int page, int size) {
        StaffStatus ss = status != null && !status.isBlank()
                ? StaffStatus.valueOf(status) : null;
        Department d = dept != null && !dept.isBlank()
                ? Department.valueOf(dept) : null;
        Pageable p = PageRequest.of(page, size, Sort.by("name"));
        return staffRepository.findAllWithFilters(
                        (search == null || search.isBlank()) ? null : search, ss, d, p)
                .map(this::toResponse);
    }

    public List<StaffResponse> getActive() {
        return staffRepository.findByStatusOrderByNameAsc(StaffStatus.active)
                .stream().map(this::toResponse).toList();
    }

    public StaffResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    public Map<String, Object> getStats() {
        return Map.of(
                "total", staffRepository.count(),
                "active", staffRepository.countByStatus(StaffStatus.active),
                "inactive", staffRepository.countByStatus(StaffStatus.inactive),
                "monthlyPayroll", staffRepository.totalActiveSalary()
        );
    }

    @Transactional
    public StaffResponse create(StaffRequest req) {
        Staff s = Staff.builder()
                .name(req.getName()).phone(req.getPhone()).email(req.getEmail())
                .role(req.getRole())
                .department(parseDept(req.getDepartment()))
                .salary(req.getSalary())
                .joinDate(req.getJoinDate())
                .status(parseStatus(req.getStatus()))
                .build();
        return toResponse(staffRepository.save(s));
    }

    @Transactional
    public StaffResponse update(Long id, StaffRequest req) {
        Staff s = getOrThrow(id);
        s.setName(req.getName());
        s.setPhone(req.getPhone());
        s.setEmail(req.getEmail());
        s.setRole(req.getRole());
        s.setDepartment(parseDept(req.getDepartment()));
        s.setSalary(req.getSalary());
        s.setJoinDate(req.getJoinDate());
        s.setStatus(parseStatus(req.getStatus()));
        return toResponse(staffRepository.save(s));
    }

    @Transactional
    public void delete(Long id) {
        Staff s = getOrThrow(id);
        s.setStatus(StaffStatus.inactive);
        staffRepository.save(s);
    }

    private Staff getOrThrow(Long id) {
        return staffRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Staff not found: " + id));
    }

    private StaffStatus parseStatus(String s) {
        if (s == null) return StaffStatus.active;
        try {
            return StaffStatus.valueOf(s);
        } catch (Exception e) {
            return StaffStatus.active;
        }
    }

    private Department parseDept(String d) {
        if (d == null) return Department.Kitchen;
        try {
            return Department.valueOf(d);
        } catch (Exception e) {
            return Department.Kitchen;
        }
    }

    private StaffResponse toResponse(Staff s) {
        return StaffResponse.builder()
                .id(s.getId()).name(s.getName()).phone(s.getPhone()).email(s.getEmail())
                .role(s.getRole()).department(s.getDepartment().name())
                .salary(s.getSalary()).joinDate(s.getJoinDate()).status(s.getStatus().name())
                .createdAt(s.getCreatedAt()).updatedAt(s.getUpdatedAt())
                .build();
    }
}
