# erpnext-headless-ecommerce

Vue storefront shared by Clothing Center and ForTech, with a private ERPNext integration boundary.

## Local development

Use Node.js 26 for local development. The Node.js versions accepted by Azure's frontend build are declared in
`package.json` under `engines.node`.

Install dependencies:

```sh
npm install
```

Start the development server only when authorized for the current task:

```sh
npm run dev
```

## Verification

```sh
npm run type-check
npm run test:unit -- --run
npm run build
npm run lint
npm run format:check
```

Use `npm run lint:fix` and `npm run format` when you want to apply fixes.

## Project documentation

See the [ecommerce project guide](docs/ecommerce/README.md) for the local source inventory, proposed contracts,
first implementation block and delivery backlogs.
