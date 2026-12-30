# Security and data retention

## Local Python service

Use a trusted local machine and trusted datasets. Bind the web app and API to loopback. Anyone who can reach the API can read and delete all projects unless FORGE_KEY is set. The key grants full workspace access. The browser keeps it in session storage. Restrict FORGE_ORIGINS to exact origins and use a fresh random secret through the process environment. A shared key does not isolate tenants.

Keep the SQLite file, PostgreSQL credentials, Redis and artifact directory private. The service accepts no model uploads. It checks a stored SHA-256 digest before opening local models. A writer with access to both metadata and files can still replace a model. Only open exports from trusted installations. Never automatically approve unknown serialized types.

Uploaded tables become Parquet files. Image ZIPs are decoded in memory into grayscale pixels. Requests record latency, status, version and row count. Predictions and raw inference payloads are omitted from these records. Errors and dataset previews may include sensitive values. Avoid confidential data in names or logs. Deleting a project removes linked data, artifacts and workspace records. Interrupted writes can leave orphaned files. No scheduled purge, encrypted storage, backup deletion or secure erasure is provided.

The app limits file size and monitors training subprocess memory and elapsed time. These checks are best effort. Multipart parsing precedes size checks, image decompression and profiling run in the API, and the queue has no per-user quota. Keep it off the public internet. A public service requires an authenticated gateway, tenant authorization throughout storage and workers, isolated compute, ingress limits, TLS and additional review.

Report vulnerabilities privately to the repository owner with synthetic reproduction data.


## Hosted workspaces

The Vercel service has a separate authentication system. Protect the production owner key and each issued member key like a password. The hosted API scopes models to each key, while the private storage operator retains administrative access. The owner can revoke individual member keys. Review [membership, retention and sharing](docs/api.md#membership-and-result-pages) before issuing credentials. Use non-sensitive data. The browser CSV assistant processes files locally, while **Train and save** uploads CSV data to the hosted service.
