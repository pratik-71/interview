console.log('🔍 index.js: script start');

try {
  console.log('🔍 index.js: importing expo...');
  var Expo = require('expo');
  console.log('🔍 index.js: expo imported');
  
  console.log('🔍 index.js: importing App module...');
  var AppContext = require('./App');
  var App = AppContext.default || AppContext;
  console.log('🔍 index.js: App component resolved, type:', typeof App);

  console.log('🔍 index.js: registering root...');
  if (typeof Expo.registerRootComponent === 'function') {
    Expo.registerRootComponent(App);
    console.log('🔍 index.js: root registered');
  } else {
    console.log('❌ index.js: registerRootComponent NOT FOUND in expo');
  }
} catch (e) {
  console.log('❌ index.js: ERROR -', e.message);
  console.log('❌ index.js: STACK -', e.stack);
}
