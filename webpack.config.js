const path = require('path');

const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = (envArg) => {
  const env = {
    ...envArg,
    NODE_ENV: envArg?.NODE_ENV || 'development',
  };
  const config = {
    mode: env.NODE_ENV,
    resolve: {
      modules: ['src/app', 'node_modules'],
    },
    // The dev server keeps webpack's memory cache, so a rebuild only recompiles what changed;
    // builds for deployment stay uncached
    cache: env.server ? { type: 'memory' } : false,
    entry: {
      app: path.resolve(__dirname, './src/app/index.js'),
    },
    module: {
      rules: [{
        test: /\.(js|jsx)$/,
        resolve: {
          extensions: ['.js', '.jsx'],
        },
        exclude: [
          /node_modules/,
          /\.mock\.js/,
        ],
        use: [{
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-env', '@babel/preset-react'],
          },
        }],
      }, {
        test: /\.html$/,
        exclude: /node_modules/,
        use: [
          { loader: 'html-loader' },
        ],
      }, {
        test: /\.png$/,
        use: ['url-loader?mimetype=image/png'],
      }, {
        test: /\.woff(\?v=\d+\.\d+\.\d+)?$/,
        use: {
          loader: 'url-loader?limit=10000&mimetype=application/font-woff',
          options: {
            name: '[path][name].[ext]',
          },
        },
      }, {
        test: /\.woff2(\?v=\d+\.\d+\.\d+)?$/,
        use: {
          loader: 'url-loader?limit=10000&mimetype=application/font-woff',
          options: {
            name: '[path][name].[ext]',
          },
        },
      }, {
        test: /\.ttf(\?v=\d+\.\d+\.\d+)?$/,
        use: {
          loader: 'url-loader?limit=10000&mimetype=application/octet-stream',
          options: {
            name: '[path][name].[ext]',
          },
        },
      }, {
        test: /\.eot(\?v=\d+\.\d+\.\d+)?$/,
        use: {
          loader: 'file-loader',
          options: {
            name: '[path][name].[ext]',
          },
        },
      }, {
        test: /\.svg(\?v=\d+\.\d+\.\d+)?$/,
        use: {
          loader: 'url-loader?limit=10000&mimetype=image/svg+xml',
          options: {
            name: '[path][name].[ext]',
          },
        },
      }, {
        test: /\.css$/, // only third-party stylesheets; app styling is JSS
        use: [{
          loader: 'style-loader', // inject CSS to page
          options: {
            sourceMap: true,
          },
        }, {
          loader: 'css-loader',
          options: {
            sourceMap: true,
          },
        }],
      }],
    },
    plugins: [
      new HtmlWebpackPlugin({
        filename: 'index.html',
        hash: true,
        inject: 'body',
        template: path.resolve(__dirname, './src/index.html'),
      }),
      new HtmlWebpackPlugin({
        filename: 'error.html',
        hash: true,
        inject: 'body',
        template: path.resolve(__dirname, './src/error.html'),
      }),
      new HtmlWebpackPlugin({
        filename: 'unsupported-browser.html',
        hash: true,
        inject: 'body',
        template: path.resolve(__dirname, './src/unsupported-browser.html'),
      }),
    ],
  };

  config.plugins.push(
    new webpack.DefinePlugin({
      DEVELOPER_MODE: JSON.stringify(env.NODE_ENV === 'development'),
      ENABLE_LOGGING: JSON.stringify(env.NODE_ENV === 'development'),
    }),
  );

  if (env.NODE_ENV === 'production') {
    config.optimization = {
      runtimeChunk: 'single',
      splitChunks: {
        chunks: 'all',
        maxInitialRequests: Infinity,
        minSize: 0,
        cacheGroups: {
          defaultVendors: {
            test: /[\\/]node_modules[\\/]/,
            name(module) {
              // get the name. E.g. node_modules/packageName/not/this/part.js
              // or node_modules/packageName
              const packageName = module.context.match(/[\\/]node_modules[\\/](.*?)([\\/]|$)/)[1];

              // npm package names are URL-safe, but some servers don't like @ symbols
              return `npm.${packageName.replace('@', '')}`;
            },
          },
        },
      },
    };
    config.output = { ...config.output, clean: true };
  }
  if (env.NODE_ENV === 'development') {
    config.devtool = 'inline-source-map';
  }
  if (env.server) {
    // webpack-dev-server 5 prints nothing when a rebuild starts, only the summary when it ends,
    // so log one line as soon as a change is picked up
    config.plugins.push({
      apply: (compiler) => {
        const logger = compiler.getInfrastructureLogger('chpl-dev-server');
        compiler.hooks.watchRun.tap('ChplRebuildLogger', (watchCompiler) => {
          if (!watchCompiler.modifiedFiles) { return; } // the first build has its own output
          // modifiedFiles can also hold folders; list up to 3 files
          const changed = [...watchCompiler.modifiedFiles]
            .filter((file) => path.extname(file))
            .map((file) => path.relative(__dirname, file));
          const more = changed.length > 3 ? ` and ${changed.length - 3} more` : '';
          logger.info(changed.length ? `Compiling (changed: ${changed.slice(0, 3).join(', ')}${more})...` : 'Compiling...');
        });
      },
    });
    // Version 5 listens on every interface and turns on hot module replacement and the
    // error overlay by default; keep version 3's behaviour on all three
    config.devServer = {
      allowedHosts: 'all',
      client: {
        logging: 'none',
        overlay: false,
      },
      host: 'localhost',
      hot: false,
      liveReload: true,
      port: 3000,
      proxy: [{
        context: ['/rest'],
        target: env.useDev ? 'https://chpl-dev.healthit.gov/rest' : 'http://localhost:8181/chpl-service',
        changeOrigin: !!env.useDev,
        pathRewrite: { '^/rest': '' },
      }],
    };
    // TEMPORARY (OCD-5614): `yarn start --env skeletonPreview` turns on the
    // skeleton preview. The container's entrypoint writes env-config.js; the dev
    // server has no such file, so it answers for it here
    if (env.skeletonPreview) {
      config.devServer.setupMiddlewares = (middlewares) => {
        middlewares.unshift({
          name: 'chpl-skeleton-preview-env',
          path: '/env-config.js',
          middleware: (req, res) => {
            res.type('application/javascript').send('window.__env = window.__env || {};\nwindow.__env.SKELETON_PREVIEW = true;\n');
          },
        });
        return middlewares;
      };
    }
  }
  return config;
};
