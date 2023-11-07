/* eslint-disable global-require */
/* eslint-disable import/no-unresolved */
/* eslint-disable import/no-extraneous-dependencies */

const path = require('path');
const webpack = require('webpack');
const os = require('os');

const threads = os.cpus().length; // cpu 核数
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const OptimizeCssAssetsPlugin = require('optimize-css-assets-webpack-plugin');
const WorkboxWebpackPlugin = require('workbox-webpack-plugin');
const AddAssetHtmlPlugin = require('add-asset-html-webpack-plugin');
const TerserWebpackPlugin = require('terser-webpack-plugin');

const glob = require('glob');

// 定义打包文件名字
const projectName = 'project-demo';

const setMPA = () => {
  const entry = {};
  const htmlWebpackPlugins = [];
  const entryFiles = glob.sync(path.join(__dirname, './src/view/*/index.js'));
  Object.keys(entryFiles).forEach((index) => {
    const entryFile = entryFiles[index];
    const match = entryFile.match(/src\/view\/(.*)\/index\.js/);
    const pageName = match && match[1];
    entry[pageName] = entryFile;
    htmlWebpackPlugins.push(
      new HtmlWebpackPlugin({
        publicPath: `/${projectName}/`,
        inlineSource: '.css$',
        template: path.join(__dirname, `src/view/${pageName}/index.html`),
        filename: `view/${pageName}.html`,
        chunks: ['vendors', pageName],
        inject: true,
        minify: {
          html5: true,
          // 删除空格
          collapseWhitespace: true,
          preserveLineBreaks: false,
          minifyCSS: true,
          minifyJS: true,
          // 删除注释
          removeComments: true,
        },
      }),
    );
  });
  return { entry, htmlWebpackPlugins };
};

const { entry, htmlWebpackPlugins } = setMPA();

process.env.NODE_ENV = 'production';

// 复用loader
const commonCssLoader = [
  // 执行顺序，从下到上less->css->提取css到单独文件
  MiniCssExtractPlugin.loader,
  // 将css文件整合到js文件中
  'css-loader',
  /**
   * css兼容性处理
   */
  {
    loader: 'postcss-loader',
    options: {
      postcssOptions: {
        ident: 'postcss',
        plugins: () => [
          require('postcss-present-env')(),
        ],
      },
    },
  },
];
module.exports = {
  // 会自动压缩js
  mode: 'production',
  devtool: 'source-map',
  entry,
  output: {
    publicPath: `/${projectName}/`,
    path: path.resolve(__dirname, projectName),
    filename: 'js/[name]_[contenthash].js',
    chunkFilename: 'js/[name]_[contenthash]_chunk.js',
    library: '[name]', // 整个库向外暴露的变量名字
    libraryTarget: 'window', // 变量名字添加到哪个browser
    clean: true,
  },
  module: {
    rules: [
      {
        /**
         * 语法检查,设置检查规则
         */
        test: /\.js$/,
        exclude: path.resolve(__dirname, 'node_modules'),
        // 优先执行
        enforce: 'pre',
        loader: 'eslint-loader',
        options: {
          // 自动修复eslint错误
          fix: true,
        },
      },
      {
        // 以下loader只会匹配一个
        oneOf: [
          {
            test: /\.css$/,
            use: [
              ...commonCssLoader,
            ],
          },
          {
            test: /\.less$/,
            use: [
              ...commonCssLoader,
              'less-loader',
            ],
          },
          {
            /**
             * js兼容性处理,
             * 1.babel-loader转换基本语法
             * 2.@babel/polyfill
             * 3.按需加载 core-js //注释第二种
             */
            test: /\.js$/,
            exclude: path.resolve(__dirname, 'node_modules'),
            use: [
              // 开启多进程打包
              {
                loader: 'thread-loader',
                options: {
                  workers: threads,
                },
              },
              {
                loader: 'babel-loader',
                options: {
                  presets: [
                    [
                      '@babel/preset-env',
                      {
                        // 按需加载
                        useBuiltIns: 'usage',
                        // 制定 core-js 版本
                        corejs: {
                          version: 3,
                        },
                        // 指定兼容性做到哪个版本的浏览器
                        targets: {
                          chrome: '58',
                          firefox: '50',
                          ie: '9',
                          safari: '10',
                          edge: '17',
                        },
                      },
                    ],
                  ],
                  // 开启bable缓存,第二次构建时会读取缓存，加快构建速度
                  cacheDirectory: true,
                  // 缓存文件不压缩
                  cacheCompression: false,
                },
              },
            ],
          },
          {
            test: /\.(png|jpg|gif)$/,
            loader: 'url-loader',
            options: {
              outputPath: 'img',
              name: '[name]_[contenthash].[ext]',
              limit: 8 * 1024,
              esModule: false,
            },
          },
          {
            test: /\.(htm|html)$/,
            loader: 'html-withimg-loader',
            // loader: 'html-loader'
          },
          {
            exclude: /\.(htm|html|js|css|less|png|jpg|gif)$/,
            loader: 'file-loader',
            options: {
              outputPath: 'media',
              name: '[name]_[contenthash].[ext]',
            },
          },
        ],
      },
    ],
  },
  resolve: {
    extensions: ['.js', '.json', '.jsx', '.css', '.less'],
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    // 解析目录路径
    modules: [
      path.resolve(__dirname, 'node_modules'),
      path.resolve(__dirname, 'src'),
    ],
  },
  plugins: [
    new MiniCssExtractPlugin({
      filename: 'css/[name]_[contenthash].css',
    }),
    // 压缩css
    new OptimizeCssAssetsPlugin(),
    new WorkboxWebpackPlugin.GenerateSW({
      // 帮助ServiceWorker快速启动
      clientsClaim: true,
      // 删除旧的ServiceWorker
      skipWaiting: true,
    }),
    // 告诉webpack不参与打包
    new webpack.DllReferencePlugin({
      manifest: path.resolve(__dirname, 'dll/manifest.json'),
    }),
    // 将某个文件打包输出去，并在Html中自动引入该文件
    new AddAssetHtmlPlugin({
      filepath: path.resolve(__dirname, 'dll/jquery_dll.js'),
      outputPath: 'js',
      publicPath: '/js',
      includeSourcemap: false,
    }),
  ].concat(htmlWebpackPlugins),
  // 分割代码,将共同代码打包成一个chunk
  optimization: {
    splitChunks: {
      chunks: 'all',
    },
    runtimeChunk: {
      name: (entrypoint) => `runtime_${entrypoint.name}`,
    },
    minimizer: [
      // 配置js,css压缩方案
      new TerserWebpackPlugin({
        parallel: threads,
        terserOptions: {
          compress: {
            drop_console: true,
            drop_debugger: true,
            pure_funcs: ['console.log'],
          },
        },
      }),
    ],
  },
  externals: {
    // 避免打包依赖
    // jquery: 'jQuery'
  },
};
