## ADDED Requirements

### Requirement: The baarn set writes a launchpad stat alert note in the accent ink
The baarn set MUST draw a launchpad stat tile's note with `noteVariant: 'error'` in the gold ink `--baarn-color-gold-ink`.

#### Scenario: The Start page's dossiq tile
- GIVEN the baarn set and the My work dossiq tile with `note: '3 deadlines this week'` and `noteVariant: 'error'`
- WHEN the tile renders
- THEN the note is written in #7A4F00
- AND an error caption outside a launchpad stat tile keeps the error colour
