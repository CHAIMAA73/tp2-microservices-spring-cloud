# Activité Pratique N°2 : Architecture micro-services avec Spring Cloud

**Module :** Systèmes distribués — ENSET Mohammedia  
**Encadrant :** Pr. Mohamed YOUSSFI  
**Réalisé par :** Chaimaa ZANDAR — GLSID3

---

## 1. Objectif

Créer une application basée sur une architecture micro-services qui permet de gérer des **factures** contenant des **produits** et appartenant à un **client**.

## 2. Architecture

```
                         ┌────────────────────┐
                         │  Client Angular    │  :4200
                         └─────────┬──────────┘
                                   │
                         ┌─────────▼──────────┐
                         │  Gateway Service   │  :8888
                         └─────────┬──────────┘
                                   │ routage statique + dynamique
         ┌─────────────────────────┼─────────────────────────┐
         │                         │                         │
┌────────▼─────────┐   ┌───────────▼────────┐   ┌────────────▼───────┐
│ customer-service │   │ inventory-service  │   │  billing-service   │
│      :8081       │   │       :8082        │   │ :8083 (OpenFeign)  │
└──────────────────┘   └────────────────────┘   └────────────────────┘

┌──────────────────────────┐        ┌──────────────────────────┐
│ discovery-service :8761  │        │   config-service :9999   │
│   (annuaire Eureka)      │        │  (config-repo sur Git)   │
└──────────────────────────┘        └──────────────────────────┘
```

| Micro-service | Port | Rôle |
|---|---|---|
| `customer-service` | 8081 | Gestion des clients (Spring Data REST, H2) |
| `inventory-service` | 8082 | Gestion des produits (Spring Data REST, H2) |
| `billing-service` | 8083 | Gestion des factures, communique avec les autres services via OpenFeign |
| `gateway-service` | 8888 | Point d'entrée unique (Spring Cloud Gateway) |
| `discovery-service` | 8761 | Annuaire des services (Eureka Server) |
| `config-service` | 9999 | Configuration centralisée (Spring Cloud Config Server) |
| `ecom-web-app` | 4200 | Client Angular |

**Technologies :** Java 17, Spring Boot 4.2, Spring Cloud (Gateway, Eureka, OpenFeign, Config), Spring Data JPA / REST, H2, Lombok, Angular, Bootstrap.

---

## 3. Customer-service

Micro-service de gestion des clients. L'entité `Customer` (id, name, email) est stockée dans une base H2 et exposée automatiquement en API REST grâce à `@RepositoryRestResource`. Une projection `fullCustomer` permet de choisir les champs retournés.

![Figure 1](captures/customer-console.png)  
*Figure 1 : Démarrage du micro-service customer-service et insertion des clients*

![Figure 2](captures/customer-by-id.png)  
*Figure 2 : Consultation d'un client par son identifiant*

![Figure 3](captures/customers-projection.png)  
*Figure 3 : Liste des clients avec la projection fullCustomer*

## 4. Inventory-service

Micro-service de gestion des produits. L'entité `Product` (id UUID, name, price, quantity) est exposée en API REST avec Spring Data REST.

![Figure 4](captures/inventory-console.png)  
*Figure 4 : Démarrage du micro-service inventory-service et insertion des produits*

![Figure 5](captures/products-list.png)  
*Figure 5 : Liste des produits exposée par Spring Data REST*

![Figure 6](captures/product-by-id.png)  
*Figure 6 : Consultation d'un produit par son identifiant*

## 5. Gateway et configuration statique des routes

La Gateway (Spring Cloud Gateway, basée sur WebFlux/Netty, port 8888) est le point d'entrée unique de l'application. Les routes statiques sont définies dans `application.yml` : `/customers/**` est redirigé vers le port 8081 et `/products/**` vers le port 8082.

```yaml
spring:
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: r1
              uri: http://localhost:8081
              predicates:
                - Path=/customers/**
            - id: r2
              uri: http://localhost:8082
              predicates:
                - Path=/products/**
```

![Figure 7](captures/gateway-customers.png)  
*Figure 7 : Accès aux clients via la Gateway (routage statique)*

![Figure 8](captures/gateway-products.png)  
*Figure 8 : Accès aux produits via la Gateway (routage statique)*

## 6. Annuaire Eureka (Discovery Service)

Le `discovery-service` est un serveur Eureka (`@EnableEurekaServer`, port 8761). Chaque micro-service s'y enregistre au démarrage avec son nom (`CUSTOMER-SERVICE`, `INVENTORY-SERVICE`…) et son adresse, grâce à la dépendance Eureka Discovery Client et à la propriété :

```properties
eureka.client.service-url.defaultZone=http://localhost:8761/eureka
```

## 7. Configuration dynamique des routes de la Gateway

En plus des routes statiques, la Gateway déclare un bean `DiscoveryClientRouteDefinitionLocator` : elle construit automatiquement une route pour chaque service enregistré dans Eureka. Un service est alors accessible par son nom, sans connaître son adresse : `http://localhost:8888/CUSTOMER-SERVICE/customers`.

```java
@Bean
DiscoveryClientRouteDefinitionLocator dynamicRoutes(ReactiveDiscoveryClient rdc,
                                                    DiscoveryLocatorProperties dlp) {
    return new DiscoveryClientRouteDefinitionLocator(rdc, dlp);
}
```

## 8. Billing-service avec OpenFeign

Le service de facturation gère les entités `Bill` (date, id du client, lignes de facture) et `ProductItem` (id du produit, quantité, prix unitaire). Le client et les produits ne sont pas stockés dans sa base : ils sont récupérés auprès de `customer-service` et `inventory-service` grâce aux interfaces **OpenFeign** `CustomerRestClient` et `ProductRestClient`, qui utilisent le nom des services enregistrés dans Eureka.

```java
@FeignClient(name = "customer-service")
public interface CustomerRestClient {
    @GetMapping("/customers/{id}")
    Customer getCustomerById(@PathVariable("id") Long id);
}
```

L'endpoint `/fullBill/{id}` retourne une facture complète, avec le client et le détail des produits.

## 9. Service de configuration (Config Server)

Le `config-service` (`@EnableConfigServer`, port 9999) lit les fichiers du dossier `config-repo` de ce dépôt GitHub : `application.properties` (configuration commune à tous les services) et un fichier par service (`customer-service.properties`…).

![Figure 9](captures/config-server.png)  
*Figure 9 : Configuration de customer-service servie par le Config Server*

Dans `customer-service`, le contrôleur `ConfigTestController` lit ces paramètres avec `@Value`. Grâce à `@RefreshScope`, une modification poussée sur GitHub est prise en compte **sans redémarrer** le service, après un appel à l'endpoint Actuator :

```bash
curl.exe -X POST http://localhost:8081/actuator/refresh
```

![Figure 10](captures/test-config.png)  
*Figure 10 : Lecture des paramètres de configuration dans customer-service (x = 100)*

![Figure 11](captures/test-config-refresh.png)  
*Figure 11 : Prise en compte de la nouvelle valeur (x = 150) après /actuator/refresh, sans redémarrage*

## 10. Client Angular

Le client Angular `ecom-web-app` consomme les micro-services uniquement à travers la Gateway (CORS autorisé pour `http://localhost:4200` avec un `CorsWebFilter`). Il propose quatre pages : la liste des produits, la liste des clients, les factures d'un client et le détail d'une facture.

---

## 11. Lancement du projet

Ordre de démarrage :

1. `discovery-service` (8761)
2. `config-service` (9999)
3. `customer-service` (8081) et `inventory-service` (8082)
4. `billing-service` (8083), une fois customer et inventory visibles dans Eureka
5. `gateway-service` (8888)
6. Client Angular :
   ```bash
   cd ecom-web-app
   npm install
   npx ng serve
   ```
   puis ouvrir `http://localhost:4200`

## 12. Conclusion

Cette activité a permis de mettre en place une architecture micro-services avec Spring Cloud : des services indépendants avec leur propre base de données, une Gateway avec routage statique et dynamique, un annuaire Eureka pour la découverte des services, une communication entre services avec OpenFeign, une configuration centralisée sur Git avec rechargement à chaud, et un client Angular qui passe par la Gateway.
