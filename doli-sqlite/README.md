# Doli SQLite — Spring Boot API

API REST Spring Boot 3 avec base SQLite locale pour Doli App.

## Stack

- **Java 17**
- **Spring Boot 3.2.5**
- **Spring Data JPA** + Hibernate Community Dialects
- **SQLite** via `sqlite-jdbc` (Xerial)
- **OpenCSV** pour le parsing CSV
- **Lombok**

## Démarrage rapide

### Prérequis
- Java 17+
- Maven 3.8+

### Lancer le serveur

```bash
mvn spring-boot:run
```

L'API tourne sur **http://localhost:8080**

La base SQLite est créée automatiquement dans `./data/doli_app.db`

Les images sont stockées dans `./data/images/`

---

## Endpoints

### Salaires

| Méthode | URL | Description |
|---|---|---|
| GET | `/salaires` | Liste tous les salaires |
| GET | `/salaires/{id}` | Un salaire par ID |
| POST | `/salaires` | Créer un salaire (+ paiements) |
| PUT | `/salaires/{id}` | Mettre à jour |
| DELETE | `/salaires/{id}` | Supprimer |

### Import

| Méthode | URL | Description |
|---|---|---|
| POST | `/import/csv` | Importer 2 fichiers CSV (`file1`, `file2`) |
| POST | `/import/zip` | Importer un ZIP d'images (`file`) |
| GET | `/import/logs` | 20 derniers imports |

### Reset

| Méthode | URL | Description |
|---|---|---|
| DELETE | `/reset` | Supprime toutes les données + images |

### Images

| Méthode | URL | Description |
|---|---|---|
| GET | `/images/{filename}` | Servir une image stockée |

---

## Format JSON — Créer un salaire

```json
POST /salaires
{
  "nom": "Rakoto",
  "prenom": "Jean",
  "genre": "Homme",
  "poste": "Développeur",
  "salaireBrut": 1500000,
  "dateReglement": "2026-01-31",
  "paiements": [
    { "montant": 750000, "dateReglement": "2026-01-15" },
    { "montant": 750000, "dateReglement": "2026-01-31" }
  ]
}
```

## Format CSV attendu

Le CSV doit avoir un header. Colonnes reconnues :
- `nom` (ou `name`)
- `prenom` (ou `firstname`, `first_name`, `prénom`)
- `genre` (ou `gender`, `sexe`)
- `poste` (ou `position`, `fonction`, `job`)
- `salaire_brut` (ou `salaire`, `salary`, `montant`)
- `date_reglement` (ou `date`, `date_paiement`, `payment_date`)

Formats de date acceptés : `yyyy-MM-dd`, `dd/MM/yyyy`, `dd-MM-yyyy`, `MM/dd/yyyy`

## Configuration CORS

Par défaut autorisé pour `http://localhost:5173` (Vite) et `http://localhost:3000`.

Modifier dans `application.properties` :
```properties
app.cors.allowed-origins=http://localhost:5173,http://localhost:3000
```

## Structure du projet

```
src/main/java/com/doliapp/
├── DoliSqliteApplication.java
├── controller/
│   ├── SalaireController.java
│   ├── ImportController.java
│   ├── ResetController.java
│   └── ImageController.java
├── service/
│   ├── SalaireService.java
│   ├── ImportService.java
│   ├── ResetService.java
│   └── ImageService.java
├── repository/
│   ├── SalaireRepository.java
│   ├── PaiementRepository.java
│   └── ImportLogRepository.java
├── model/
│   ├── Salaire.java
│   ├── Paiement.java
│   ├── ImportLog.java
│   └── SalaireDTO.java
└── config/
    ├── CorsConfig.java
    ├── GlobalExceptionHandler.java
    └── DataInitializer.java
```
