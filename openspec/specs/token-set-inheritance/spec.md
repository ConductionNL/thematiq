# token-set-inheritance Specification

## Purpose
A token set can build on another one through `extends` in token-sets.json, so a set that differs from a base by a few tokens carries only that difference.

## Requirements

### Requirement: A token set can extend another (REQ-TSINH-001)
A token set that declares `extends` in token-sets.json MUST be emitted after its parent chain: token files, then override files, then generated dark files, each root first. The chain MUST be cycle-safe and MUST hold at most 4 ancestors. A parent that names no known set MUST be ignored.

#### Scenario: Three levels
@e2e exclude covered by tests/Unit/Service/TokenSetChainTest.php::testLayersAreEmittedParentFirst (phpunit)
- GIVEN set c extends b and b extends a
- WHEN the layers of c are built
- THEN the token files MUST come in the order a, b, c

#### Scenario: A cycle
@e2e exclude covered by tests/Unit/Service/TokenSetChainTest.php::testCycleIsCutOff (phpunit)
- GIVEN set a extends b and b extends a
- WHEN the layers of b are built
- THEN the chain MUST be a, b and building MUST end

### Requirement: Logo and shell come from the nearest set that has one (REQ-TSINH-002)
The logo layer, the dark logo layer and the shell value MUST come from the nearest set in the chain that ships or declares one. The design system stylesheets MUST be the ones of the set itself.

#### Scenario: Logo of the parent
@e2e exclude covered by tests/Unit/Service/TokenSetChainTest.php::testLogoComesFromNearestSetThatShipsOne (phpunit)
- GIVEN set c extends a, a ships a logo and c and b do not
- WHEN the layers of c are built
- THEN the logo layer MUST be the one of a

### Requirement: The admin panel names the parent (REQ-TSINH-003)
The set panel MUST show the parent set id as "Builds on" when the set declares `extends`.

#### Scenario: Frankendesk
@e2e exclude covered by tests/vitest/admin-token-set-panel.spec.js::says which set a set builds on, and nothing for a set without a parent (vitest)
- GIVEN frankendesk extends lasuite
- WHEN its panel is opened
- THEN it MUST show "Builds on: lasuite"
