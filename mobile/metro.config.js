const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

// The texts, the formats and the types of the API are the web app's: one place to change them.
const webLib = path.resolve(__dirname, '../web/src/lib');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...(config.watchFolders ?? []), webLib];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
config.resolver.resolveRequest = (context, name, platform) => {
  let file = name;
  if (name.startsWith('#lib/')) file = path.join(webLib, name.slice('#lib/'.length));
  const shared = file !== name || context.originModulePath.startsWith(webLib + path.sep);
  // TypeScript files of the web app import each other as ".js".
  if (shared) file = file.replace(/\.js$/, '');
  return context.resolveRequest(context, file, platform);
};

module.exports = config;
