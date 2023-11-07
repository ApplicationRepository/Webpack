/* eslint-disable import/no-extraneous-dependencies */
const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

const glob = require('glob');

const projectName = 'project';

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
        inlineSource: '.css$',
        template: path.join(__dirname, `src/view/${pageName}/index.html`),
        filename: `${pageName}.html`,
        chunks: ['vendors', pageName],
        inject: true,
        minify: {
          html5: true,
          collapseWhitespace: true,
          preserveLineBreaks: false,
          minifyCSS: true,
          minifyJS: true,
          removeComments: false,
        },
      }),
    );
  });
  return { entry, htmlWebpackPlugins };
};

const { entry, htmlWebpackPlugins } = setMPA();

process.env.NODE_ENV = 'development';

module.exports = {
  mode: 'development',
  devtool: 'eval-source-map',
  entry,
  output: {
    publicPath: '/',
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
        test: /\.css$/,
        use: [
          // 创建style标签,将样式放入
          'style-loader',
          // 将css文件整合到js文件中
          'css-loader',
        ],
      },
      {
        test: /\.less$/,
        use: [
          'style-loader',
          'css-loader',
          'less-loader',
        ],
      },
      /**
      * 语法检查,设置检查规则
      */
      {
        test: /\.js$/,
        exclude: /node_modules/,
        loader: 'eslint-loader',
        options: {
          // 自动修复eslint错误
          fix: true,
        },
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
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    // 解析目录路径
    modules: [
      path.resolve(__dirname, 'node_modules'),
      path.resolve(__dirname, 'src'),
    ],
    extensions: ['.js', '.json', '.jsx', '.css', '.less'],
  },
  plugins: [
    new webpack.LoaderOptionsPlugin(
      {
        minimize: true,
        debug: false,
        options: {
          context: __dirname,
        },
      },
    ),
  ].concat(htmlWebpackPlugins),
  devServer: {
    // 目录变化，会重新加载
    watchFiles: path.resolve(__dirname, 'src'),
    host: 'localhost',
    port: 5000,
    // 启动gzip压缩
    compress: true,
    // 自动打开浏览器
    open: true,
    // 只重新加载打包修改的模块(HMR)
    hot: true,
    client: {
      // 允许在浏览器中设置日志级别，例如在重载之前，在一个错误之前或者 热模块替换 启用时
      // 'log' | 'info' | 'warn' | 'error' | 'none' | 'verbose'
      logging: 'none',
      // 当出现编译错误或警告时，在浏览器中显示全屏覆盖(true)
      overlay: true,
      // 在浏览器中以百分比显示编译进度
      progress: true,
      // 告诉 dev-server 它应该尝试重新连接客户端的次数。当为 true 时，它将无限次尝试重新连接。
      reconnect: 3,
    },
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        pathRewrite: {
          '^/api': '',
        },
      },
    },
  },
};
