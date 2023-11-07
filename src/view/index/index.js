//  import '@babel/polyfill'

require('./index.css');

console.log('This is index.js page');

const add = (x, y) => x + y;
console.log(add(1, 2));

if (module.hot) {
  module.hot.accept('./index.js', () => {
    console.log('Accepting the updated printMe module!');
  });
}
