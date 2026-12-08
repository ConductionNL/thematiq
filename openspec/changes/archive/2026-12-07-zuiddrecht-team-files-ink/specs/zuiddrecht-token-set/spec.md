## ADDED Requirements

### Requirement: Zuiddrecht draws the compact files list's names in the ink

The zuiddrecht set MUST draw the names of a compact files list on a launchpad page in `--color-main-text`, not in the
link colour, and MUST NOT set `--cn-files-row-padding-block`.

#### Scenario: Team files
- GIVEN the zuiddrecht set and a launchpad page with a compact files list
- THEN each file name is the set's ink, rgb(27, 28, 29)
