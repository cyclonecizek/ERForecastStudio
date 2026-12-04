# ER Forecast Studio

Eastern Range weather planning and verification for KSC, Cape Canaveral SFS, and Patrick SFB.

[Open Forecast Studio](https://cyclonecizek.github.io/ERForecastStudio/) · [Product guide](PRODUCT_GUIDE.md)

The hosted site and single-file edition include planning, TAF, mission, marine, burn, exposure, launch forecasts and verification. The guide covers the source suite, including features available only in other editions. Studio runs in personal edition. Issuances and workspace handoffs stay local. Browser drafts are scoped to this project. Use a workspace file from the original suite to transfer drafts.

## Local development

With Python 3.12 and Node 24, run the commands below from the repository root.

```sh
node scripts/build-wind.mjs
python pipeline/stamp_versions.py
python pipeline/build_standalone.py
python -m unittest discover -s tests
node tests/forecast.mjs
python -m http.server --directory docs
```

Append `?demo=1` to a tool URL to exercise synthetic guidance. The Pages workflow builds the downloadable HTML and tests all eight pages before deployment. Scheduled workflows update the mirrors and verification archive. The verification archive retains legacy counts. New scoring records each available field independently and revisits delayed inputs for 72 hours. Previously finalized legacy leads remain closed to avoid duplicate counts.

Forecast Studio began at cyclonecizek/ERPlanningForecast revision `01774a4`. Customer exports remain compatible with the baseline suite. Run identifiers are stored where the provider supplies them.
