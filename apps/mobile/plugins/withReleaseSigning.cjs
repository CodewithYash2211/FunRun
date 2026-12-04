const { withAppBuildGradle } = require("expo/config-plugins");

const releaseCertificateSha256 =
  "4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827";
const bridgeCertificateSha256 =
  "fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c";
const alias = "funrun-release";
const signingBlock =
  /(^[ \t]*signingConfigs\s*\{[ \t]*\r?\n)(?:[ \t]*\/\/ @generated funrun signing start[\s\S]*?\/\/ @generated funrun signing end[ \t]*\r?\n)?/m;
const releaseSigning =
  /(\bbuildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?\bsigningConfig\s+)signingConfigs\.(?:debug|funrunRelease)\b/;
const guardBlock =
  /\r?\n\/\/ @generated funrun release guard start[\s\S]*?\/\/ @generated funrun release guard end\r?\n/g;

function applyReleaseSigning(source, signingMode) {
  if (!signingBlock.test(source) || !releaseSigning.test(source))
    throw Error(
      "Could not find the Android release signing configuration. Review the generated Gradle file.",
    );
  const bridge = signingMode === "bridge";
  const signingConfig = bridge ? "debug" : "funrunRelease";
  const allowBuild = bridge
    ? "FUNRUN_ANDROID_LEGACY_BRIDGE"
    : "FUNRUN_ANDROID_SECURE_RELEASE";
  const digestExpected = bridge
    ? bridgeCertificateSha256
    : releaseCertificateSha256;
  const edited = source
    .replace(guardBlock, "")
    .replace(
      signingBlock,
      `$1        // @generated funrun signing start
        funrunRelease {
            def releaseStore = System.getenv('FUNRUN_ANDROID_RELEASE_KEYSTORE')
            def releasePassword = System.getenv('FUNRUN_ANDROID_RELEASE_PASSWORD')
            if (releaseStore && releasePassword) {
                storeFile file(releaseStore)
                storePassword releasePassword
                keyAlias '${alias}'
                keyPassword releasePassword
                storeType 'PKCS12'
            }
        }
        // @generated funrun signing end
`,
    )
    .replace(releaseSigning, `$1signingConfigs.${signingConfig}`);
  return (
    edited.trimEnd() +
    `

// @generated funrun release guard start
tasks.configureEach { task ->
    if (task.name in ['preReleaseBuild', 'validateSigningRelease', 'packageRelease', 'signReleaseBundle']) {
        task.doFirst {
            if (!${signingMode !== "disabled"} || System.getenv('${allowBuild}') != '1') {
                throw new GradleException('Use the approved local signing command for this FunRun Android build.')
            }
            def signing = android.signingConfigs.${signingConfig}
            def store = signing.storeFile
            def password = signing.storePassword
            if (!store?.isFile() || !password || !signing.keyAlias) {
                throw new GradleException('The approved FunRun signing identity is required.')
            }
            def configuredCertificate
            try {
                def keyStore = java.security.KeyStore.getInstance(signing.storeType ?: java.security.KeyStore.defaultType)
                file(store).withInputStream { keyStore.load(it, password.toCharArray()) }
                if (!keyStore.isKeyEntry(signing.keyAlias)) throw new IllegalArgumentException()
                configuredCertificate = keyStore.getCertificate(signing.keyAlias).encoded
            } catch (Exception ignored) {
                throw new GradleException('Could not verify the FunRun release identity.')
            }
            def digest = java.security.MessageDigest.getInstance('SHA-256').digest(configuredCertificate).encodeHex().toString()
            if (digest != '${digestExpected}') {
                throw new GradleException('The configured certificate does not match the approved FunRun release identity.')
            }
        }
    }
}
// @generated funrun release guard end
`
  );
}

const withReleaseSigning = (config, signingMode) =>
  withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy")
      throw Error(
        "FunRun Android signing requires a Groovy Gradle build file.",
      );
    mod.modResults.contents = applyReleaseSigning(
      mod.modResults.contents,
      signingMode,
    );
    return mod;
  });

module.exports = {
  applyReleaseSigning,
  releaseCertificateSha256,
  bridgeCertificateSha256,
  withReleaseSigning,
};
