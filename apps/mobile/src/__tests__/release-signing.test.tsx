const {
  applyReleaseSigning,
  bridgeCertificateSha256,
  releaseCertificateSha256,
} = require("../../plugins/withReleaseSigning.cjs");

const baseGradle = `android {
    signingConfigs {
        debug { }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.debug
        }
    }
}`;

test("default Android prebuild requires an explicit dedicated signing mode", () => {
  const result = applyReleaseSigning(baseGradle, "disabled");
  expect(result).toContain("signingConfig signingConfigs.funrunRelease");
  expect(result).toContain("if (!false ||");
  expect(result).not.toContain(bridgeCertificateSha256);
});

test("a bridge only selects the legacy certificate under the bridge switch", () => {
  const result = applyReleaseSigning(baseGradle, "bridge");
  expect(result).toContain("signingConfig signingConfigs.debug");
  expect(result).toContain("System.getenv('FUNRUN_ANDROID_LEGACY_BRIDGE')");
  expect(result).toContain(bridgeCertificateSha256);
});

test("regenerating a dedicated build replaces its bridge configuration", () => {
  const bridge = applyReleaseSigning(baseGradle, "bridge");
  const result = applyReleaseSigning(bridge, "dedicated");
  expect(result).toContain("signingConfig signingConfigs.funrunRelease");
  expect(result).toContain("System.getenv('FUNRUN_ANDROID_SECURE_RELEASE')");
  expect(result).toContain(releaseCertificateSha256);
  expect(result).not.toContain(bridgeCertificateSha256);
  expect(applyReleaseSigning(result, "dedicated")).toBe(result);
});
