const path = require('path');

const CSS_MODULE_LOCAL_IDENT_NAME = '[local]___[hash:base64:5]';
module.exports = {
  eslint: {
    mode: 'file'
  },
  webpack: {
    configure: webpackConfig => {
      webpackConfig.resolve.fallback = {
        fs: false,
        os: false,
        path: false
      };
      return webpackConfig;
    }
  },
  style: {
    modules: {},
    postcss: {
      plugins: [
        require('tailwindcss')('./tailwind.config.js'),
        require('autoprefixer'),
        require('postcss-nested')
      ],
      loaderOptions: postcssLoaderOptions => ({
        ...postcssLoaderOptions,
        postcssOptions: {
          from: path.resolve(__dirname, 'src/**/*.{css,scss}')
        }
      })
    },
    css: {
      loaderOptions: cssOptions => ({
        ...cssOptions,
        modules: {
          mode: fileName => (/.module.scss$/i.test(fileName) ? 'local' : 'global'),
          exportLocalsConvention: 'camelCase',
          localIdentName: CSS_MODULE_LOCAL_IDENT_NAME,
          localIdentContext: path.resolve(__dirname, 'src')
        }
      })
    },
    sass: {
      loaderOptions: sassOptions => ({
        ...sassOptions,
        sassOptions: { includePaths: [path.resolve(__dirname, 'src/scss')] }
      })
    }
  },
  babel: {
    plugins: [
      [
        'module-resolver',
        {
          root: ['./src'],
          alias: {
            '#assets': './src/app/assets',
            '#components': './src/app/components',
            '#screens': './src/app/screens',
            '#config': './src/config',
            '#constants': './src/constants',
            '#redux': './src/redux',
            '#services': './src/services',
            '#utils': './src/utils',
            '#propTypes': './src/propTypes',
            '#scss': './src/scss',
            '#hooks': './src/hooks',
            '#models': './src/models',
            '#mappers': './src/mappers'
          }
        }
      ]
    ]
  }
};
