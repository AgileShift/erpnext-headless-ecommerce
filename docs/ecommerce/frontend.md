# Frontend structure and page coverage

The frontend is organized by feature, using Vue single-file components, Pinia stores and Vue Router.
This is a project convention, not a framework-mandated directory standard.

```text
src/
  features/
    catalog/       pages, components, stores, types and catalog-only utilities
    cart/          cart page and existing persisted selection store
    account/       email access, profile, address and account navigation
    checkout/      delivery, review and simulated result
    orders/        history, detail and explicitly named example data
    content/       contact and legal document pages
  shared/
    components/    navigation, footer, consent, help and preview notice
    pages/         not found
    utils/         metadata, contact links and consent
  router/          public routes, legal routes and development preview routes
  assets/          shared styles
  sites/           site profiles, hostname resolver and themes
  config.ts        active site configuration
  App.vue          shared storefront shell
  main.ts          bootstrap
```

Keep feature-specific components and types in their feature. Move code to shared only when it serves
multiple features. Use absolute `@/` imports across features; relative imports within a feature are fine.
Preserve cart storage keys and existing public URLs when reorganizing code. Preview data must never be
used as a production fallback. Do not add backend dependencies to render a preview.

`App.vue` renders the navigation and footer around the route. Its `<main>` landmark contains the routed page.

Catalog components are grouped by responsibility:

```text
features/catalog/components/
  cards/       listing cards and quick add
  detail/      detail layout, gallery, breadcrumbs, and back navigation
  filters/     filter controls and section summaries
  skeletons/   catalog and detail loading placeholders
```

Components reused across these groups stay at the root of the feature's components directory.

## Site identity and themes

Site profiles live under `src/sites/clothing-center` and `src/sites/fortech`. Each has a typed
`config.ts` for identity, contacts, catalog connections and capabilities, plus a `theme.css` for
visual tokens. Catalog routes are defined in the catalog stores and shared by both sites. `src/config.ts` matches the hostname against the public website URL in each profile. Unrecognized hosts and localhost
continue to use Clothing Center. Both sites use the same cart flow.

The app sets `data-site` on the document before mounting Vue. The shared theme maps each brand accent to
Tailwind and Storefront UI colors. Brand themes also define semantic surface, ink, border and strong-accent tokens so
the header and supporting UI do not overuse the primary color. Keep page structure in `App.vue` and
site-specific visual values in the brand theme.

## Pages

Each site's `catalog.attributeDisplay` chooses `value` or `abbr` by exact ERPNext attribute name. Catalog filters
and variant selection use the original values. Labels use the API's abbreviation when configured, falling back
to the original value for payloads and saved cart entries created before abbreviations were available.

Catalog cards adapt the Storefront UI ProductCard vertical block and show available attributes as text. When a card
has exactly one color, it displays the original color name alongside the other attributes. Recognized size names use
their short labels without changing their underlying values. “Agregar al carrito” loads product detail and
opens a selector for the required variant options; a unique variant without attributes is added directly. The separate
WhatsApp action opens a product inquiry; the cart can also be sent as an inquiry. Neither action confirms an order or
reserves stock. Product detail displays the main image and ordered public image attachments as thumbnails, with
vertical thumbnails on desktop and a pointer-operated magnified view on large screens. Touch and keyboard users can
open the zoom modal, which supports thumbnails, arrow keys, zoom controls, mouse-wheel zoom toward the pointer, and dragging or scrolling
the enlarged image. Touch devices retain native scrolling. Zoom resets
when changing images or reopening the modal. Magnification depends on the source image
resolution. Before a single variant is identified, attachments belong to
the requested Item; once identified, its own attachments are shown. Missing lists fall back to the main image.
The quick-add preview uses Storefront UI chips and color thumbnails while preserving real variant availability. It
shows the card image initially, a matching image when unambiguous, and the selected variant's price and discount when
available. Otherwise it shows the product price summary. Size labels are abbreviated without changing their values;
the details link carries the selected color to the product page.
The cart groups variants by product and color in a horizontal card and displays saved discount information when
available. Cart prices and stock remain display data until confirmed by the backend.
The quantity limit is the availability saved when the variant was last added, not a live stock check; older cart
items without a saved limit do not show a count and cannot increase until refreshed by adding the variant again.
The shared `SaleBadge` marks discounted catalog cards and product details. A cart image shows the badge only when
every grouped variant has a saved discount; each variant retains its own discount information.

`catalog.bundlesEnabled` controls the bundle routes and navbar links. Clothing Center enables `/combos` next to SALE
in development and production, and ForTech disables it. The page calls the Product Bundle listing through
Frappe API v2 and uses the same catalog grid, sort, filter panel and mobile drawer as the product listing. Bundle
cards show the parent Item photo and price, plus included components. The **Incluye** filter requires
each selected component Item Group and runs in Vue on the loaded listing. Cards link to `/combos/:itemCode`, where
the bundle detail uses the product gallery and its zoom controls for the parent photo and distinct component photos.
Returning through browser history restores
the listing filters, sort and scroll. Bundles with a catalog price can be added from either view. The cart saves
one line per parent SKU with a snapshot of its components. The cart and WhatsApp inquiry show component quantities
multiplied by the number of bundles. The bundle price determines the line subtotal.
Bundle cards also offer a direct WhatsApp inquiry with the component list. Cards and detail show the original price
and discount percentage when ERPNext provides them.
Product and bundle details share the breadcrumb, gallery, title, price, availability, and WhatsApp action in
`CatalogDetail.vue`. Slots position selectors, bundle components, cart actions, and applicable policy messages.
The detail header shares the direct product or bundle URL through the native share menu or copies it to the clipboard.
The catalog grid and both detail pages use loading placeholders from `src/features/catalog/components/skeletons`.

The bundle detail shows each included piece with its thumbnail, individual unit price when available, and a link
to its Item template with the exact SKU preselected when the API marks that product page available.

Catalog and Wiki method calls use the shared Frappe API v2 client in `src/shared/api/frappe.ts`. Resource stores pass
method names and parameters to the client instead of constructing `/api` URLs or reading response envelopes directly.
Frappe API v2 method results are read from the `data` response property.
The listing sends one request per page with comma-separated `item_group` names and selected variant values in the
`attributes` JSON object. Clothing Center development uses `http://clothing.localhost:8000` for the catalog.
Production builds use the configured HTTPS origin.

The catalog distinguishes loading, empty results and failed requests. Shoppers can clear category, size and color
filters after an empty result, or retry a failed request. If a later page fails, existing cards stay visible and the
retry requests that page again. A load-more button also supports navigation without automatic scrolling.
The product's “Volver a la lista” button traverses browser history when the previous entry is a catalog page.
The URL restores its filters and Vue Router restores the scroll position. Pinia retains the sort and loaded
pages for the active listing. A product opened directly links back to the catalog home.

Clothing Center presents size, category and color filters through the shared `CatalogFilters.vue` component, with
selected values summarized in Storefront UI `SfAccordionItem` sections. Sizes and colors use `SfChip`; categories use
`SfListItem` with `SfCheckbox` so longer names remain readable and the complete row is selectable. On mobile,
`SfDrawer` provides close, clear and show-products actions; the semantic `aside` stays beside the catalog on wider
screens. Category and color searches filter visible options locally without changing selected values or catalog
requests. Filter values and application remain unchanged; filter-option loading feedback is still pending. Each site
configures the initially expanded sections with `catalog.filters.initiallyOpen`, using `size`, `category` and `color`.
Clothing Center opens size initially; ForTech opens all three. Shoppers can change the expanded sections.

| Route                                               | Status                                                                  | Backlog                |
| --------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------- |
| `/`, `/sale`, `/category/:category`, `/product/:id` | Existing catalog                                                        | EC-030                 |
| `/cart` (`/selection` compatibility alias)          | Existing local cart and WhatsApp handoff                                | Storefront pages       |
| `/account`                                          | Email/code simulation                                                   | EC-011                 |
| `/account/profile`                                  | Profile form, in-memory changes only                                    | EC-011 / buyer profile |
| `/account/addresses`                                | One delivery address, in-memory changes only                            | EC-040                 |
| `/checkout`                                         | Delivery/pickup, contact, review and simulated result; empty-cart state | EC-043                 |
| `/account/orders`                                   | Empty history and opt-in example                                        | EC-052                 |
| `/account/orders/:id`                               | Example detail and unknown-order state                                  | EC-052                 |
| Unmatched routes                                    | 404 with catalog link                                                   | Navigation             |

Account, checkout and order routes are development-only for both brands, through
`router/previewRoutes.ts`. The account icon opens email access, which links to the account preview.
A nonempty cart links to the checkout preview. Reloading discards account edits; the existing cart remains
in localStorage. The checkout does not create orders, clear the cart, reserve stock or charge payments.
Checkout uses a reduced header and keeps the legal footer. The summary shows product thumbnails and attributes,
with an estimated NIO subtotal and a secondary USD reference. Address fields and the pending shipping-cost note
appear only for delivery. Delivery costs, pickup location/hours and payment providers are intentionally not fabricated.

These are UI previews, not completed commerce tickets. Real authentication, ownership checks, address
persistence, authoritative quotes, changed-price/stock recovery, order confirmation, documents and payments
remain dependent on the backend tickets. No production private-routing work is included.

## Catalog terminology and shared components

The storefront feature is called `catalog`. It covers product and bundle listings, filters, and detail pages.
Use ERPNext terms such as Item, Item Group, and Product Bundle at the integration boundary. In storefront code,
use Product for a product listing or detail, SKU for the sellable choice, Category for navigation, and Bundle
for a combo. Name components shared by products and bundles with the `Catalog` prefix.

Product and bundle prices share the USD-to-NIO conversion and currency formatting in
`productPriceFormatting.ts`. Product and bundle images share `resolveProductImageUrl` for ERP-relative paths.

```mermaid
flowchart LR
    P["ProductCard"] --> C["CatalogCard"]
    B["BundleCard"] --> C
    G["Catalog grid · loading"] --> CS["CatalogCardSkeleton"]
    PD["ProductView"] --> D["CatalogDetail"]
    BD["BundleDetailView"] --> D
    D --> CG["CatalogGallery"]
    PD --> DS["CatalogDetailSkeleton"]
    BD --> DS
```

The shared detail layout renders the breadcrumb, gallery, title, pricing, availability, and WhatsApp action.
Slots place selectors, included pieces, cart actions, and applicable policy messages. Both detail pages use
`CatalogDetailSkeleton` while loading.

## UI references and verification

Checked installed `@storefront-ui/vue` 3.1.4 exports for `SfButton` and `SfInput`. Forms and summary follow
patterns from the official [Checkout](https://docs.storefrontui.io/v2/vue/blocks/checkout) and
[Order Summary](https://docs.storefrontui.io/v2/vue/blocks/ordersummary) blocks. Account and history layouts
are project-specific compositions of these components.

Component tests cover empty checkout, delivery fields, dual currency subtotal, simulated completion without
cart deletion and missing order IDs. Production build and type checking verify the feature moves.
No development server was started and no ERP requests were made for this change. Browser visual acceptance
remains pending with the user's local server.

### Product routes

New links use `/producto/:id`, `/sale/producto/:id`, and `/categoria/:category/producto/:id`. English aliases remain
available. The navbar highlights the originating section for contextual URLs and uses the loaded Item Group for direct
product links. Product metadata uses the direct Spanish route as the canonical URL across all entry points.
The product detail uses **Volver a la lista** to restore a previous listing through browser history or open the
listing for the current context. A Storefront UI breadcrumb above the gallery and product information shows the
active section and current item.

### Product attribute selection

Use the Item template code in new product links. If an existing link uses a variant SKU in the path,
the API resolves it to its Item template and returns the full available family and template code.
A bundle component link passes the template code in the path and the exact SKU as `variant`, for
example `/producto/TOPMM?variant=TOPMM-FUCSIA-L`.

A valid `variant` takes precedence. Otherwise, an available SKU in the path preselects its attributes.
Without either SKU match, query keys and values match exact ERPNext attributes. For example,
`/producto/TOPMM?Ancho=Wide` selects **Wide** even if the site displays its abbreviation **W**.
Use `Color` and `Talla` exactly as defined in ERPNext. The selector keeps only exact values compatible
with available stock. Cart lines store the SKU as `product_code` and the template, when applicable, as
`product_template_code`. Product links use the template in the path and the SKU as `variant`. Standalone products
use their code directly. Bundle links always open the exact bundle SKU.

```mermaid
flowchart TD
    A["Open a template or legacy SKU link"] --> B["Resolve the template and load its available variants"]
    B --> C{"Does variant or the path match an available SKU?"}
    C -->|Yes| D["Prefer variant and preselect all attributes of the matching SKU"]
    C -->|No| E["Apply exact attribute names and values, compatible with available stock"]
    E --> F["Autoselect compatible options when only one is available"]
    D --> G["Show selectors for the whole family"]
    F --> G
    G --> H["On change, recalculate compatible options and stock"]
    H --> I["Enable Add to cart for a complete selection with sufficient stock"]
```

The cart is available at `/cart`, with `/carrito` and `/selection` as aliases. All three paths highlight the
cart in the header and mobile menu.

### Bundle variants

The bundle catalog groups matching rows by `variant_of`. All selected **Incluye** categories must match the same
variant before grouping. A template card opens an available SKU and offers the sibling variants in the detail.
A standalone detail returns its SKU fields directly. A family detail returns the template metadata,
`selected_item_code`, and the full available `variants` in one response. The requested SKU appears once in
`variants`. The selectors use the available combinations from that response.
Changing an option clears incompatible selections. Once a SKU is selected, its URL, price, gallery and components
update without a new request or scroll reset. The cart and WhatsApp inquiry become available for an exact SKU.
