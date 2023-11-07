/* eslint-disable import/no-extraneous-dependencies */
const path = require('path');
const webpack = require('webpack');

module.exports = {
  entry: {
    jquery: ['jquery'],
  },
  output: {
    filename: '[name]_dll.js',
    path: path.resolve(__dirname, 'dll'),
    library: '[name]_[hash]', // 打包的库向外暴露的内容
  },
  plugins: [
    // manifest.json提供映射关系
    new webpack.DllPlugin({
      name: '[name]_[hash]',
      path: path.resolve(__dirname, 'dll', 'manifest.json'),
    }),
  ],
  mode: 'production',
};
