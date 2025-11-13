# Utils

This repository contains Zerf's utility functions.

## Installation

Use the package manager [npm](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm) to install `@zerf-dev/utils`.

```bash
npm install @zerf-dev/utils
```

or if you are using [yarn](https://yarnpkg.com/getting-started/install):

```bash
yarn add @zerf-dev/utils
```

## Usage

An example using function `isNumber`:

```javascript
import { isNumber } from '@zerf-dev/utils';

isNumber(3);
```

or with `sum`:

```javascript
import { sum } from '@zerf-dev/utils';

sum([1, 2, 3, 4, 5]);
```

## Contributing

1. To add more utils [clone](https://docs.github.com/es/repositories/creating-and-managing-repositories/cloning-a-repository) this repository and add them within the `src` folder.

2. Add your new utils to `src/index.js`.

3. Install all the dependencies with `npm install`. More information here: https://docs.npmjs.com/cli/v8/commands/npm-install

4. Please make sure to update tests and documentation when adding more utils. To run all the tests use: `npm test`. And to run and update documentation use: `npm run docs`. If you are using `Windows` use: `npm run docs-windows`.

5. Also remember to update the package version on `package.json` before making your pull request. For more information about semantic versioning: https://docs.npmjs.com/about-semantic-versioning

6. When you've made all your changes, create a new pull request and describe the changes you've made.

7. For major changes, please open an issue first or communicate with Zerf's development team to discuss what you would like to change.

## Release

For more information on how to create a new release of this package: https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository

Take into account that the tag used for the release is the same as the last version in `package.json`. For example, if you've updated the package version to `1.1.0` on `package.json` with a merged pull request, you must create a new tag `v1.1.0` for the release.

Once a new release is created on this repository, is going to be automatically published on npm.
