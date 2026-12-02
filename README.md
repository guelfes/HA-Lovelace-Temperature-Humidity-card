# Carte Température & Humidité

Une carte Lovelace pour afficher les capteurs de température et d'humidité de Home Assistant, dans le style de [HA-Lovelace-Volet-card](https://github.com/guelfes/HA-Lovelace-Volet-card).

## Fonctionnalités

- Découverte automatique des entités `sensor.*`
- Détection des classes d'appareil `temperature` et `humidity`
- Regroupement par pièce avec les zones Home Assistant
- Affichage en liste ou en grille de boutons
- Fiche complète du capteur au clic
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
| theme | string | v2 | `v2`, `auto` ou `ha` |
| language | string | auto | `auto`, `fr` ou `en` |
