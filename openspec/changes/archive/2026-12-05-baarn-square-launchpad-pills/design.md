# Design
Set-scoped rules under `:root #launchpad-app` so they outrank the library's scoped styles and reach only launchpad
dashboards; Dossiq's and Pipelinq's own badges keep their look. The purple tone is redefined through the library's
own `--cn-status-purple-bg` / `--cn-status-purple-text` on `.cn-status-list`, as frankendesk does. #156299 on #E8F2F9
is 5.71:1.
