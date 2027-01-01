# MC-VITRES — Audit de prépublication

Audit du 1er janvier 2027, basé sur les consignes générales `AGENTS.md` et les guides de `.agents/codex/`, puis sur les corrections approuvées par Estelle. Base locale examinée : commit `8df0da7` (dépôt propre).

## Constat et modifications préparées

- Site statique volontairement conservé, sans transformation en PHP ni outillage de compilation. Les pages obligatoires et la 404 sont regroupées dans `pages/`, les ressources fixes dans `assets/`. Le dossier de tests et cette documentation ne font pas partie des fichiers publics à transférer.
- La 404 répondait déjà avec le bon statut sur Apache local, mais ses liens relatifs ne fonctionnaient plus sur une URL imbriquée. La page et toutes ses ressources utilisent maintenant des chemins ancrés à la racine du site.
- Les couleurs, transparences et polices du CSS sont centralisées. Les nuances existantes ont été conservées. Les contrastes calculés avant modification variaient de 6,91:1 à 16,56:1 pour les principaux couples texte/fond ; ces mêmes couleurs sont préservées. L'image Open Graph est inchangée et l'icône Apple reprend le favicon existant.
- Le script de navigation utilise les états ARIA, referme le menu mobile avec Échap ou lors d'un changement de largeur et tient compte du bas de page dans le calcul de la section active. Ajout d'un lien d'accès au contenu.
- Les métadonnées SEO de l'accueil, la page légale, les liens de partage et le sitemap utilisent le domaine envisagé. Le sitemap énumère uniquement la page indexable. Les pages légales portent un noindex, et l'en-tête Apache distingue le domaine public HTTPS des hôtes de travail.
- Le footer est repris en HTML dans les quatre pages statiques pour rester lisible sans JavaScript et sans étape de build. L'année automatique est gérée par un script commun ; vérifier les liens lors de toute modification du footer. Les données SEO visibles sont conservées dans le HTML statique (pas de configuration PHP fictive) et leurs références sont vérifiées par les tests.
- La politique de confidentialité est un **projet à valider** tenant compte de l'absence de formulaire et des ressources externes (Google Fonts, jsDelivr, cdnjs). Elle ne constitue pas une attestation de conformité.
- Le README décrit le projet pour un recruteur ; le lien vers l'ancienne démo GitHub Pages et le fichier `.nojekyll` ont été retirés. Les coordonnées IONOS ont été mises à jour à partir de ses mentions légales officielles.

## Vérifications et tests

Aucune dépendance npm n'est imposée. Avec Node.js installé, depuis la racine du projet :

```powershell
node --check assets/js/script.js
node --check assets/js/site.js
node --test tests/*.test.cjs
```

Les 8 tests hors HTTP passent sur la copie de travail (ressources et ancres, structure des quatre pages, cohérence SEO et dimensions de l'icône, logique du menu et des sections actives, à l'aide d'un DOM simulé). Les trois tests HTTP sont ignorés tant que l'URL de test n'est pas renseignée. Les vérifications XML/JSON et la relecture Git ne présentent pas d'erreur.

Sous Laragon, sur le virtual host Apache dédié au site, lancer ensuite :

```powershell
$env:MCVITRES_TEST_URL = 'http://mcvitresv2.test'
node --test tests/*.test.cjs
Remove-Item Env:MCVITRES_TEST_URL
```

Ces tests contrôlent les statuts HTTP (dont les erreurs imbriquées), les liens publics, les en-têtes de sécurité et de cache, la redirection de l'ancienne URL et la protection des fichiers de travail. Ils exigent Apache avec les modules de réécriture et d'en-têtes actifs. **Ils n'ont pas encore été exécutés sur le site corrigé**, l'accès à la machine Windows étant en lecture seule. La copie de préparation ne dispose pas d'Apache ni d'un navigateur Chromium exécutable. Tester également sur un navigateur réel (mobile, bureau, clavier, focus, menu sans JavaScript, console CSP, chargement des CDN).

## À confirmer avant publication

- Domaine exact (actuellement prévu : `https://mc-vitres.fr/`) et version canonique, avec ou sans www. Si le domaine change, adapter les URL dans les trois pages concernées, le sitemap, robots.txt et la condition de non-indexation Apache. Les tests de cohérence des URL devront toujours passer.
- Entité IONOS figurant au contrat d'hébergement. Coordonnées officielles : https://www.ionos.fr/terms-gtc/terms-imprint/
- HTTPS et redirection canonique (à configurer dans IONOS une fois les certificats et le domaine validés). Vérifier que les en-têtes et le statut 404 fonctionnent sur le serveur final et que le site public HTTPS ne renvoie pas de `X-Robots-Tag: noindex`. Ne pas considérer le SEO local comme un contrôle d'indexation public.
- Faire valider les informations d'entreprise (statut, coordonnées, responsable de publication, médiateur de la consommation si applicable), les bases, destinataires et modalités de conservation des données de contact, les journaux d'hébergement, les éventuels transferts et traitements par des tiers, et l'absence de mesure d'audience activée côté hébergement. Adapter la politique à ces informations avant sa mise en ligne. Guide CNIL : https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence
- Confirmer les prestations, la zone d'intervention et les affirmations commerciales déjà présentes ; aucune nouvelle affirmation de ce type n'a été ajoutée.

## Fichiers à publier (première mise en ligne)

Depuis un document root dédié : `.htaccess`, `index.html`, `robots.txt`, `sitemap.xml`, les dossiers `assets/` et `pages/` au complet. Aucun dossier `docs/`, `tests/`, `.git/`, ni README ou LICENSE de dépôt n'a besoin d'être transféré sur l'espace public.

Ancienne arborescence locale : `css/`, `js/`, `img/`, `mentions-legales.html`, `404.html` et `.nojekyll` deviennent inutiles après application. Ne supprimer d'anciens fichiers sur un éventuel serveur qu'après vérification de leur présence et de leurs usages. Les emplacements des ressources et le fichier `.htaccess` doivent être déployés ensemble.
