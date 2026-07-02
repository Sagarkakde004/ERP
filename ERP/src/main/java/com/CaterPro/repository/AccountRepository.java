package com.CaterPro.repository;

import com.CaterPro.entity.Account;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface AccountRepository extends JpaRepository<Account, Long> {
    Page<Account> findByTypeOrderByDateDesc(String type, Pageable pageable);

    Page<Account> findAllByOrderByDateDesc(Pageable pageable);

    List<Account> findByInvoiceId(Long invoiceId);

    @Query("SELECT COALESCE(SUM(a.amount),0) FROM Account a WHERE a.type = :type")
    BigDecimal sumByType(@Param("type") String type);

    @Query("SELECT a.category, COALESCE(SUM(a.amount),0) FROM Account a WHERE a.type='expense' GROUP BY a.category")
    List<Object[]> expensesByCategory();

    @Query("SELECT COALESCE(SUM(a.amount),0) FROM Account a WHERE a.type='income' AND FUNCTION('TO_CHAR',a.date,'YYYY-MM') = :month")
    BigDecimal incomeForMonth(@Param("month") String month);

    @Query("SELECT COALESCE(SUM(a.amount),0) FROM Account a WHERE a.type='expense' AND FUNCTION('TO_CHAR',a.date,'YYYY-MM') = :month")
    BigDecimal expenseForMonth(@Param("month") String month);
}
