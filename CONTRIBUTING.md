# Contributing

Use Python 3.12, uv, Node 24 and npm. Start with `make setup`. Keep data and model files in the ignored storage directory. Update the implementation status when a workflow changes.

Run `make test` and `make build`. To exercise the UI, install Chromium from frontend with `npx playwright install chromium`. Start the app in a disposable workspace with `FORGE_HOME=$(mktemp -d) make dev` and run `make browser` in another terminal. The test creates projects and trains a model. Run `make deep` before testing optional neural modules.

Add a deterministic regression test for each bug fix. For new estimators, test data splits, unseen values, save/load equivalence and prediction compatibility. Keep experimental results separate from examples and exclude secrets or private files from commits.

Open a pull request explaining the user-visible change, commands run, limitations and any data migration. Use the MIT license for original contributions. See [security guidance](SECURITY.md) for private reports.
