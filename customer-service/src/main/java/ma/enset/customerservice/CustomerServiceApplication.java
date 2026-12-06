package ma.enset.customerservice;

import ma.enset.customerservice.entities.Customer;
import ma.enset.customerservice.repository.CustomerRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.data.rest.core.config.RepositoryRestConfiguration;

import java.util.List;

@SpringBootApplication
public class CustomerServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(CustomerServiceApplication.class, args);
    }

    @Bean
    CommandLineRunner commandLineRunner(CustomerRepository customerRepository,
                                        RepositoryRestConfiguration restConfiguration) {
        return args -> {
            restConfiguration.exposeIdsFor(Customer.class);
            List.of(
                    Customer.builder().name("Chaimaa").email("chaimaa@gmail.com").build(),
                    Customer.builder().name("Mohamed").email("mohamed@gmail.com").build(),
                    Customer.builder().name("Imane").email("imane@gmail.com").build()
            ).forEach(customerRepository::save);
            customerRepository.findAll().forEach(System.out::println);
        };
    }
}