# Upload et affichage des images (photos employés)

Ce document explique **comment fonctionne l'upload des photos employés** dans
l'application Vue, et comment elles s'affichent ensuite dans l'interface Dolibarr.

> **Important** : on ne modifie **jamais** le code de Dolibarr 23
> (`dolibarr-23.0.3/htdocs/...`). On pilote Dolibarr **uniquement via ses API REST**.
> Tout le code concerné est dans `src/services/`.

---

## 1. Vue d'ensemble

Le flux complet d'une image, du ZIP jusqu'à l'affichage :

```
ZIP  →  extraire  →  upload fichier  →  lier en base (champ photo)  →  générer + upload miniature
```

| Étape | Fichier | Rôle |
|-------|---------|------|
| 1. Extraction | `src/services/imagesZip.js` | Lit le ZIP, détecte le vrai type, renvoie `{ ref_employe: File }` |
| 2. Upload fichier | `src/services/document.js` | Envoie l'image à `POST /documents/upload` |
| 3. Lien en base | `src/services/importData.js` | `PUT /users/{id}` avec le champ `photo` |
| 4. Miniature | `src/services/imageUtils.js` | Génère un `_small.png` dans le navigateur et l'upload |

---

## 2. Le point CRITIQUE à comprendre

**Dolibarr affiche la photo d'un utilisateur d'après la colonne `photo` de la table
`llx_user`, PAS d'après les fichiers présents sur le disque.**

Conséquence : uploader le fichier ne suffit pas. Tant que la colonne `photo` est
vide, Dolibarr affiche l'avatar par défaut — même si le fichier existe bien sur
le disque et est accessible via son URL.

C'est pour ça qu'après l'upload, on appelle **obligatoirement** :

```js
await employe.update(id, { photo: image.name })   // PUT /users/{id}
```

---

## 3. Détail des étapes

### Étape 1 — Extraction du ZIP (`imagesZip.js`)

- Ouvre l'archive ZIP avec JSZip.
- Pour chaque image, lit les premiers octets (*magic bytes*) pour détecter le **vrai**
  type (PNG, JPG, GIF, WEBP) — et corrige l'extension si elle ne correspond pas.
- Renvoie un objet indexé par `ref_employe` :

```js
{ "1": File("1.png"), "2": File("2.png"), "3": File("3.png") }
```

### Étape 2 — Upload du fichier (`document.js`)

```js
export async function upload(modulepart, id, file, subdirOverride = null) {
    const base64 = await toBase64(file)
    return api.post(`/documents/upload`, {
        filename: file.name,
        modulepart,                          // 'userphoto'
        subdir: subdirOverride ?? `${id}/photos`,
        filecontent: base64,
        fileencoding: 'base64',
        overwriteifexists: 1,
        createdirifnotexists: 1              // crée les sous-dossiers manquants (ex: thumbs/)
    })
}
```

- Convertit l'image en **base64**.
- Appelle `POST /documents/upload` avec `modulepart=userphoto`.
- **C'est Dolibarr** qui décide où écrire le fichier :
  `documents/users/{id}/photos/{nom}`.
- `createdirifnotexists: 1` permet de créer automatiquement le sous-dossier
  `thumbs/` lors de l'upload de la miniature.

### Étape 3 — Lier l'image à l'utilisateur (`importData.js`)

```js
await document.upload('userphoto', id, image)
// Indispensable : Dolibarr affiche la photo d'après le champ `photo`
// de l'utilisateur, pas d'après les fichiers présents sur le disque.
await employe.update(id, { photo: image.name })
```

`employe.update(id, { photo })` fait un `PUT /users/{id}` qui écrit le nom du fichier
(`3.png`) dans la colonne `photo` de `llx_user`. **C'est cette ligne qui rend la photo
visible dans l'interface.**

### Étape 4 — Miniature (`imageUtils.js`)

```js
const thumb = await genererThumb(image)                       // 80px max, dans le <canvas>
await document.upload('userphoto', id, thumb, `${id}/photos/thumbs`)
```

- `genererThumb()` crée une version réduite (max 80px) **côté navigateur** avec un
  `<canvas>`, nommée `{nom}_small.png`.
- Elle est uploadée dans `{id}/photos/thumbs/`.
- Dolibarr l'utilise dans les **listes** ; s'il ne la trouve pas, il retombe
  automatiquement sur l'image complète.

---

## 4. Correspondance concrète

Exemple : employé **id 49**, image **3.png**.

| Élément | Valeur |
|---|---|
| Fichier sur disque | `documents/users/49/photos/3.png` |
| Colonne base | `llx_user.photo = '3.png'` ← écrit par `employe.update` |
| URL d'affichage | `viewimage.php?modulepart=userphoto&entity=1&file=49/photos/3.png` |
| Miniature (disque) | `documents/users/49/photos/thumbs/3_small.png` |
| URL miniature | `viewimage.php?modulepart=userphoto&entity=1&file=49/photos/thumbs/3_small.png` |

---

## 5. Ordre des appels (résumé)

Pour **un** employé qui a une image, dans `importerEmploye()` :

1. `employe.create(...)` → crée l'utilisateur, récupère son `id`.
2. `document.upload('userphoto', id, image)` → écrit le fichier sur le disque.
3. `employe.update(id, { photo: image.name })` → **renseigne la colonne `photo`** (affichage).
4. `genererThumb(image)` + `document.upload(..., '{id}/photos/thumbs')` → miniature.

L'ordre compte : la photo est liée (étape 3) **avant** la miniature (étape 4), donc
même si la génération de la miniature échoue, l'image reste affichée (Dolibarr
retombe sur l'image complète).

---

## 6. Ce qui a été modifié (et ce qui ne l'a pas été)

**Modifié — uniquement le code Vue :**

- `src/services/document.js` : ajout de `createdirifnotexists: 1` dans le corps de l'upload.
- `src/services/importData.js` : ajout de `await employe.update(id, { photo: image.name })`
  après l'upload du fichier principal.

**NON modifié :**

- Le code de Dolibarr 23 (`dolibarr-23.0.3/htdocs/...`). Le code source de Dolibarr
  a seulement été **lu** (sur GitHub) pour comprendre son comportement — jamais édité.

Dolibarr reste une **boîte noire** pilotée par API :
- il gère le **stockage** des fichiers (selon `modulepart=userphoto`) ;
- il gère l'**affichage** (d'après la colonne `photo`).

Le code Vue ne fait que **3 appels API** dans le bon ordre :
**uploader le fichier → renseigner la colonne `photo` → uploader la miniature.**
