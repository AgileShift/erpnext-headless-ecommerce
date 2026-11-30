# Store architecture

## Current local behavior

| Browser dependency                                                                                                                       | Observed source                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host-based Clothing Center and ForTech configuration, with Clothing Center fallback                                                      | [config.ts](../../src/config.ts)                                                                                                                           |
| Product listing and detail, Frappe response envelope, client grouping/merging by color, relative ERP images and fixed display conversion | [productStore.ts](../../src/features/catalog/stores/productStore.ts)                                                                                       |
| Categories and attribute values via separate guest methods                                                                               | [categoryStore.ts](../../src/features/catalog/stores/categoryStore.ts), [itemAttributeStore.ts](../../src/features/catalog/stores/itemAttributeStore.ts)   |
| Local selection and WhatsApp handoff                                                                                                     | [selectionStore.ts](../../src/features/cart/stores/selectionStore.ts), [SelectionView.vue](../../src/features/cart/pages/CartView.vue)                     |
| Legal content fetched directly from Frappe Wiki at a separate ERP origin                                                                 | [LegalDocumentView.vue](../../src/features/content/pages/LegalDocumentView.vue), [config.ts](../../src/config.ts)                                          |
| Azure Static Web Apps workflow has empty API location. Vite has no proxy. The checked-in CSP permits direct ERP connections              | [workflow](../../.github/workflows/azure-static-web-apps-purple-desert-006cfe10f.yml), [Vite](../../vite.config.ts), [CSP](../../staticwebapp.config.json) |

Local routes and dependencies show a catalog application. The Playwright test still targets the Vue starter greeting.
The workflow establishes repository configuration only. The currently deployed topology remains open.

## Shared Item Group tree

The storefront keeps the tree returned by `get_item_groups()` in the category store for the current app session.
The navbar and product listing can request the initial load. The store skips concurrent calls and reuses a successful
response during navigation. Product detail supplies its Item Group from the product payload. Contextual routes use
the category from the URL, and breadcrumbs and menu highlights resolve its ancestors from the same tree.

```mermaid
flowchart TD
    API["Frappe v2 · get_item_groups()"] --> Store["Pinia · categoryStore"]
    Store --> Menu["Navbar · menu tree"]
    Store --> Filters["Catalog · category filters"]
    Store --> Path["categoryPath · parent to child"]
    Route["Category URL or product Item Group"] --> Path
    Path --> Breadcrumb["Category and product breadcrumbs"]
    Path --> Active["Navbar · highlight child and ancestors"]
```

## Shared catalog for products and bundles

Clothing Center and ForTech currently disable bundles through their site configurations. When enabled, the bundle
and product routes share one catalog layout. The route selects the listing source, available filters and card.

```mermaid
flowchart TD
    Visitor["Shopper opens a catalog URL"] --> Route{"Catalog route"}
    Route -->|"/, /category/…, /sale"| Products["Product listing"]
    Route -->|"/combos · Clothing Center"| Bundles["Product Bundle listing"]
    Products --> ItemsAPI["Frappe v2 · get_items()"]
    Bundles --> BundlesAPI["Frappe v2 · get_product_bundles()"]
    ItemsAPI --> ProductUI["Product card · category, size and color filters"]
    BundlesAPI --> BundleUI["Bundle card · filter by included categories"]
    ProductUI --> Layout["Shared Vue catalog · grid, filter panel and drawer, sort and feedback"]
    BundleUI --> Layout
```

- Vue selects the branch from the route and reuses the layout and controls. Bundle cards show the parent Item
  photo, price and included pieces.
- Python projects regular Items and their variants through `get_items()`. The bundle endpoint uses the active Product Bundle relation
  and derives availability from its components in the catalog warehouse.
- The **Incluye** filter uses the Item Group that the bundle API returns for each component. Selecting multiple
  groups requires the bundle to include a component from each selected group.
- Cart and WhatsApp show the bundle as one line using the parent SKU and price, with component quantities below it.

### ERPNext stock and publication sources

```mermaid
flowchart TD
    Bin1["Bin · SKU with available stock"] --> Item["Item · regular or variant SKU"]
    Item --> ItemGate{"SKU and any template enabled?"}
    ItemGate -->|Yes| Regular["Regular catalog and detail"]
    ItemGate -->|No| Hidden["Omit SKU"]
    Bundle["Active Product Bundle"] --> Parent["Virtual SKU · price and images"]
    Bundle --> Lines["Product Bundle Item · SKUs and quantities"]
    Parent --> BundleGate{"Bundle SKU, template, and all required pieces enabled?"}
    Lines --> Pieces["Component Items and their templates"]
    Pieces --> BundleGate
    BundleGate -->|No| HiddenBundle["Omit entire bundle"]
    BundleGate -->|Yes| Stock["Component Bins · calculate complete bundles"]
    Stock -->|At least one| BundleList["Bundle catalog and detail"]
    Pieces --> Includes["Includes filter · component Item Groups"]
```

Both projections use the company's default warehouse. The regular catalog reads the SKU's own Bin and omits disabled
Items. A disabled template hides all of its variants. Category filters use the Item's group and its descendants.
A virtual bundle parent without its own positive Bin stays out of the regular listing. Previously cached regular
listings can still include a recently disabled SKU until the cache refreshes.

The bundle query identifies bundles by their active Product Bundle relationship across all Item Groups. It omits a
disabled parent Item and hides all of its bundle variants if the parent Item template is disabled. A disabled piece
or piece template hides every bundle that requires it. The quantity available is limited by the stocked component
with the fewest complete bundles. The per-site navigation label and feature flag control how the section is presented.

### Filter decisions

```mermaid
flowchart LR
    Selection["Shopper changes a filter"] --> Branch{"Active catalog branch"}
    Branch -->|Products| ProductFilters["Vue sends item_group and attributes"]
    ProductFilters --> ProductQuery["Python filters variants before pagination"]
    ProductQuery --> Grid["Shared results grid"]
    Branch -->|Bundles| BundleFilters["Vue reads each component's item_group"]
    BundleFilters --> Includes["Keep bundles containing every selected group"]
    Includes --> Grid
```

The bundle branch loads its list and warehouse availability through `get_product_bundles()`. Filter changes reuse that
response in Vue. For example, selecting **Vestidos** and **Zapatos** keeps bundles with at least one component in
each group. The parent Item Group does not supply values for this filter.

## Repository ownership

| Checkout         | Project responsibility                                                                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend         | Catalog, authentication UI, cart and checkout, buyer history/documents and project documentation. Hosting the TypeScript backend here remains an option. |
| Grupo Real Tools | Native administration, store configuration, minimal ERPNext extensions, buyer mapping and commercial operations.                                         |
| Legacy gr_tools  | Source to inspect for catalog, categories, attributes, variants, prices and availability. Limit migration to approved ecommerce behavior.                |

## Proposed boundary

```mermaid
flowchart LR
    Browser[Vue storefront] --> Auth[Managed Supabase Auth]
    Browser --> Store[Public TypeScript store backend]
    Provider[Approved payment provider] --> Store
    Store --> ERP[ERPNext and Grupo Real Tools over private authenticated route]
    Staff[Authorized staff] --> ERP
```

The SDK requests and verifies email codes and manages sessions. Verify the bearer token on the server using supported
Supabase verification or a suitable JWT library for the configured signing mode. Pin the expected issuer, audience
and signing algorithm, enforce expiry, and require a verified non-anonymous user. Use trusted provider evidence for
email confirmation when verified claims alone are insufficient. The stable identity is the trusted issuer and subject.
Apply an explicit session revocation policy and test it with the provider. Keep ERP credentials in the server's
secret store and use a least-privilege technical identity. Bind each ERP call to an explicit operation and pass the
verified buyer context over the trusted channel. ERP still enforces buyer ownership and commercial validation.
Evaluate `frappe-js-sdk` as an optional server-side ERP client if it simplifies explicit calls. Supabase handles
buyer login.

Use store-controlled media IDs with approved source mappings, size/type limits and bounded caching. Validate external
image hosts and redirects at each hop if any are used. Serve legal content by allowlisted slug and sanitize its body and
URLs. Serve buyer PDFs after checking the order and document relationship and use private response caching. Prevent ERP
URLs from escaping via JSON, error bodies, redirects, images, rendered HTML/PDFs or transactional email.

Confirm production hosting, same-origin routing or a narrowly configured cross-origin route, network controls,
timeouts and secret handling. The staff path must continue to work. Include a brand-scoped build/configuration and
test ForTech separately. A public cache can serve published catalog data within its approved freshness window during
ERP maintenance. Checkout reads and writes through the authoritative ERP path.
