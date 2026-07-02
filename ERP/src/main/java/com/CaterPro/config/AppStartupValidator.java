package com.CaterPro.config;

import com.CaterPro.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class AppStartupValidator implements ApplicationRunner {

    private final UserRepository userRepository;

    @Override
    public void run(ApplicationArguments args) {
        long userCount = userRepository.count();
        log.info("╔══════════════════════════════════════════════════════════╗");
        log.info("║           CaterPro ERP — Started Successfully            ║");
        log.info("╠══════════════════════════════════════════════════════════╣");
        log.info("║  Swagger UI:  http://localhost:8080/swagger-ui.html      ║");
        log.info("║  Health:      http://localhost:8080/actuator/health      ║");
        log.info("║  API Base:    http://localhost:8080/api                  ║");
        log.info("╠══════════════════════════════════════════════════════════╣");
        log.info("║  Users in DB: {}                                          ║", userCount);
        if (userCount == 0) {
            log.warn("║  ⚠ No users found! Set sql.init.mode=always and restart  ║");
        } else {
            log.info("║  ✓ Database seeded. Login: admin / admin123              ║");
        }
        log.info("╚══════════════════════════════════════════════════════════╝");
    }
}