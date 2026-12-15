# Features — ViteSakuga

Inventaire des fonctionnalités visibles de ViteSakuga (clone de Sakugabooru), vérifié contre le code au **2026-09-12**.

Les pages publiques de posts et de playlists utilisent également les données chargées pour leurs titres et descriptions de partage. Les états vides du feed, playlists, news, wiki, séries, profils, modération, recherches sauvegardées, passkeys, commentaires et tags utilisent une primitive commune `src/components/EmptyState.tsx`.

## Sommaire

- [Pages publiques & navigation](#pages-publiques--navigation)
- [Upload & création de contenu](#upload--création-de-contenu)
- [Interaction communautaire](#interaction-communautaire)
- [Authentification & comptes](#authentification--comptes)
- [Espace admin / staff](#espace-admin--staff)
- [API (server functions)](#api-server-functions)
- [Tests](#tests)
- [Infrastructure & configuration](#infrastructure--configuration)
- [Schéma de base de données](#schéma-de-base-de-données)

---

## Pages publiques & navigation

### Actualités du produit

Le fil public `/news` présente les annonces de ViteSakuga de la plus récente à la plus ancienne. Chaque article possède sa page `/news/<slug>`, un titre, un résumé, une date et un corps Markdown. Liens depuis la navigation desktop et le menu mobile. Les articles sont conservés dans `src/content/news/`, enregistrés dans `src/lib/news/news.ts` et publiés avec les déploiements ; pas d’éditeur admin ni de base de données. Voir [Publication des actualités](./news.md).

### Wiki communautaire

Le wiki `/wiki` rassemble la documentation permanente de ViteSakuga. Chaque article possède sa page `/wiki/<slug>` avec un titre, un résumé, une catégorie et un corps Markdown ; l’index regroupe les articles par catégorie dans l’ordre du registre. Liens depuis la navigation desktop et le menu mobile. Les articles sont conservés dans `src/content/wiki/`, enregistrés dans `src/lib/wiki/wiki.ts` et publiés avec les déploiements ; pas d’éditeur admin ni de base de données. Voir [Publication du wiki](./wiki.md).

### Page d’aide

La page `/help` répond aux questions fréquentes (compte, upload, votes, suggestions d’édition, signalements, sécurité, raccourcis clavier) dans un corps Markdown unique conservé dans `src/content/help/help.md`, rendu avec les mêmes styles que le wiki et les actualités. Liens depuis la navigation desktop et le menu mobile ; la page renvoie vers le wiki et les actualités. Pas d’éditeur admin ni de base de données. Voir [Page d’aide](./help.md).

| Fonctionnalité              | Description                                                                                                                                                                                                                                                                                                                                                                                                    | Fichiers clés                                                                                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Accueil Effect UI (PoC)** | PoC : `/` rend le widget Effect UI en SSR puis l'hydrate (routeur Effect UI, Query pour tags populaires/tous les tags/session/recherches sauvegardées, commandes de sauvegarde/suppression). Recherche déboucée 500 ms (>2 caractères ou vide, remplacement d'historique), Entrée/Search poussent une entrée, combobox de tags, saved searches, DevTools + MCP en dev. Les pages non migrées restent TanStack. | `src/routes/index.tsx`, `src/features/effect-ui/home.ts`, `home-host.tsx`, `home-data.ts`, `home-data-layer.ts`, `home-commands.ts`, `home-messages.ts`, `home-navigation.ts` |
| **Post aléatoire**          | `/random` choisit un post au hasard puis redirige vers son détail ; le lien est disponible dans la navigation desktop et dans le menu mobile                                                                                                                                                                                                                                                                   | `src/routes/random.tsx`, `src/lib/posts/posts.service.ts`                                                                                                                     |
| **Fil de posts**            | Grille virtualisée avec scroll infini bidirectionnel, fil chronologique stable par défaut, vues de découverte opt-in, tri, filtres de date, tags, recherche plein texte et filtres numériques avancés ; `?page=N` charge directement la page N, restaure son premier post et précharge N-1 puis N+1, l'URL étant synchronisée par remplacement pendant le scroll                                               | `src/pages/PostsPage.tsx`, `src/lib/posts/posts-feed.machine.ts`, `src/lib/posts/feed-virtualizer.ts`, `src/app/route-defs.ts`                                                |
| **Recherches sauvegardées** | Les membres connectés peuvent nommer la recherche courante (texte, tags, tri et période), la réappliquer depuis le champ de recherche ou la supprimer                                                                                                                                                                                                                                                          | `src/components/search/SavedSearchDialogs.tsx`, `src/lib/saved-searches/*`, migration `drizzle/20260907194313_curious_wild_pack/migration.sql`                                |
| **Page de tag**             | Posts d'un tag avec les filtres du feed                                                                                                                                                                                                                                                                                                                                                                        | `src/routes/posts/tags/$tag.tsx`                                                                                                                                              |
| **Détail d'un post**        | Lecteur vidéo ou galerie d'images avec vignettes, navigation clavier et lightbox, métadonnées, post lié, tags, votes, commentaires, édition propriétaire (titre, description, source, tags, titre de série, type de source, saison, épisode, volume et chapitre), signalement, navigation épisode/chapitre et panneau « plus de cette série »                                                                  | `src/routes/posts/$postId.tsx`, `src/components/posts/PostImageGallery.tsx`, `src/components/posts/PostDetail/PostDetailDisplay.tsx`, `src/components/posts/SeriesHub.tsx`    |
| **Hubs de séries**          | Archive accessible depuis le titre de série, groupée par saison/épisode ou volume/chapitre, avec films et métadonnées incomplètes ou contradictoires conservés dans une file de revue                                                                                                                                                                                                                          | `src/routes/series.$seriesTitle.tsx`, `src/components/posts/SeriesHub.tsx`, `src/lib/posts/series-hubs.ts`                                                                    |
| **Annuaire utilisateurs**   | Liste server-rendered des utilisateurs publics, triée par nom                                                                                                                                                                                                                                                                                                                                                  | `src/routes/users.index.tsx`, `src/lib/users/users.service.ts`                                                                                                                |
| **Profil utilisateur**      | Profil public du contributeur avec compteurs de contributions, badges de statut, points contextualisés, playlists curatées et posts ; les données de sécurité et l'historique de modération restent privés                                                                                                                                                                                                     | `src/components/users/ContributorProfile.tsx`, `src/routes/users.$id.tsx`, `src/lib/users/users.service.ts`                                                                   |
| **Playlists publiques**     | Liste paginée et détail des playlists publiques                                                                                                                                                                                                                                                                                                                                                                | `src/routes/playlists.index.tsx`, `src/routes/users.$id.playlists.*.tsx`, `src/lib/playlists/playlists.service.ts`                                                            |
| **Playlists du compte**     | Playlists personnelles, playlist privée des posts aimés, ajout/retrait unitaire ou en masse, et réordonnancement                                                                                                                                                                                                                                                                                               | `src/routes/account_.playlists.*.tsx`, `src/lib/playlists/playlists.service.ts`                                                                                               |
| **Notifications**           | Inbox personnelle avec badge non lus, dates relatives, marquage individuel ou global comme lu et retour d'erreur visible                                                                                                                                                                                                                                                                                       | `src/routes/notifications.tsx`, `src/lib/notifications/notifications.hooks.ts`                                                                                                |
| **Raccourcis clavier**      | `?` (aide), `Mod+K` (recherche), séquences `G P` / `G U` / `G S`, navigation vidéo image par image ; le lien « Skip to content » rejoint le `main` de la page courante et lui donne le focus                                                                                                                                                                                                                   | `src/components/GlobalShortcuts.tsx`, `src/components/KeyboardShortcutsDialog.tsx`, `src/components/SkipToContentLink.tsx`, `src/routes/__root.tsx`                           |
| **Thème clair/sombre**      | Sélecteur de mode de couleur                                                                                                                                                                                                                                                                                                                                                                                   | `src/routes/__root.tsx`, `src/components/ui/color-mode.tsx`                                                                                                                   |

### Recherche avancée des posts

La recherche accepte des qualificatifs numériques de style Sakugabooru et l'exclusion de tags dans le champ de recherche. Les opérateurs autorisés sont strictement `>`, `<` et `=` ; `>=` et `<=` ne sont pas supportés.

| Qualificatif                   | Cible                                           | Exemple                   |
| ------------------------------ | ----------------------------------------------- | ------------------------- |
| `width` / `height`             | Dimensions des images attachées, en pixels      | `width:>1000 height:<800` |
| `likes` / `score`              | Nombre de votes positifs (`score` est un alias) | `likes:>10`               |
| `video_width` / `video_height` | Dimensions de la piste vidéo, en pixels         | `video_width:=1920`       |
| `-tag`                         | Exclut les posts portant le tag indiqué         | `-movies`                 |

Les qualificatifs peuvent être combinés avec du texte libre (`action width:>1000`) et entre eux. Un token `-tag` exclut tout post qui possède ce tag (`action -movies`). Ils sont extraits côté serveur puis traduits en prédicats SQL avant le comptage et la pagination. Les tags populaires affichés avec les résultats utilisent exactement le même périmètre (texte, tags inclus et exclus, période, filtres numériques) que les posts, si bien qu'une période comme « cette semaine » s'applique aux deux. Les dimensions d'image sont capturées au moment de l'upload et stockées dans `post_images`; les anciens posts sans dimensions ne correspondent pas aux filtres `width`/`height`.

Fichiers principaux : `src/lib/posts/search-filters.ts`, `src/lib/posts/posts.service.ts`, `src/components/search/SearchBox.tsx`, `src/lib/upload/useUploadForm.ts`, migration `drizzle/20260906190600_brown_caretaker/migration.sql`.

L'URL est la source de vérité des filtres appliqués (`q`, `tags`, tri, période) : les résultats viennent des paramètres de route validés, et le champ de recherche n'est qu'un brouillon jusqu'à la navigation (automatique après 500 ms de pause au-delà de 2 caractères, ou pour effacer la recherche, immédiate via Entrée et le bouton ; une seule navigation est produite). Toute modification externe des filtres — retour/avant du navigateur, édition directe de l'URL, application d'une recherche sauvegardée — réaligne le champ et les tags sur l'URL, si bien que champ, URL et résultats restent cohérents. Depuis une page de détail, de tag ou de profil, ce champ lance une recherche globale vers `/posts`; une recherche contextuelle doit être annoncée par un contrôle dédié. La page distingue le chargement initial, zéro résultat et l'échec réseau ; elle affiche le nombre de résultats et les filtres actifs, avec les actions « Clear filters » et « Retry » selon l'état. — `src/components/search/SearchBox.tsx`, `src/components/search/SearchBox.browser.test.tsx`, `src/components/posts/PostsResultsState.tsx`, `src/components/posts/PostsResultsState.browser.test.tsx`.

### Fil de posts virtualisé

La page `/posts` pagine par offset avec un paramètre `page` zéro-indexé. Le loader charge directement la page demandée (`?page=N`), qui sert d'ancre ; la machine de feed charge ensuite séquentiellement les tampons `N-1` puis `N+1`, précharge les pages précédentes et suivantes aux bords du viewport, et met à jour l'URL avec `replace` sans réinitialiser le scroll. Les pages chargées restent en cache, les erreurs de chargement affichent une alerte avec « Retry », et la virtualisation des lignes est indépendante du framework.

### Vues de découverte opt-in

Le fil chronologique reste le défaut stable. Depuis le panneau « Browse intentionally », l'utilisateur peut choisir `Trending`, `Most liked this week`, `New from followed tags`, `Under-seen gems` ou `Random study queue`. Chaque vue affiche sa fenêtre temporelle et les signaux de classement : les expérimentations utilisent l'activité de votes ou un ordre aléatoire reproductible, jamais les points comme proxy de qualité. Elles ne constituent pas une décision de modération.

Les tags peuvent être suivis depuis leur page. `New from followed tags` montre alors les posts des 14 derniers jours portant au moins un tag suivi. Le choix est authentifié et n'altère pas le fil chronologique.

## Upload & création de contenu

### Upload de post (`/upload`, authentification requise, tout rang y compris novice)

- Deux types de post : **vidéo** (mp4/avi/mov/wmv/flv/mkv, max 200 MiB) ou **image** (jpg/jpeg/png/webp, max 10 MiB par fichier, jusqu'à 10 images par post). Les images forment une galerie réordonnable sur la page de détail, la première image servant de thumbnail.
- Changer le type de post conserve les fichiers déjà sélectionnés pour chaque type. Les aperçus image sont libérés au retrait des fichiers ou à la fermeture de la page.
- Génération locale de vignettes vidéo, sélection de thumbnail et métadonnées via mediainfo.js. Les images enregistrent leurs dimensions et utilisent la première image comme thumbnail.
- Métadonnées : titre, description, URL source, saison/épisode (vidéo) ou volume/chapitre (image), type de source, tags, post lié.
- Les références de post lié doivent désigner un post existant différent du post en cours. Les identifiants de tags sont vérifiés côté serveur contre leur nom avant association.
- Les mutations rejouables conservent une clé d'opération stable par intention utilisateur. Une réponse réseau perdue peut donc être rejouée sans créer de doublon ; une demande différente avec la même clé est rejetée.
- Les écritures et copies de médias gérés suivent leur réservation, préparation et état prêt dans le cycle durable. Les objets issus d'un upload échoué restent récupérables par réconciliation ou sont supprimés avec un tombstone après vérification qu'aucun post ni historique vidéo ne les référence.
- Les mises à jour de posts, suggestions approuvées et remplacements/restaurations vidéo utilisent une version attendue. Une modification concurrente obsolète produit un conflit rechargeable au lieu d'écraser silencieusement le contenu récent.
- Pour un remplacement vidéo, la copie distante précède une transaction qui valide ensemble le nouveau média, l'historique, la version du post et la fin de l'opération.
- Brouillon persistant côté client (`useUploadDraft`).
- Vidéos : URL présignée S3 → PUT direct vers Cloudflare R2 (prod) ou RustFS (local), namespace `videos/_pending/{userId}/`, puis validation et promotion côté serveur.
- Images et thumbnails transitent par le serveur et sont validées par extension, taille et type de contenu.
- Fichiers : `src/features/upload/upload-page.tsx`, `src/routes/upload.lazy.tsx`, `src/lib/upload/*`, `src/lib/storage/*`, `src/lib/posts/posts.schema.ts`, `src/lib/posts/posts.service.ts`.

### Convertisseur vidéo navigateur (`/convert`)

- Conversion vidéo/audio 100 % client avec WebCodecs/Mediabunny.
- Sorties MP4 H.264/AAC, WebM VP9/Opus, et passthrough MP4/WebM/MKV.
- Découpage par plage début/fin avec aperçu local et remise à zéro du découpage.
- Pour les sorties passthrough, copie préférée ou forcée, tolérance de décalage des timestamps et politique de bordure (extension ou réduction de la plage) ; le transcodage reste le repli lorsque nécessaire.
- Qualité CRF, progression et téléchargement.
- Page et machine à états XState : `src/features/convert/convert-page.tsx`, `src/features/convert/convert-machine.ts` et `src/features/convert/convert-machine.test.ts`, `src/routes/convert.tsx` et `src/routes/convert.lazy.tsx`.

## Interaction communautaire

- **Votes** : like/dislike sur les posts, un vote par utilisateur ; playlist « Liked posts » dérivée des likes — `src/lib/votes/*`, `src/routes/account_.playlists.liked.tsx`.
- **Découverte intentionnelle** : vues opt-in `Trending`, `Most liked this week`, `New from followed tags`, `Under-seen gems` et `Random study queue`, avec fenêtre et signaux affichés — `src/lib/posts/discovery.ts`, `src/lib/posts/posts.service.ts`, `src/components/posts/DiscoverySummary.tsx`.
- **Tags suivis** : suivi/désabonnement authentifié depuis une page de tag, utilisé uniquement par la vue « New from followed tags » — `src/lib/tags/tags.service.ts`, `src/components/tags/TagFollowButton.tsx`.
- **Commentaires** : ajout/édition/suppression (propriétaire ou staff), Markdown contrôlé pour le texte et les liens, sanitization serveur et mentions `@pseudo` avec autocomplétion — `src/lib/comments/*`, `src/lib/mentions/*`, `src/lib/sanitize.server.ts`.
- **Playlists** : CRUD, visibilité publique/privée, ajout/retrait unitaire et en masse, réordonnancement souris/clavier — `src/lib/playlists/*`, `src/components/playlists/PlaylistPostsTable.tsx`.
- **Recherches sauvegardées** : snapshots privés des paramètres de recherche pour les utilisateurs connectés ; application et suppression depuis le champ de recherche — `src/lib/saved-searches/*`, `src/components/search/SavedSearchDialogs.tsx`.
- **Signalements** : signaler un post avec un motif — `src/components/reports/ReportDialog.tsx`, `src/lib/reports/*`.
- **Suggestions d'édition « wiki »** : depuis le détail d'un post, les uploaders peuvent proposer une modification avec aperçu diff par champ. Les uploaders éligibles, le propriétaire ou le staff peuvent l'approuver/rejeter selon les règles du workflow ; l'historique affiche les suggestions en attente, appliquées ou rejetées, et le suggester reçoit une notification de décision — `src/components/posts/PostDetail/PostEditSuggestionDialog.tsx`, `src/components/posts/PostDetail/PostEditHistory.tsx`, `src/lib/post-edits/*`. L'historique persiste et affiche la valeur présente lors de la proposition à côté de la valeur suggérée.
- **Remplacement de vidéo** : workflow serveur pour remplacer la vidéo en conservant l'identité du post ; révisions conservées 90 jours et restaurables par le staff. Aucun écran public dédié n'est actuellement exposé — `src/lib/videos/*`.
- **Système de points** : registre append-only `points_ledger` avec caps par action ; utilisé notamment pour la promotion des uploaders. Les gains sont décidés par `CommunityActivityService` (post publié, like reçu, commentaire écrit, suggestion d'édition approuvée) — `src/lib/points/*`, `src/lib/activity/*`, `src/lib/promotions/*`.
- **Notifications in-app** : promotion, décisions de suggestions d'édition (avec lien vers le post), mentions de commentaires et autres événements métier ; chaque notification peut être marquée comme lue sans affecter les autres — `src/lib/notifications/*`, `src/routes/notifications.tsx`.

### Mentions @pseudo

- Chaque compte possède un pseudo unique (`user.username`), généré à l'inscription et modifiable sur `/account`.
- Dans un commentaire, `@` ouvre une autocomplétion clavier accessible. Le contenu est stocké avec des tokens liés à l'identifiant utilisateur, donc un changement de pseudo ne casse pas les anciennes mentions.
- Les mentions sont écrites dans la même transaction que le commentaire, à la création comme à l'édition : si l'écriture des mentions échoue, l'action échoue et le commentaire, son contenu et ses lignes de mention sont tous annulés. Seules les nouvelles mentions notifient, après commit et en best-effort. Les comptes supprimés et l'auto-mention sont exclus.
- Le rendu utilise le pseudo actuel des comptes actifs ; après suppression, il conserve le pseudo capturé dans le commentaire au lieu de révéler un pseudo modifié ensuite.
- Rendu : Markdown via `src/components/mentions/CommentContent.tsx`, pont des mentions via `src/lib/mentions/markdown.ts`, autocomplétion via `src/components/mentions/MentionTextarea.tsx` et canonicalisation via `src/lib/mentions/mentions.ts`.

## Authentification & comptes

Better Auth est monté sur `/api/auth/*` (`src/lib/auth/index.ts`, `src/routes/api/auth/$.ts`) :

- **Email/mot de passe** avec longueur minimale de 12 caractères et contrôle de diversité côté serveur.
- **Inscription protégée** : les nouvelles adresses doivent appartenir à la liste de fournisseurs approuvés (Gmail, Outlook, Yahoo, Apple/Private Relay, Proton, etc.) ; la création d’un compte est suspendue jusqu’à la saisie d’un code envoyé par email.
- **OAuth social** GitHub et Google, activé uniquement quand les credentials sont configurés.
- **Passkeys (WebAuthn)** — `src/components/auth/PasskeySignInButton.tsx`, `src/components/auth/PasskeysSection.tsx`.
- **2FA TOTP** avec codes de secours et option de confiance d'appareil, exigée après toute méthode de connexion — `src/components/auth/TwoFactorSection.tsx`, `src/routes/two-factor.tsx`.
- Après une connexion réussie (mot de passe, passkey ou vérification email), l’application efface le retour 2FA, invalide la session utilisateur en cache, puis navigue vers une destination autorisée. Un défi 2FA conserve cette destination jusqu’à sa vérification. Après une réauthentification demandée par une action admin, le retour conserve le chemin et les paramètres de recherche courants s’ils sont autorisés ; sinon il revient à `/`. Le bouton passkey conditionnel reste indépendant de la mutation du bouton manuel afin que l’autofill en attente ne bloque pas une nouvelle tentative.
- **Captcha Cloudflare Turnstile** en production lorsqu'il est provisionné.
- **Codes email** via Better Auth Email OTP, avec stockage haché, expiration de 10 minutes et cinq tentatives maximum. L’envoi utilise Resend ; `RESEND_API_KEY` et `EMAIL_FROM` doivent être provisionnés avant l’activation sur un déploiement.
- **Rate limiting** en base Better Auth, avec règles renforcées sur les endpoints d'authentification.
- **Compte** (`/account`) : profil, pseudo, changement de mot de passe et suppression avec anonymisation ; le contenu public reste attribué à « Deleted user ». Écran : `src/features/account/account-page.tsx`.
- **Rôles et permissions** : `novice → uploader → moderator → admin`. Le catalogue des permissions se trouve dans `src/lib/auth/capabilities.ts`. `src/lib/auth/policy.ts` définit les permissions par rôle. Les services autorisent les opérations avec `authorize` ou `authorizeOwned`, jamais avec un rang. Chaque appel exécute la politique nommée d'après la permission (`src/lib/auth/access-policy.ts`), tracée dans un span `Policy.<permission>` avec sa décision. Le root loader calcule `UserCapabilities` depuis la même lecture de session et les fournit au client. Les composants consultent `useCapabilities().can(permission)` ou `.canOnOwned(...)`. Chaque server function déclare `access: "public"` ou `"policy"` ; une fonction `"policy"` qui réussit sans avoir évalué de politique nommée échoue (`enforce`). `src/lib/authorization-boundary.test.ts` vérifie que les services et l'interface ne contournent pas ces permissions. Un novice peut publier ses propres posts. Pour proposer une modification sur le post d'un autre, il faut `posts:suggest-edit`. L'attribution manuelle de rôle exige `roles:assign` et une session créée depuis 15 minutes au plus. Le dernier admin actif ne peut être rétrogradé, suspendu, ni supprimer son compte (`src/lib/auth/admin-continuity.ts`). Un rôle inconnu n'accorde aucune permission. Les mutations protégées par `SessionService` refusent cet acteur. Le motif d'une attribution de rôle est facultatif. Les changements de rôle et de suspension sont conservés dans un historique transactionnel, consultable par les administrateurs (`audit:view`) ; une promotion conserve le motif « promotion ».
- **Suspension de compte** : un moderator ou un admin (`users:suspend`) suspend un compte avec un motif obligatoire. Le système stocke le motif dans `user.suspendedAt` et `user.suspendedReason`. Un compte suspendu peut lire et se connecter. Le layout affiche un avis commun avec le motif et masque les actions de mutation. Le serveur refuse aussi les mutations et les changements de profil Better Auth (nom, image, pseudo). Le changement de mot de passe, les passkeys, le 2FA et la gestion des sessions restent disponibles. Le compte ne peut pas être supprimé, car le service exige un acteur actif. Seul un admin (`users:suspend-staff`) peut suspendre ou rétablir un moderator ou un admin. Ces actions exigent une session créée depuis 15 minutes au plus. Personne ne peut suspendre son propre compte. Le rétablissement efface le motif. Voir `src/lib/moderation/moderation.service.ts` et `src/components/admin/AccountSuspensionPanel.tsx`.

## Espace admin / staff

`/admin` exige `moderation:view`. La barre n'affiche que les onglets autorisés. Chaque sous-route vérifie aussi sa permission. Les actions à haut risque vérifient l'ancienneté de la session au moment de l'envoi. Elles ne masquent pas l'onglet. Voir `src/routes/admin.tsx` et `src/components/admin/AdminTabs.tsx`.

| Onglet           | Permission requise  | Rôle                                                                                                                                                                                                        | Fichiers                                                                                                  |
| ---------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Promotions**   | `promotions:review` | File de novices éligibles (au moins 300 points, compte d'au moins 7 jours, non supprimé) ; approuver ou rejeter, avec confirmation du rejet. L'approbation revérifie ces règles                             | `src/routes/admin.promotions.tsx`, `src/components/admin/PromotionQueuePanel.tsx`, `src/lib/promotions/*` |
| **Reports**      | `moderation:view`   | File des signalements récents et suspension de comptes                                                                                                                                                      | `src/routes/admin.reports.tsx`, `src/components/admin/ReportsPanel.tsx`, `src/lib/moderation/*`           |
| **Suggestions**  | `edits:approve`     | Suggestions d'édition en attente, décision staff et confirmation avant rejet                                                                                                                                | `src/routes/admin.suggestions.tsx`, `src/components/admin/SuggestionsPanel.tsx`, `src/lib/post-edits/*`   |
| **Storage (GC)** | `storage:maintain`  | Prévisualisation puis purge confirmée des révisions expirées et objets orphelins, avec comptage explicite ; aperçu admin, exécution avec session récente (15 min)                                           | `src/routes/admin.storage.tsx`, `src/components/admin/StorageGcPanel.tsx`, `src/lib/videos/*`             |
| **Roles**        | `roles:assign`      | Attribution manuelle des rôles avec motif facultatif et historique récent des changements de rôle et de suspension (session récente de 15 min au plus ; le dernier admin actif ne peut pas être rétrogradé) | `src/routes/admin.roles.tsx`, `src/components/admin/RolesPanel.tsx`, `src/lib/moderation/*`               |

## API (server functions)

Les routes HTTP applicatives se limitent à Better Auth (`/api/auth/$`) et à la configuration publique Turnstile (`/api/turnstile`). Les opérations métier passent par des server functions TanStack Start et le bridge Effect `src/lib/server-fn.handler.ts` :

- **Posts** : recherche, détail, hub de série, upload, URL vidéo présignée, mise à jour — `src/lib/posts/posts.service.ts`
- **Recherches sauvegardées** : sauvegarder, lister et supprimer les recherches personnelles — `src/lib/saved-searches/saved-searches.service.ts`
- **Videos** : remplacement, révisions, restauration, aperçu GC, GC — `src/lib/videos/videos.service.ts`
- **Comments** : fetch, ajout, édition, suppression — `src/lib/comments/comments.service.ts`
- **Votes** : fetch, set/remove, posts aimés — `src/lib/votes/votes.service.ts`
- **Playlists** : CRUD, ajout/retrait unitaire et en masse, détail, liste publique, réordonnancement — `src/lib/playlists/playlists.service.ts`
- **Tags / Users** : tags, suivi authentifié des tags, utilisateurs, posts d'un utilisateur, utilisateurs mentionnables — `src/lib/tags/*`, `src/lib/users/*`
- **Reports / Post-edits** : signaler, proposer, approuver, rejeter, lister les suggestions — `src/lib/reports/*`, `src/lib/post-edits/*`
- **Promotions / Modération** : file de promotion, décisions, aperçu modération, attribution de rôle et consultation de l’historique de modération réservé aux admins — `src/lib/promotions/*`, `src/lib/moderation/*`
- **Notifications** : lister et marquer comme lu — `src/lib/notifications/notifications.service.ts`
- **Auth** : session, sécurité du compte, suppression — `src/lib/auth/*`

## Tests

Les commandes, résultats datés et périmètres de couverture sont maintenus dans
[Testing](testing.md), pour éviter de dupliquer des décomptes qui vieillissent.
La suite couvre notamment :

- **Couverture e2e** : authentification, upload vidéo, conversion, commentaires, mentions, playlists (ajout depuis le détail d'un post, ajout/retrait en masse et réordonnancement souris/clavier), votes, suppression de compte credential et passwordless, passkeys, 2FA, hydratation, toasts, raccourcis clavier et régressions d'accessibilité.
- **Couverture unitaire/service** : recherche et filtres numériques, pagination, posts, tags, utilisateurs, commentaires, mentions, playlists, votes, rapports, notifications, modération, suggestions, révisions vidéo/GC, points, rate limiting, stockage, auth et server-function boundary.
- **Manques e2e principaux** : parcours feed/recherche → détail, pages accueil/tag/utilisateur/playlists publiques, inbox notifications, soumission de signalement, panneaux admin et upload d'image.

## Infrastructure & configuration

- **Stockage** : `StorageModule` + `storage.adapter.ts`, S3-compatible : Cloudflare R2 en déploiement, RustFS en local/tests ; vidéos présignées et staging `videos/_pending/` → clé finale.
- **Base de données** : Postgres (Neon en déploiement, Postgres local pour e2e/dev local) ; PGlite pour les tests de services — `src/lib/db/kysely.ts`, `src/lib/db/e2e-db.ts`.
- **Migrations** : Drizzle Kit et chaîne unique dans `drizzle/` à la racine.
- **Environnements** : stages dev/local/prod (`.env`, `.env.test`, `.env.production`) et validation Effect dans `src/lib/env/defs.ts` ; secrets redacted.
- **Observabilité** : OpenTelemetry (`src/lib/effect/tracing.ts`) et observabilité Cloudflare en déploiement.
- **UI** : Ark UI v5, Tailwind CSS v4, TanStack Devtools, `@tanstack/react-hotkeys` et Pacer.

## Schéma de base de données

`src/lib/db/schema/auth.schema.ts` : `user` (rôle, username unique, twoFactorEnabled, deletedAt), `session`, `account`, `verification`, `passkey`, `twoFactor`, `rateLimit`. Les codes email temporaires sont stockés dans `verification` par Better Auth.

`src/lib/db/schema/sakuga.schema.ts` : `tags`, `post_tags`, `tag_follows`, `posts`, `post_images`, `post_votes`, `post_reports`, `playlists`, `playlist_posts`, `saved_searches`, `comments`, `comment_mentions`, `points_ledger`, `promotion_reviews`, `notifications`, `post_edits`, `post_edit_approvals`, `video_revisions`.
