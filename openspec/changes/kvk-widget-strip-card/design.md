# Design: kvk-widget-strip-card

Same pattern as `--cn-widget-header-gap`, `--cn-widget-accent-width` and `--cn-widget-title-size`: a custom property
read with the current literal as fallback, so an unset placement renders exactly as before. KvK configures it in
launchpad's kvk seed on the team strip: `--cn-widget-header-pad-top: 17px`, `--cn-widget-body-rule-width: 0`.
