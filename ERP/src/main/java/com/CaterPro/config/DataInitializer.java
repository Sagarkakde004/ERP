package com.CaterPro.config;

import com.CaterPro.entity.*;
import com.CaterPro.entity.Package;
import com.CaterPro.enums.*;
import com.CaterPro.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Idempotent database seeder.
 *
 * CRITICAL DESIGN RULES (read before touching this file):
 *  1. EVERY block is guarded by a `count() == 0` check on its OWN table.
 *     Re-running the app (or `mvn spring-boot:run` a hundred times) will
 *     NEVER insert duplicate rows, because each block only fires once,
 *     the very first time that table is empty.
 *  2. Passwords are hashed via the REAL injected `PasswordEncoder` bean
 *     at runtime — never a hard-coded BCrypt string. This guarantees the
 *     hash always matches whatever encoder/strength Spring Security is
 *     actually configured with, so login never mismatches.
 *  3. This class intentionally does NOT use data.sql / schema.sql.
 *     `spring.sql.init.mode=never` in application.yml, and ddl-auto=update
 *     lets Hibernate own the schema. This is the only seeding mechanism.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository           userRepository;
    private final CustomerRepository       customerRepository;
    private final EventRepository          eventRepository;
    private final PackageRepository        packageRepository;
    private final StaffRepository          staffRepository;
    private final PasswordEncoder          passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        seedUsers();
        seedCustomers();
        seedEvents();
        seedDefaultPackages();
        seedStaff();
        printStartupBanner();
    }

    private void printStartupBanner() {
        long users = userRepository.count();
        log.info("╔══════════════════════════════════════════════════════════╗");
        log.info("║           CaterPro ERP — Started Successfully            ║");
        log.info("╠══════════════════════════════════════════════════════════╣");
        log.info("║  Swagger UI:  http://localhost:8080/swagger-ui.html      ║");
        log.info("║  Health:      http://localhost:8080/api/health           ║");
        log.info("║  API Base:    http://localhost:8080/api                  ║");
        log.info("╠══════════════════════════════════════════════════════════╣");
        log.info("║  Users in DB: {}                                           ║", users);
        log.info("║  Login:       admin / admin123                            ║");
        log.info("║  Login:       manager / manager123                        ║");
        log.info("║  Login:       staff / staff123                             ║");
        log.info("╚══════════════════════════════════════════════════════════╝");
    }

    // ── USERS ────────────────────────────────────────────────────────────
    private void seedUsers() {
        if (userRepository.count() > 0) {
            log.info("Users table not empty — skipping user seed.");
            return;
        }
        log.info("Seeding users with live-encoded passwords...");

        userRepository.save(User.builder()
                .username("admin")
                .password(passwordEncoder.encode("admin123"))
                .fullName("Admin User")
                .email("admin@caterpro.in")
                .role(UserRole.ADMIN)
                .isActive(true)
                .build());

        userRepository.save(User.builder()
                .username("manager")
                .password(passwordEncoder.encode("manager123"))
                .fullName("Rahul Sharma")
                .email("rahul@caterpro.in")
                .role(UserRole.MANAGER)
                .isActive(true)
                .build());

        userRepository.save(User.builder()
                .username("staff")
                .password(passwordEncoder.encode("staff123"))
                .fullName("Priya Patel")
                .email("priya@caterpro.in")
                .role(UserRole.STAFF)
                .isActive(true)
                .build());

        log.info("✓ Seeded 3 users (admin/admin123, manager/manager123, staff/staff123)");
    }

    // ── CUSTOMERS ────────────────────────────────────────────────────────
    private void seedCustomers() {
        if (customerRepository.count() > 0) {
            log.info("Customers table not empty — skipping customer seed.");
            return;
        }

        customerRepository.save(Customer.builder()
                .name("Rajesh Kumar").phone("9876543210").email("rajesh@email.com")
                .address("123 MG Road, Latur, MH 413512").city("Latur")
                .type(CustomerType.Regular).notes("Prefers vegetarian menu")
                .totalEvents(0).build());

        customerRepository.save(Customer.builder()
                .name("Sunita Deshmukh").phone("9765432109").email("sunita@email.com")
                .address("45 Civil Lines, Latur, MH 413512").city("Latur")
                .type(CustomerType.VIP).notes("Premium client")
                .totalEvents(0).build());

        customerRepository.save(Customer.builder()
                .name("Anil Patil").phone("9654321098").email("anil@email.com")
                .address("78 Station Road, Osmanabad, MH 413501").city("Osmanabad")
                .type(CustomerType.Regular).notes("")
                .totalEvents(0).build());

        customerRepository.save(Customer.builder()
                .name("Kavita Jadhav").phone("9543210987").email("kavita@email.com")
                .address("12 Parvati Nagar, Latur, MH 413512").city("Latur")
                .type(CustomerType.Corporate).notes("Corporate events only")
                .totalEvents(0).build());

        log.info("✓ Seeded 4 customers");
    }

    // ── EVENTS ───────────────────────────────────────────────────────────
    private void seedEvents() {
        if (eventRepository.count() > 0) {
            log.info("Events table not empty — skipping event seed.");
            return;
        }
        // Re-fetch customers (they were just saved above, but be defensive
        // in case this method ever runs independently)
        var rajesh  = customerRepository.findAllByOrderByNameAsc().stream()
                .filter(c -> c.getName().equals("Rajesh Kumar")).findFirst().orElse(null);
        var sunita  = customerRepository.findAllByOrderByNameAsc().stream()
                .filter(c -> c.getName().equals("Sunita Deshmukh")).findFirst().orElse(null);
        var anil    = customerRepository.findAllByOrderByNameAsc().stream()
                .filter(c -> c.getName().equals("Anil Patil")).findFirst().orElse(null);
        var kavita  = customerRepository.findAllByOrderByNameAsc().stream()
                .filter(c -> c.getName().equals("Kavita Jadhav")).findFirst().orElse(null);

        if (rajesh == null || sunita == null || anil == null || kavita == null) {
            log.warn("Could not find seeded customers — skipping event seed.");
            return;
        }

        eventRepository.save(Event.builder()
                .name("Kumar Wedding Reception").customer(rajesh)
                .type(EventType.Wedding).date(LocalDate.of(2025, 2, 14))
                .venue("Garden Palace, Latur").guestCount(500)
                .status(EventStatus.confirmed)
                .budget(new BigDecimal("250000")).paid(new BigDecimal("180000"))
                .balance(new BigDecimal("70000"))
                .notes("Full wedding reception with dinner").build());

        eventRepository.save(Event.builder()
                .name("Deshmukh Anniversary Party").customer(sunita)
                .type(EventType.Anniversary).date(LocalDate.of(2025, 3, 20))
                .venue("Hotel Sai Palace, Latur").guestCount(200)
                .status(EventStatus.confirmed)
                .budget(new BigDecimal("145250")).paid(new BigDecimal("145250"))
                .balance(BigDecimal.ZERO)
                .notes("Anniversary celebration").build());

        eventRepository.save(Event.builder()
                .name("Patil Engagement").customer(anil)
                .type(EventType.Engagement).date(LocalDate.of(2025, 4, 10))
                .venue("Crystal Hall, Osmanabad").guestCount(300)
                .status(EventStatus.pending)
                .budget(new BigDecimal("180000")).paid(BigDecimal.ZERO)
                .balance(BigDecimal.ZERO).notes("").build());

        eventRepository.save(Event.builder()
                .name("TechCorp Annual Dinner").customer(kavita)
                .type(EventType.Corporate).date(LocalDate.of(2025, 5, 15))
                .venue("Convention Centre, Latur").guestCount(150)
                .status(EventStatus.confirmed)
                .budget(new BigDecimal("95000")).paid(new BigDecimal("50000"))
                .balance(new BigDecimal("45000"))
                .notes("Corporate annual dinner").build());

        eventRepository.save(Event.builder()
                .name("Sharma Birthday Celebration").customer(rajesh)
                .type(EventType.Birthday).date(LocalDate.of(2025, 6, 22))
                .venue("Rooftop Garden, Latur").guestCount(100)
                .status(EventStatus.pending)
                .budget(new BigDecimal("45000")).paid(BigDecimal.ZERO)
                .balance(BigDecimal.ZERO).notes("50th birthday bash").build());

        log.info("✓ Seeded 5 events");
    }

    // ── DEFAULT PACKAGES (the 4 catering menu templates) ────────────────
    private void seedDefaultPackages() {
        if (packageRepository.count() > 0) {
            log.info("Packages table not empty — skipping package seed.");
            return;
        }
        log.info("Seeding 4 default catering packages with full menus...");

        seedPackage1();
        seedPackage2();
        seedPackage3();
        seedPackage4();

        log.info("✓ Seeded 4 default packages with all menu sections/items");
    }

    private void seedPackage1() {
        Package pkg = Package.builder()
                .name("Package 1").baseRate(new BigDecimal("100")).isActive(true)
                .build();

        PackageSection menu = PackageSection.builder().pkg(pkg).title("Menu").sortOrder(1).build();
        addItems(menu,
                "Phulka Roti", "Jeera Rice", "Dal Fry", "Masala Baingan (Brinjal Curry)",
                "Masala Chana", "Dahi Vada", "Gulab Jamun", "Papad",
                "Moong Pakoda", "Salad", "Mineral Water");
        pkg.getSections().add(menu);

        packageRepository.save(pkg);
    }

    private void seedPackage2() {
        Package pkg = Package.builder()
                .name("Package 2").baseRate(new BigDecimal("150")).isActive(true)
                .build();

        PackageSection main = PackageSection.builder().pkg(pkg).title("Main Course").sortOrder(1).build();
        addItems(main,
                "Phulka Roti / Palak Puri", "Green Peas Rice", "Dal Tadka",
                "Matar Paneer", "Mixed Vegetable", "Gulab Jamun / Kala Jamun",
                "Moong Dal Halwa", "Dahi Bhalla", "Roasted Papad");
        pkg.getSections().add(main);

        PackageSection extras = PackageSection.builder().pkg(pkg).title("Extras").sortOrder(2).build();
        addItems(extras, "Aloo Bonda / Kachori", "Salad", "Noodles");
        pkg.getSections().add(extras);

        PackageSection live = PackageSection.builder().pkg(pkg).title("Live Counters").sortOrder(3).build();
        addItems(live, "Bhel Puri", "Pani Puri");
        pkg.getSections().add(live);

        PackageSection starters = PackageSection.builder().pkg(pkg).title("Starters").sortOrder(4).build();
        addItems(starters, "Tomato Soup", "Hara Bhara Kebab", "Mineral Water", "Starter-Dinner Table Service");
        pkg.getSections().add(starters);

        packageRepository.save(pkg);
    }

    private void seedPackage3() {
        Package pkg = Package.builder()
                .name("Package 3").baseRate(new BigDecimal("200")).isActive(true)
                .build();

        PackageSection starters = PackageSection.builder().pkg(pkg).title("Starters").sortOrder(1).build();
        addItems(starters, "Tomato Soup", "Crispy Veg", "Chilli Paneer");
        pkg.getSections().add(starters);

        PackageSection main = PackageSection.builder().pkg(pkg).title("Main Course").sortOrder(2).build();
        addItems(main,
                "Phulka Roti (Live)", "Masala Puri / Palak Puri", "Tandoori Roti",
                "Pulao Rice", "Steam Rice", "Dal Tadka (Live)", "Paneer Tikka Masala",
                "Kadai Paneer", "Dum Aloo / Veg Egg Curry", "Veg Kolhapuri / Mung Dumpling Curry",
                "Gatte Ki Sabzi", "Butter Naan", "Papad (Roasted)", "Raj Bhog Dahi Vada",
                "Noodles", "Fruit Custard", "Haldiram Pani Puri", "Ice Cream",
                "Assorted Pickles", "Starter-Dinner Table Service", "Mineral Water");
        pkg.getSections().add(main);

        packageRepository.save(pkg);
    }

    private void seedPackage4() {
        Package pkg = Package.builder()
                .name("Package 4").baseRate(new BigDecimal("250")).isActive(true)
                .build();

        PackageSection starters = PackageSection.builder().pkg(pkg).title("Starters").sortOrder(1).build();
        addItems(starters, "Tomato Soup / Pineapple Soup", "Crispy Veg Cutlet", "Paneer Tikka", "Veg Lollipop");
        pkg.getSections().add(starters);

        PackageSection main = PackageSection.builder().pkg(pkg).title("Main Course").sortOrder(2).build();
        addItems(main,
                "Phulka Roti (Live)", "Butter Naan", "Tandoori Roti", "Paratha",
                "Green Peas Rice", "Chana Pulao", "Dal Makhani (Live)", "Dal Fry",
                "Paneer Handi / Kadhai Paneer", "Gatte Ki Sabzi / Kashmiri Dum Aloo");
        pkg.getSections().add(main);

        PackageSection desserts = PackageSection.builder().pkg(pkg).title("Desserts & Extras").sortOrder(3).build();
        addItems(desserts,
                "Dry Fruit Kheer", "Fruit Custard", "Raj Bhog Dahi Vada", "Fruit Salad",
                "Ice Cream", "Assorted Pickles", "Roasted Papad", "Vegetable Salad",
                "Pickles", "Paneer Tikka", "Starter-Dinner Table Service");
        pkg.getSections().add(desserts);

        packageRepository.save(pkg);
    }

    /** Helper: adds a list of item names to a section, auto-incrementing sortOrder. */
    private void addItems(PackageSection section, String... names) {
        int order = 1;
        for (String name : names) {
            section.getItems().add(PackageItem.builder()
                    .section(section)
                    .name(name)
                    .extraCost(BigDecimal.ZERO)
                    .sortOrder(order++)
                    .build());
        }
    }

    // ── STAFF ────────────────────────────────────────────────────────────
    private void seedStaff() {
        if (staffRepository.count() > 0) {
            log.info("Staff table not empty — skipping staff seed.");
            return;
        }

        staffRepository.save(Staff.builder()
                .name("Mohammed Qureshi").phone("9876501234").email("qureshi@email.com")
                .role("Head Chef").department(Department.Kitchen)
                .salary(new BigDecimal("35000")).joinDate(LocalDate.of(2022, 6, 1))
                .status(StaffStatus.active).build());

        staffRepository.save(Staff.builder()
                .name("Suresh Waghmare").phone("9765012345").email("suresh@email.com")
                .role("Sous Chef").department(Department.Kitchen)
                .salary(new BigDecimal("25000")).joinDate(LocalDate.of(2023, 1, 15))
                .status(StaffStatus.active).build());

        staffRepository.save(Staff.builder()
                .name("Lalita Kamble").phone("9654123456").email("lalita@email.com")
                .role("Event Coordinator").department(Department.Operations)
                .salary(new BigDecimal("22000")).joinDate(LocalDate.of(2023, 4, 10))
                .status(StaffStatus.active).build());

        staffRepository.save(Staff.builder()
                .name("Prakash Gaikwad").phone("9543234567").email("prakash@email.com")
                .role("Waiter Supervisor").department(Department.Service)
                .salary(new BigDecimal("18000")).joinDate(LocalDate.of(2023, 7, 20))
                .status(StaffStatus.active).build());

        staffRepository.save(Staff.builder()
                .name("Sneha Thorat").phone("9432345678").email("sneha@email.com")
                .role("Accounts Manager").department(Department.Finance)
                .salary(new BigDecimal("28000")).joinDate(LocalDate.of(2022, 9, 5))
                .status(StaffStatus.active).build());

        staffRepository.save(Staff.builder()
                .name("Raju Kale").phone("9321456789").email("raju@email.com")
                .role("Driver").department(Department.Logistics)
                .salary(new BigDecimal("15000")).joinDate(LocalDate.of(2024, 1, 10))
                .status(StaffStatus.inactive).build());

        log.info("✓ Seeded 6 staff members");
    }
}