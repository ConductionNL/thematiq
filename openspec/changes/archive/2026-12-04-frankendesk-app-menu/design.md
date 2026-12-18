# Design
The section lists the Nextcloud apps La Frankendesk installs, in the board's order, with the board's names where they differ from the app's own (Vandaag, Bestanden, Agenda, Meet, Contacten) and the board's purposes, in Dutch and English.

The external systems (Keycloak, Personeelsportaal, Urenregistratie, Statuspagina) are not part of a token set: they are the administrator's external apps (`menu.externalApps`), seeded by the frankendesk demo. The set only names their section and keeps it open.

## Decisions to confirm
- Docs, Element, OpenProject and XWiki sit in the board's first section, but they are web apps next to Nextcloud, not Nextcloud apps: a section lists Nextcloud app ids only. Until a section can hold link tiles they are not in the menu (the board's 12 apps read 8 live).
- Board "Meet, videogesprekken" is Nextcloud Talk (`spreed`) under the name Meet; Element keeps the chat across organisations.
