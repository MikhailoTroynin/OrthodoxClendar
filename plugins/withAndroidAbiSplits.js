// Expo config plugin: окремі release-APK під кожен ABI (ABI splits).
//
// Що робить під час `npx expo prebuild`:
//  1. gradle.properties → reactNativeArchitectures=<abis>
//     (власний C++-код збирається лише під ці ABI; x86/x86_64 не потрапляють
//     ні в APK, ні в AAB).
//  2. android/app/build.gradle → блок `android { splits { abi { … } } }`,
//     тож `assembleRelease` видає окремий APK на кожен ABI:
//     app-arm64-v8a-release.apk, app-armeabi-v7a-release.apk.
//     На `bundleRelease` (AAB) splits не впливають: Google Play сам ріже AAB по ABI.
//
// Параметри: ["./plugins/withAndroidAbiSplits", { "abis": [...], "universalApk": false }]
const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

const DEFAULT_ABIS = ['arm64-v8a', 'armeabi-v7a'];
const KNOWN_ABIS = ['arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'];
const MARKER_START = '// @generated begin withAndroidAbiSplits';
const MARKER_END = '// @generated end withAndroidAbiSplits';

function splitsBlock(abis, universalApk) {
  const include = abis.map((a) => `"${a}"`).join(', ');
  return [
    MARKER_START,
    'android {',
    '    splits {',
    '        abi {',
    '            enable true',
    '            reset()',
    `            include ${include}`,
    `            universalApk ${universalApk ? 'true' : 'false'}`,
    '        }',
    '    }',
    '}',
    MARKER_END,
  ].join('\n');
}

module.exports = function withAndroidAbiSplits(config, props = {}) {
  const abis = props.abis ?? DEFAULT_ABIS;
  const universalApk = props.universalApk ?? false;
  if (!Array.isArray(abis) || abis.length === 0) {
    throw new Error('withAndroidAbiSplits: "abis" must be a non-empty array');
  }
  for (const abi of abis) {
    if (!KNOWN_ABIS.includes(abi)) {
      throw new Error(`withAndroidAbiSplits: unknown ABI "${abi}" (expected one of ${KNOWN_ABIS.join(', ')})`);
    }
  }

  config = withGradleProperties(config, (cfg) => {
    const key = 'reactNativeArchitectures';
    const value = abis.join(',');
    const item = cfg.modResults.find((p) => p.type === 'property' && p.key === key);
    if (item) item.value = value;
    else cfg.modResults.push({ type: 'property', key, value });
    return cfg;
  });

  config = withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error('withAndroidAbiSplits: only Groovy app/build.gradle is supported');
    }
    let contents = cfg.modResults.contents;
    const start = contents.indexOf(MARKER_START);
    if (start !== -1) {
      const end = contents.indexOf(MARKER_END, start);
      contents = contents.slice(0, start).trimEnd() + contents.slice(end + MARKER_END.length);
    }
    cfg.modResults.contents = `${contents.trimEnd()}\n\n${splitsBlock(abis, universalApk)}\n`;
    return cfg;
  });

  return config;
};
