// Expo config plugin: окремі release-APK під кожен ABI (ABI splits) і AAB без x86.
//
// Що робить під час `npx expo prebuild`:
//  1. gradle.properties → reactNativeArchitectures=<abis>
//     (власний C++-код збирається лише під ці ABI).
//  2. android/app/build.gradle → блок наприкінці файлу, який залежно від запитаної задачі:
//     - `assemble…` (APK): вмикає splits.abi → окремий APK на кожен ABI
//       (app-arm64-v8a-release.apk, app-armeabi-v7a-release.apk);
//     - `bundle…` (AAB): ставить ndk.abiFilters, бо готові .so з AAR (react-android,
//       hermes-android, fbjni, fresco) містять усі чотири ABI і без фільтра x86/x86_64
//       потрапили б в AAB. `jniLibs.excludes` тут не допомагає: RN-плагін задає для цих
//       бібліотек pickFirst, і він має пріоритет.
//     AGP не дозволяє одночасно splits.abi і ndk.abiFilters, тому APK і AAB треба
//     збирати окремими запусками Gradle: `./gradlew assembleRelease`, потім
//     `./gradlew bundleRelease` (спільні задачі другий раз беруться з кешу).
//
// Параметри: ["./plugins/withAndroidAbiSplits", { "abis": [...], "universalApk": false }]
const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

const DEFAULT_ABIS = ['arm64-v8a', 'armeabi-v7a'];
const KNOWN_ABIS = ['arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'];
const MARKER_START = '// @generated begin withAndroidAbiSplits';
const MARKER_END = '// @generated end withAndroidAbiSplits';

function splitsBlock(abis, universalApk) {
  const list = abis.map((a) => `"${a}"`).join(', ');
  return [
    MARKER_START,
    'def abiSplitsTasks = gradle.startParameter.taskNames.collect { it.toLowerCase() }',
    'def abiSplitsForBundle = abiSplitsTasks.any { it.contains("bundle") }',
    'if (abiSplitsForBundle && abiSplitsTasks.any { it.contains("assemble") }) {',
    '    throw new GradleException("withAndroidAbiSplits: run assemble* and bundle* in separate Gradle invocations " +',
    '        "(AGP does not allow ABI splits together with ndk.abiFilters)")',
    '}',
    'android {',
    '    if (abiSplitsForBundle) {',
    '        defaultConfig {',
    '            ndk {',
    `                abiFilters ${list}`,
    '            }',
    '        }',
    '    } else {',
    '        splits {',
    '            abi {',
    '                enable true',
    '                reset()',
    `                include ${list}`,
    `                universalApk ${universalApk ? 'true' : 'false'}`,
    '            }',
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
