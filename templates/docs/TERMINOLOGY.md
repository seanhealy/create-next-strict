# Terminology

One concept, one name. This is the name code and docs use for each concept, so a
reader never has to wonder whether two words mean the same thing. When a name
here and a name in the code disagree, fix the code.

Add a row when a concept gets a name, and when a word turns out to mean
different things to different people.

| Term             | Meaning                                                                                     | Not                                                            |
| ---------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Shared component | A component in `src/components/<Name>/`, used by more than one page or component            | "global component", "common component"                         |
| Scoped component | A component in a `_components/<Name>/` folder beside the one page or component that uses it | "local component", "private component", "single-use component" |
| Scoped hook      | A hook in a `_hooks/<useName>/` folder beside the one page or component that uses it        | "local hook", "private hook"                                   |
| Shared hook      | A hook in `src/hooks/<useName>/`, used by more than one page or component                   | "global hook", "common hook"                                   |
