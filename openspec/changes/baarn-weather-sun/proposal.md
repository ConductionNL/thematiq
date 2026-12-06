# Baarn: the weather card's sun in the board's amber

## Why
Board LpToday (ds=baarn) draws the weather card's condition icon as an amber sun (#E0A030), as in every set. Launchpad's row layout (weather-row-layout) colours the icon with `--lp-weather-icon-color`, falling back to the set's warning colour; baarn's warning is the deep gold #7A4F00 (text contrast), so the icon drew brown (measured live 5 Dec 2026 on zuiddrecht style=baarn: rgb(122, 79, 0)).

## What changes
baarn.css section 7: `--lp-weather-icon-color: #e0a030` on #launchpad-app. Other sets untouched; baarn's warning colour stays as it is for text and notices.
