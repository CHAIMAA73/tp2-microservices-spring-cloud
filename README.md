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
                                   │ routage dynamique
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

Micro-service de gestion des clients. L'entité `Customer` (id, name, email) est exposée automatiquement en API REST grâce à `@RepositoryRestResource`. Une projection `fullCustomer` permet de choisir les champs retournés.

![Figure 1](captures/1-customer-console.png)  
*Figure 1 : Démarrage du micro-service customer-service et insertion des clients*

![Figure 2](captures/2-customers-list.png)  
*Figure 2 : Liste des clients exposée par Spring Data REST*

![Figure 3](captures/3-customer-by-id.png)  
*Figure 3 : Consultation d'un client par son identifiant*

![Figure 4](captures/4-customers-projection.png)  
*Figure 4 : Liste des clients avec la projection fullCustomer*

## 4. Inventory-service

Micro-service de gestion des produits. L'entité `Product` (id UUID, name, price, quantity) est exposée en API REST.

![Figure 5](captures/5-inventory-console.png)  
*Figure 5 : Démarrage du micro-service inventory-service et insertion des produits*

![Figure 6](captures/6-products-list.png)  
*Figure 6 : Liste des produits exposée par Spring Data REST*

![Figure 7](captures/7-product-by-id.png)  
*Figure 7 : Consultation d'un produit par son identifiant*

## 5. Gateway et configuration statique des routes

La Gateway (Spring Cloud Gateway, basée sur WebFlux/Netty) est le point d'entrée unique. Dans un premier temps, les routes sont définies de façon statique dans `application.yml` : `/customers/**` vers le port 8081 et `/products/**` vers le port 8082.

![Figure 8](captures/8-gateway-console.png)  
*Figure 8 : Démarrage de la Gateway Spring Cloud sur le port 8888*

![Figure 9](captures/9-gateway-customers.png)  
*Figure 9 : Accès aux clients via la Gateway (routage statique)*

![Figure 10](captures/10-gateway-products.png)  
*Figure 10 : Accès aux produits via la Gateway (routage statique)*

## 6. Annuaire Eureka (Discovery Service)

Le `discovery-service` est un serveur Eureka (`@EnableEurekaServer`). Chaque micro-service s'y enregistre au démarrage avec son nom et son adresse.

![Figure 11](captures/11-eureka-dashboard.png)  
*Figure 11 : Tableau de bord Eureka avec les micro-services enregistrés*

## 7. Configuration dynamique des routes de la Gateway

Les routes statiques sont remplacées par un bean `DiscoveryClientRouteDefinitionLocator` : la Gateway construit automatiquement une route pour chaque service enregistré dans Eureka. L'URL prend la forme `http://localhost:8888/NOM-DU-SERVICE/...`.

![Figure 12](captures/12-gateway-dynamic-customers.png)  
*Figure 12 : Accès aux clients via la Gateway avec le routage dynamique*

![Figure 13](captures/13-gateway-dynamic-products.png)  
*Figure 13 : Accès aux produits via la Gateway avec le routage dynamique*

## 8. Billing-service avec OpenFeign

Le service de facturation gère les entités `Bill` et `ProductItem`. Le client et les produits ne sont pas stockés dans sa base : ils sont récupérés auprès de `customer-service` et `inventory-service` grâce aux interfaces **OpenFeign** `CustomerRestClient` et `ProductRestClient`, en utilisant le nom des services enregistrés dans Eureka. L'endpoint `/fullBill/{id}` retourne une facture complète (client + produits).

![Figure 14](captures/14-billing-console.png)  
*Figure 14 : Démarrage du billing-service et création des factures via OpenFeign*

![Figure 15](captures/15-bills-list.png)  
*Figure 15 : Liste des factures exposée par Spring Data REST*

![Figure 16](captures/16-fullbill.png)  
*Figure 16 : Facture complète avec le client et les produits récupérés via OpenFeign*

![Figure 17](captures/17-gateway-fullbill.png)  
*Figure 17 : Accès à la facture complète via la Gateway*

## 9. Service de configuration (Config Server)

Le `config-service` (`@EnableConfigServer`) lit les fichiers du dossier `config-repo` de ce dépôt GitHub : `application.properties` (configuration commune) et un fichier par service (`customer-service.properties`…). Grâce à `@RefreshScope` et à l'endpoint `/actuator/refresh`, une modification de la configuration est prise en compte sans redémarrer le service.

![Figure 18](captures/18-config-server.png)  
*Figure 18 : Configuration de customer-service servie par le Config Server*

![Figure 19](captures/19-test-config.png)  
*Figure 19 : Lecture des paramètres de configuration dans customer-service*

![Figure 20](captures/20-test-config-refresh.png)  
*Figure 20 : Prise en compte de la nouvelle configuration après /actuator/refresh*

![Figure 21](captures/21-eureka-all-services.png)  
*Figure 21 : Tous les micro-services enregistrés dans l'annuaire Eureka*

## 10. Client Angular

Le client Angular `ecom-web-app` consomme les micro-services uniquement à travers la Gateway (CORS autorisé pour `http://localhost:4200`).

![Figure 22](captures/22-angular-products.png)  
*Figure 22 : Client Angular — liste des produits*

![Figure 23](captures/23-angular-customers.png)  
*Figure 23 : Client Angular — liste des clients*

![Figure 24](captures/24-angular-bills.png)  
*Figure 24 : Client Angular — factures d'un client*

![Figure 25](captures/25-angular-bill-details.png)  
*Figure 25 : Client Angular — détails d'une facture*

---

## 11. Lancement du projet

Ordre de démarrage :

1. `discovery-service` (8761)
2. `config-service` (9999)
3. `customer-service` (8081) et `inventory-service` (8082)
4. `billing-service` (8083)
5. `gateway-service` (8888)
6. Client Angular :
   ```bash
   cd ecom-web-app
   npm install
   ng serve
   ```
   puis ouvrir `http://localhost:4200`

## 12. Conclusion

Cette activité a permis de mettre en place une architecture micro-services complète avec Spring Cloud : des services indépendants avec leur propre base de données, un annuaire Eureka pour la découverte des services, une Gateway avec routage statique puis dynamique, une communication entre services avec OpenFeign, une configuration centralisée avec Spring Cloud Config et un client Angular qui passe par la Gateway.
