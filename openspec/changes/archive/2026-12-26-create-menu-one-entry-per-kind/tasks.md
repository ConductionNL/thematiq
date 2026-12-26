# Tasks

- [x] 1.1 One entry per kind in the shared create list, eurooffice preferred
- [x] 1.2 Kind icons for every entry; never the "..." icon
- [x] 1.3 Labels newDiagram, newTextFile, newEvent in the apps menu labels and l10n (nl translated)
- [x] 1.4 Entries ordered and tagged by group (files, schedule, other)
- [x] 1.5 Vitest: the cloud.conduction.nl menu becomes seven entries plus the rest
- [x] 2.1 Quick add draws a divider between groups (js/header-create.js)
  > `divideGroups` adds a `role="separator"` `thematiq-quick-add__divider` where neighbouring
  > entries in one list differ in group (none at the top of a list or of More, none for an
  > entry without a group); line styled by the script (the layout sheets sit at their byte budget). REQ-TQQA-023,
  > tests/vitest/headerCreateGroups.spec.js (mutation-checked).
- [ ] 2.2 Check on cloud.conduction.nl (coordinator, laptop)
