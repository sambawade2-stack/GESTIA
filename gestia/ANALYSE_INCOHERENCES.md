# Analyse des Incohérences - GESTIA

## Problèmes Identifiés

### 1. Confusion entre Tenant et Occupant
- **Problème** : Le schéma Prisma définit deux modèles séparés : `Tenant` et `Occupant`
- **Réalité** : Le modèle `Occupant` n'est presque jamais utilisé dans le code
- **Impact** : Confusion, code redondant
- **Solution** : Supprimer le modèle `Occupant` du schéma ou clarifier son usage

### 2. Incohérence dans les noms de champs Prisma vs Frontend
- **Property** :
  - Prisma : `name`, `address`
  - API/Frontend : mélange entre `name`/`nom` et `address`/`adresse`
  
- **Unit** :
  - Prisma : `prix` (prix du loyer)
  - Frontend : `loyer`
  - API : parfois `prix`, parfois transformé en `loyer`

### 3. Incohérence dans les enums de statut
- **Prisma TenantStatus** : `ACTIF`, `EN_RETARD`, `PREAVIS`, `INACTIF`
- **Frontend** : `actif`, `en_retard`, `préavis`, `vacant`, `inactif`
- **Problème** : 
  - Conversion inconsistante entre majuscules/minuscules
  - `vacant` n'existe pas dans Prisma mais est utilisé dans le frontend
  - Mapping parfois incorrect dans les API routes

### 4. Relations Unit-Tenant
- **Prisma** : `Unit` a deux relations optionnelles : `tenant` (Tenant) et `occupant` (Occupant)
- **Usage réel** : Seulement `tenant` est utilisé partout
- **Problème** : Relation `occupant` jamais utilisée, source de confusion

### 5. Transformation de données inconsistante
- Les API routes transforment les données Prisma vers le format frontend de manière inconsistante
- Certaines routes retournent `name`, d'autres `nom`
- Certaines routes retournent `prix`, d'autres `loyer`

## Plan de Correction

1. **Standardiser les noms de champs** : 
   - Les API routes doivent toujours retourner `nom`, `adresse`, `loyer` (format frontend)
   
2. **Corriger les enums de statut** :
   - Standardiser le mapping : Prisma → Frontend
   - Clarifier le statut `vacant` : c'est un état d'unité sans tenant, pas un statut de tenant
   
3. **Nettoyer le modèle Occupant** :
   - Supprimer la relation `occupant` de `Unit` dans Prisma
   - Supprimer le modèle `Occupant` s'il n'est pas utilisé
   
4. **Uniformiser les transformations** :
   - Créer des fonctions utilitaires pour transformer les données Prisma → Frontend
   - Utiliser ces fonctions dans toutes les API routes

## Actions Immédiates

1. ✅ Corriger les API routes pour utiliser un format de données cohérent
2. ✅ Uniformiser les mappings de statut
3. ✅ Supprimer les références au modèle Occupant si inutilisé
4. ✅ Standardiser les noms de champs dans les réponses API
5. ✅ Supprimer le modèle Occupant du schéma Prisma
6. ✅ Supprimer la table occupants de la base de données via migration
7. ✅ Nettoyer les scripts de nettoyage (clear.ts, clean.ts)

## État Final

- ✅ Le modèle `Occupant` a été complètement supprimé du schéma Prisma
- ✅ La relation `occupant` a été supprimée du modèle `Unit`
- ✅ La migration a été créée et appliquée : `20260121014328_remove_occupant_model`
- ✅ La table `occupants` a été supprimée de la base de données
- ✅ Les scripts de nettoyage ont été mis à jour pour ne plus référencer `occupant`
- ✅ Toutes les transformations utilisent maintenant des fonctions standardisées dans `transformations.ts`