# Café Atlantis – ukázková verze webu (HTML)

Statická ukázka pro schválení. Funguje na GitHub Pages bez serveru.

- `index.html` – web: týdenní menu s rezervací, kavárna, catering, odběr menu, kontakt
- `admin.html` – ukázka administrace: rezervace, jídelníček (vč. vložení z Wordu), kontakty, catering
- Data (rezervace, jídelníček, kontakty, poptávky) se ukládají **jen v prohlížeči** (localStorage).
  Každý, kdo ukázku otevře, vidí svoje vlastní data. Nic se neodesílá.

## Nahrání na GitHub Pages
1. Na github.com vytvořte nový repozitář (např. `cafe-atlantis-demo`), veřejný.
2. **Add file → Upload files** → přetáhněte **obsah** této složky (index.html, admin.html, assets…) → Commit.
3. **Settings → Pages** → Source: *Deploy from a branch*, Branch: `main`, složka `/ (root)` → Save.
4. Za 1–2 minuty bude web na `https://VASE-JMENO.github.io/cafe-atlantis-demo/`.

## Po schválení
Ostrá verze běží na PHP + databázi (MySQL/SQLite) na webhostingu – rezervace se ukládají do databáze,
chodí potvrzovací e-maily zákazníkovi i obsluze, administrace je za heslem a jídelníček se rozesílá odběratelům.
