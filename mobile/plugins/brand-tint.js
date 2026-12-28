const fs = require('node:fs/promises');
const path = require('node:path');
const {
  AndroidConfig: { Colors, Styles },
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
  withDangerousMod,
  withXcodeProject,
} = require('expo/config-plugins');

const RESOURCE = 'brand_tint';
const COLORSET = 'AccentColor';

const androidColor = (value) => (config) => {
  config.modResults = Colors.assignColorValue(config.modResults, { name: RESOURCE, value });
  return config;
};

const iosColor = (hex, appearance) => ({
  idiom: 'universal',
  ...(appearance && { appearances: [{ appearance: 'luminosity', value: appearance }] }),
  color: {
    'color-space': 'srgb',
    components: {
      red: `0x${hex.slice(1, 3)}`,
      green: `0x${hex.slice(3, 5)}`,
      blue: `0x${hex.slice(5, 7)}`,
      alpha: '1.000',
    },
  },
});

/**
 * The brand colour for what the phone draws itself: the buttons of its alerts, the cursor and the
 * selection in text fields. React Native cannot set those from JavaScript.
 */
module.exports = function withBrandTint(config, { light, dark }) {
  config = withAndroidColors(config, androidColor(light));
  config = withAndroidColorsNight(config, androidColor(dark));
  config = withAndroidStyles(config, (config) => {
    config.modResults = Styles.assignStylesValue(config.modResults, {
      add: true,
      parent: Styles.getAppThemeGroup(),
      name: 'colorAccent',
      value: `@color/${RESOURCE}`,
    });
    return config;
  });

  config = withDangerousMod(config, [
    'ios',
    async (config) => {
      const { platformProjectRoot, projectName } = config.modRequest;
      const folder = path.join(
        platformProjectRoot,
        projectName,
        'Images.xcassets',
        `${COLORSET}.colorset`,
      );
      const contents = {
        colors: [iosColor(light), iosColor(dark, 'dark')],
        info: { version: 1, author: 'expo' },
      };
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(path.join(folder, 'Contents.json'), JSON.stringify(contents, null, 2));
      return config;
    },
  ]);
  return withXcodeProject(config, (config) => {
    const targets = Object.values(config.modResults.pbxXCBuildConfigurationSection());
    for (const { buildSettings } of targets) {
      if (buildSettings?.ASSETCATALOG_COMPILER_APPICON_NAME) {
        buildSettings.ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME = COLORSET;
      }
    }
    return config;
  });
};
