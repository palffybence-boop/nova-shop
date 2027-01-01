# Független Nike-termékes webshop demo

Ez egy mintaáruház, nem a Nike hivatalos weboldala. A katalógus, árak, képek és készletadatok demonstrációs célt szolgálnak; valódi rendelések felvételére vagy Nike-termékek tényleges értékesítésére nincs konfigurálva.

## Helyi előnézet

Node.js 20 vagy újabb verzióval:

```sh
npm run dev
```

A helyi fejlesztői szerver a `http://localhost:3000` címen szolgálja ki a statikus oldalt és az `/api` függvényeket. A `package.json` nem igényel külső csomagot; a Stripe REST API-t a Node beépített `fetch` API-jával hívja.

## Stripe tesztmód

1. Másold az `.env.example` fájlt `.env.local` néven. A helyi Node szerver nem tölti be automatikusan a `.env.local`-t; a változókat a terminálból exportáld, vagy futtasd a fejlesztői szervert az IDE/terminál környezeti változóival. Csak `sk_test_...` és teszt webhook `whsec_...` kulcsot használj. A kulcsot soha ne másold a frontend kódjába vagy chatbe.
2. Helyi teszthez a `SITE_URL` értéke `http://localhost:3000`.
3. Futtasd a helyi Stripe CLI listen-forwardingot az `/api/stripe-webhook` végpontra, majd a kiírt teszt webhook kulccsal állítsd be a `STRIPE_WEBHOOK_SECRET` változót.
4. Csak Stripe tesztkártyát használj. A sikeroldal a Stripe API-ból olvassa vissza a session állapotát; a webhook aláírását ellenőrzi.

A checkout szerveroldalon ellenőrzi a termékazonosítót, méretet és mennyiséget, és a szerveroldali mintakatalógus áraiból hozza létre a Stripe Checkout Sessiont. Kliensoldali árat nem fogad el. `sk_live_...` kulccsal a checkout szándékosan le van tiltva.

## Vercel

Importáld a repositoryt Vercelbe, állítsd be a Production/Preview environment változókat az `.env.example` alapján, és a `SITE_URL` értékét az adott Vercel domainre. A Stripe teszt Dashboardban add hozzá az `https://SAJAT-VERCEL-DOMAIN/api/stripe-webhook` endpointot legalább a `checkout.session.completed` eseményre, és másold a Stripe által megadott webhook signing secretet a Vercel környezetébe. Minden környezeti változó módosítása után új deploy szükséges.

Ha Stripe-kulcs nincs beállítva, a frontend kosara és katalógusa működik, a checkout pedig érthető 503-as üzenetet ad; nem szimulál sikeres fizetést.

## Éles kereskedelem előtt

Ne engedélyezd az éles kártyaterhelést a bemutatóadatokkal. Éles használat előtt szükséges a valódi termékkatalógus és ellenőrzött ár/készlet, jogszerűen használható márka- és termékképek, szállítási és visszaküldési szabályzat, adózási és fogyasztóvédelmi tájékoztatás, valamint a rendelések tartós nyilvántartása és feldolgozása. A jelenlegi webhook csak az ellenőrzött demo eseményt naplózza; nem kezel készletet és nem indít kiszállítást.

## Fájlok

- `index.html`, `styles.css`, `script.js`, `catalog.js`: reszponzív webáruház-felület, közös minta-katalógus és kliensoldali demo kosár.
- `api/create-checkout-session.js`: szerveroldali, Stripe tesztmódú Checkout Session létrehozása.
- `api/checkout-status.js`: sikeres visszatéréskor a fizetési státusz lekérdezése.
- `api/stripe-webhook.js`: Stripe webhook aláírásellenőrzése.
- `assets/*.svg`: saját készítésű, márkajelzés nélküli fallback illusztrációk; elsődlegesen Unsplash mintafotók jelennek meg.
- `shop-standalone.html`: a teljes bemutatóáruház egyetlen HTML-fájlba csomagolva, beágyazott CSS-sel, JavaScripttel és SVG fallback képekkel. A termékfotókhoz internetkapcsolat szükséges.

## Tesztek

```sh
npm test
```
