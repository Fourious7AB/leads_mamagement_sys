package com.example.lead_backend;

import com.example.lead_backend.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class LeadBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(LeadBackendApplication.class, args);
	}

}
