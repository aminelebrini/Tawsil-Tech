<div align="center">

# TawsilTech

### La gestion des livraisons, de l'expédition au suivi.

Une interface web pour piloter les colis, les équipes de livraison et le suivi des destinataires depuis un seul endroit.

<br />

[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev/)

<br />

[Fonctionnalités](#fonctionnalités) · [Chatbot LLM](#chatbot-llm) · [Architecture](#architecture) · [Démarrage](#démarrage) · [Configuration](#configuration)

</div>

---

## Présentation

TawsilTech est le frontend d'une application de gestion de livraison. Il propose des espaces adaptés aux différents utilisateurs et communique avec une API backend configurée selon l'environnement.

## Fonctionnalités

| Espace | Ce qu'il permet de faire |
| --- | --- |
| **Administration** | Consulter le tableau de bord et gérer les colis, les zones, les livreurs et les destinataires. |
| **Client** | Accéder à son espace et consulter ses colis. |
| **Livreur** | Accéder à son espace et consulter les colis qui lui sont attribués. |
| **Suivi** | Rechercher et consulter le suivi d'un colis. |
| **Accès sécurisé** | Connexion, création de compte et accès aux pages selon le rôle de l'utilisateur. |

## Chatbot LLM

Le backend propose un endpoint `POST /chatbot/` qui transmet un message à un modèle configuré auprès d'un fournisseur compatible avec l'API OpenAI Chat Completions. L'accès à cette route nécessite un jeton Bearer valide, obtenu via `POST /auth/login`.

```http
POST /chatbot/
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "message": "Comment suivre mon colis ?"
}
```

Le backend renvoie la réponse du modèle au format `{"reply": "..."}`. Les conversations sont indépendantes : leur historique n'est pas conservé ni transmis. La connexion à un modèle se configure **côté backend** avec `LLM_API_URL`, `LLM_API_KEY` et `LLM_MODEL` (et éventuellement `LLM_TIMEOUT_SECONDS`). Ne placez jamais la clé API dans la configuration du frontend. Consultez le [README du backend](https://github.com/aminelebrini/TwsilTech-AI-Backend#chatbot-llm) pour les détails de configuration.

## Architecture

Le projet est organisé en deux parties complémentaires :

| Partie | Responsabilité | Dépôt |
| --- | --- | --- |
| **Frontend** | Interface web React : navigation, espaces utilisateur et appels à l'API. | Ce dépôt |
| **Backend** | API et services côté serveur. | [TwsilTech-AI-Backend](https://github.com/aminelebrini/TwsilTech-AI-Backend) |

Le frontend utilise `VITE_API_URL` comme adresse de l'API. Si cette variable n'est pas définie, il tente de joindre `http://localhost:8000`. Pour installer et lancer le serveur, consultez les instructions du [dépôt backend](https://github.com/aminelebrini/TwsilTech-AI-Backend).

## Démarrage

### Prérequis

- Node.js et npm
- Le backend lancé séparément si vous souhaitez utiliser les fonctionnalités connectées à l'API

### Installation et lancement

```bash
git clone https://github.com/aminelebrini/Tawsil-Tech.git
cd Tawsil-Tech
npm install
npm run dev
```

Vite affiche l'adresse locale à ouvrir dans le navigateur après le démarrage.

## Configuration

À la racine du projet, créez un fichier `.env` si votre API n'utilise pas l'adresse locale par défaut :

```env
VITE_API_URL=http://localhost:8000
```

Remplacez cette valeur par l'URL de votre API. Les variables préfixées par `VITE_` sont exposées au frontend : n'y placez pas de secrets.

## Scripts disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Lance le serveur de développement Vite. |
| `npm run build` | Vérifie les types TypeScript puis génère le build de production. |
| `npm run preview` | Sert localement le build de production. |
| `npm run lint` | Lance ESLint. |

## Technologies

- **React 19** et **TypeScript**
- **Vite** pour le développement et le build
- **React Router** pour la navigation
- **Axios** pour les requêtes vers l'API
- **Lucide React** pour les icônes
