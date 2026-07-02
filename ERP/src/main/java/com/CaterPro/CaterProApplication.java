package com.CaterPro;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class CaterProApplication {
    public static void main(String[] args) {
        SpringApplication.run(CaterProApplication.class, args);
    }
}