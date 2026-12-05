# Existing housing_agent schema

**Status: blocked before connection.** The installed MongoDB Node.js driver loaded successfully, but `AUDIT_MONGODB_URI` was absent from the session. No live collection list, count, validator, index or sampled field has been observed. Network access and Atlas authorization remain untested.

The [collector](collect-schema.mjs) targets only `housing_agent`. It reads collection metadata, time-bounded exact counts, a random sample of up to 40 documents per collection, and index metadata. It reports each operation independently so that an unavailable count or denied index list remains distinguishable from an empty result. It emits schema paths and types without document values. It examines up to 24 elements per array and 10 levels of nesting, and flags truncated summaries. BSON numeric types are preserved in sample decoding. Atlas views are inventoried separately and have no independent indexes.

Presence counts are document-level sample observations. “All sampled” is not a storage requirement. Array child counts indicate appearance in a sampled document, not presence in every element. Validators, when returned, contribute evidence of enforced requiredness subject to validation mode and existing legacy records. Query literals in validator and partial-index expressions are redacted, so structural comparisons have limits. Inferred keys, roles and foreign references require review of field types, cardinality, tenant scope and business usage.

## Observed relationships

The diagram has a status marker pending live evidence. No collection or relationship has been inferred from a name.

```mermaid
erDiagram
  ATLAS_INVENTORY_PENDING
```
