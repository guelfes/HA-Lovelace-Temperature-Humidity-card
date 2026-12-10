# Carte Température & Humidité

Une carte Lovelace pour afficher les capteurs de température et d'humidité de Home Assistant.

![Apercu de la carte Temperature & Humidité](images/sensors-card-preview_HA_liste.png)
![Apercu de la carte Temperature & Humidité](images/sensors-card-preview_HA_boutons.png)
![Apercu de la carte Temperature & Humidité](images/sensors-card-preview_BleuNuit_liste.png)
![Apercu de la carte Temperature & Humidité](images/sensors-card-preview_BleuNuit_boutons.png)
![Apercu de la carte Temperature & Humidité](images/sensors-card-preview_BleuNuitClair_liste.png)
![Apercu de la carte Temperature & Humidité](images/sensors-card-preview_BleuNuitClair_boutons.png)

## Fonctionnalités

- Découverte automatique des entités `sensor.*`
- Détection des classes d'appareil `temperature` et `humidity`
- Regroupement par pièce avec les zones Home Assistant
- Affichage en liste ou en grille de boutons
- Fiche complète du capteur au clic
- Masquage optionnel du nom de l'appareil
- Regroupement optionnel température/humidité dans une même ligne ou tuile
- Aperçu optionnel de l'évolution de la température sur 24 heures
- Alertes visuelles configurables pour batterie, température et humidité
- Ajout des capteurs de pression
- Exclusion individuelle des capteurs des seuils
- Fenêtre modale détaillée au clic avec valeurs actuelles et seuils configurés
- Thèmes bleu nuit, clair et thème Home Assistant
- Interfaces française et anglaise

## Installation

### HACS

1. Ajoutez ce dépôt comme dépôt personnalisé HACS.
2. Installez **Carte Température & Humidité**.
3. Rechargez les ressources Lovelace.

### Installation manuelle

Copiez `sensors-card.js` dans `config/www/`, puis ajoutez la ressource :

```yaml
url: /local/sensors-card.js
type: module
```

## Utilisation

```yaml
type: custom:sensors-card
```

## Exemple

```yaml
type: custom:sensors-card
title: Température & humidité
layout: list
show_header: true
show_humidity: true
show_device_name: false
combine_temperature_humidity: true
show_temperature_graph: true
show_battery_alert: true
battery_low: 20
show_temperature_alert: true
temperature_low: 18
temperature_high: 26
show_humidity_alert: true
humidity_low: 30
humidity_high: 50
areas:
  - salon
  - chambre
exclude:
  - sensor.temperature_exterieure
```

## Configuration

| Option | Type | Défaut | Description |
|---|---|---|---|
| title | string | Température & humidité | Titre de la carte |
| icon | string | mdi:home-thermometer-outline | Icône principale |
| areas | list | toutes | Zones à afficher |
| exclude | list | aucune | Capteurs à masquer |
| layout | string | list | `list` ou `buttons` |
| show_header | boolean | true | Affiche l'en-tête |
| show_humidity | boolean | true | Affiche les capteurs d'humidité |
| show_device_name | boolean | true | Masque ou affiche le nom de l'appareil |
| combine_temperature_humidity | boolean | false | Regroupe la température et l'humidité dans la même ligne ou tuile |
| show_temperature_graph | boolean | false | Affiche un aperçu de l'évolution sur les dernières 24 heures |
| show_battery_alert | boolean | false | Affiche les capteurs batterie et l'alerte visuelle |
| battery_low | number | 20 | Seuil batterie considéré faible, en `%` |
| show_temperature_alert | boolean | false | Active les alertes visuelles de température |
| temperature_low | number | 18 | Seuil bas de température |
| temperature_high | number | 26 | Seuil haut de température |
| show_humidity_alert | boolean | false | Active les alertes visuelles d'humidité |
| humidity_low | number | 30 | Seuil bas d'humidité (`%`) — repère OMS : 30 % |
| humidity_high | number | 50 | Seuil haut d'humidité (`%`) — repère OMS : 50 % |
| threshold_exclude | list | aucune | Entités exclues de toutes les alertes de seuil |
| theme | string | v2 | `v2`, `auto` ou `ha` |
| language | string | auto | `auto`, `fr` ou `en` |
