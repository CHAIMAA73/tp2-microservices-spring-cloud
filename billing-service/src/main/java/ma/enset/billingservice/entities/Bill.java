package ma.enset.billingservice.entities;

import jakarta.persistence.*;
import lombok.*;
import ma.enset.billingservice.model.Customer;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@NoArgsConstructor @AllArgsConstructor @Getter @Setter @Builder
public class Bill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private LocalDate billingDate;
    private Long customerId;

    @OneToMany(mappedBy = "bill")
    @Builder.Default
    private List<ProductItem> productItems = new ArrayList<>();

    // Pas stocke en base : recupere depuis customer-service via OpenFeign
    @Transient
    private Customer customer;
}
