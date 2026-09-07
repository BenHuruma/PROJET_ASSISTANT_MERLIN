# Merlin — Assistant personnel local

## Présentation

Merlin est un assistant personnel intelligent qui fonctionne localement dans votre navigateur. Il planifie vos demandes, propose des missions, attend votre validation avant toute action sensible, et conserve une mémoire transparente de vos interactions.

Conçu selon un cahier des charges strict, Merlin respecte le principe de **permission explicite** : tout est interdit par défaut, et rien n'est exécuté sans votre accord.

## Fonctionnalités

### Conversation
- Discutez avec Merlin par écrit ou par voix (push-to-talk)
- Chaque demande génère automatiquement une proposition de mission
- Les messages sont persistés dans la base de données et rechargés au redémarrage

### Missions
- Chaque demande devient une mission avec un plan détaillé en étapes
- Statuts : en attente, en cours, en pause, terminée, annulée
- Vous gardez le contrôle : valider, mettre en pause, refuser ou annuler à tout moment

### Journal d'activité
- Toutes les décisions et changements d'état sont enregistrés (append-only)
- Chaque entrée possède une date, un type d'événement et un message descriptif

### Observateur système
- Merlin observe l'environnement du navigateur en lecture seule
- Connectivité, cœurs logiques, mémoire JavaScript, plateforme
- Aucune action n'est exécutée, aucune donnée sensible n'est exposée

### Actions contrôlées
- Liste blanche d'actions natives (calculatrice, bloc-notes, analyse Defender)
- Chaque action est décrite avant exécution avec son niveau de risque (P2/P3)
- Confirmation explicite requise avant toute action
- Après confirmation, l'action est mise en file dans la base de données
- L'hôte Windows local récupère les actions en attente, vérifie la liste blanche, exécute et renvoie le résultat
- Le statut (en attente, en cours d'exécution, terminé, échoué) est visible en temps réel dans l'interface

### Mémoire locale
- **Mémoire de session** : messages conservés avec recherche textuelle
- **Mémoire de mission** : missions et événements associés
- **Mémoire préférentielle** : préférences validées explicitement par l'utilisateur
- Effacement de la conversation possible sans toucher aux préférences

### Voix locale
- Push-to-talk avec transcription en temps réel
- Synthèse vocale en français avec vitesse réglable
- Interruption immédiate de la lecture vocale
- Arrêt du microphone en cas d'urgence
- Aucune dépendance externe : utilise les API natives du navigateur (Web Speech API)

### Paramètres
- Activation/désactivation de la voix
- Réglage de la vitesse de synthèse vocale
- Lecture automatique des réponses
- Mot de réveil réglable (désactivé par défaut, persistant dans la mémoire préférentielle)
- Mode compact (réduction des espacements)
- Confirmation destructive (demande avant suppression)
- Gestion des données : effacer conversation, journal ou préférences

### Agent développeur isolé
- Génération de brouillons en TypeScript ou Python à partir d'une demande
- Analyse de risques : aucune commande système, aucune écriture de fichier, aucune exécution automatique
- Tests simulés : présence du brouillon, sortie contrôlée, exécution système bloquée par conception
- Validation humaine obligatoire avant toute modification du projet
- Aucun code généré n'est exécuté sur le système principal

### Recherche web optionnelle
- Désactivée par défaut conformément au principe de permission explicite
- Liste blanche de domaines contrôlée par l'utilisateur
- Chaque requête est journalisée avec son mode (désactivé/connecté), ses domaines autorisés et ses citations
- Aucun connecteur externe actif dans cette version : les requêtes sont tracées mais non exécutées

### Autonomie adaptative
- Conseiller multi-agent qui évalue le risque d'une demande et propose un niveau d'autonomie
- Classification P1 (observation) à P4 (action critique) avec permissions contextuelles associées
- Proposition d'automatisation contrôlée par un agent planificateur, un agent validation et un agent sécurité
- Aucune automatisation activée sans validation explicite de l'utilisateur
- La validation reste temporaire et n'accorde aucun privilège permanent

## Architecture technique

### Frontend
- **React 18** avec TypeScript
- **Vite** comme bundler
- **CSS personnalisé** avec design system (variables CSS, animations, responsive)

### Backend
- **Supabase** (PostgreSQL) pour la persistance des données
- Tables : `merlin_missions`, `merlin_audit_logs`, `merlin_messages`, `merlin_preferences`, `merlin_web_searches`, `merlin_action_queue`
- Row Level Security (RLS) activé sur toutes les tables
- Edge Function `merlin-action-relay` : relais entre l'interface web et l'hôte Windows

### Hôte Windows natif
- Script PowerShell (`windows-host/merlin-host.ps1`) qui interroge la file d'actions
- Liste blanche stricte : seules les actions autorisées sont exécutées
- Toute action non reconnue est automatiquement bloquée et signalée comme échouée
- L'hôte met à jour le statut et le résultat dans la base de données

### Voix
- **Web Speech API** (SpeechRecognition + SpeechSynthesis)
- Aucun service externe, aucune donnée envoyée à un tiers

## Structure du projet

```
project/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
├── src/
│   ├── App.tsx          # Composant principal (toutes les vues)
│   ├── main.tsx         # Point d'entrée React
│   ├── index.css        # Design system complet
│   ├── vite-env.d.ts
│   └── lib/
│       └── supabase.ts  # Client Supabase
└── supabase/
    └── migrations/
        ├── 20260904225527_create_merlin_mvp_tables.sql
        ├── 20260906093202_create_merlin_conversation_memory.sql
        └── 20260906094000_create_merlin_preferences_memory.sql
```

## Installation et démarrage

```bash
npm install
npm run dev
```

Le serveur de développement démarre automatiquement sur le port Vite par défaut.

## Build de production

```bash
npm run build
npm run preview
```

## Tests du noyau

Le projet inclut une suite de tests unitaires qui valide le cœur sécurisé de Merlin :

```bash
npm test
```

Scénarios couverts :
- **Classification des risques** : P1 (observation), P2 (action réversible), P3 (action externe), P4 (action critique)
- **Permissions contextuelles** : chaque niveau déclenche les bonnes permissions (lecture seule, outil ciblé, service externe, confirmation à chaque opération)
- **Transitions de mission** : awaiting_approval → running, running → paused/completed/cancelled, états terminaux bloqués
- **Cohérence de la table de transitions** : 5 états, les états terminaux n'acceptent aucune transition
- **Politique de sécurité** : expiration des permissions, limites d'exécution, révocation, confirmation requise, correspondance agent/outil
- **Liste blanche de domaines** : domaine exact accepté, sous-domaine accepté, domaine ressemblant bloqué, attaque par suffixe bloquée
- **Validation des chemins** : chemin simple accepté, traversal `..` bloqué, chemins absolus Unix et Windows bloqués, chemin vide refusé
- **Tentatives d'accès** : agent inconnu, outil différent, permission épuisée ou expirée, permission révoquée et contournement de confirmation refusés
- **Cycle de mission** : démarrage depuis awaiting_approval, pause, reprise, arrêt d'urgence
- **Arrêt d'urgence** : annule la mission, bloque tous les outils ultérieurs, vide les agents actifs
- **Panne d'agent** : l'agent défaillant est retiré des agents actifs et enregistré dans les agents en panne
- **Passerelle d'outils** : outil autorisé seulement si mission en cours, permission active et confirmée, agent correspondant

## Dépôt GitHub

```
https://github.com/BenHuruma/PROJET_ASSISTANT_MERLIN
```

## Principes de sécurité

1. **Permission explicite** : toute action sensible nécessite une validation explicite de l'utilisateur
2. **Transparence** : chaque décision est journalisée avec sa date et sa source
3. **Contrôle utilisateur** : arrêt d'urgence, pause, annulation disponibles à tout moment
4. **Données locales** : les préférences et la mémoire restent sous votre contrôle
5. **Voix native** : aucune donnée vocale n'est envoyée à un service externe

## Roadmap

- [x] Conversation avec persistance
- [x] Missions avec plans et statuts
- [x] Journal d'activité append-only
- [x] Observateur système en lecture seule
- [x] Actions contrôlées avec confirmation
- [x] Mémoire locale (session, mission, préférentielle)
- [x] Voix locale (push-to-talk, synthèse, interruption)
- [x] Paramètres (voix, affichage, gestion des données)
- [x] Agent développeur isolé (brouillon, analyse, tests simulés)
- [x] Recherche web optionnelle (liste blanche, journalisation, citations)
- [x] Autonomie adaptative (classification P1-P4, permissions contextuelles, validation)
- [x] Tests du noyau (classification, permissions, transitions de mission)
- [x] Tests de sécurité (outil non autorisé, expiration, révocation, confirmation, liste blanche, chemins malveillants)
- [x] Tests d'intégration (cycle de mission, arrêt d'urgence, panne d'agent, passerelle d'outils)
- [x] Mot de réveil réglable (désactivé par défaut, persistant)
- [x] Hôte Windows natif pour exécution des actions contrôlées
- [x] Mode hors ligne complet avec synchronisation différée
- [x] Mode sombre avec bouton de bascule
