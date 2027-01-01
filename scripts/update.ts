/**
 * Checks for a google-java-format update and, when there is one, bumps the
 * google-java-format version and runs the checks. It doesn't commit or publish
 * anything: the daily maintenance automation runs this locally and does the
 * fixing, review, PR, and release itself.
 *
 * Exits with 1 when the checks fail after a bump.
 */
import { $, semver } from "automation";

const rootDir = $.path(import.meta.dirname!).parentOrThrow();
const gradleDepRegex =
  /("com\.google\.googlejavaformat:google-java-format:)([^"]+)(")/;
const miseToolRegex = /("github:google\/google-java-format" = ")([^"]+)(")/;

const currentVersion = getPinnedVersion();
$.logLight(
  "Found google-java-format version in build.gradle.kts:",
  currentVersion,
);

$.logStep("Getting latest google-java-format version...");
const latestRelease = await getLatestRelease();
if (
  semver.greaterOrEqual(
    semver.parse(currentVersion),
    semver.parse(latestRelease.version),
  )
) {
  $.log("No new update found. Exiting.");
  Deno.exit(0);
}

$.log(`Found new version: ${latestRelease.version}`);
if (!hasRequiredAssets(latestRelease)) {
  $.log(
    "Not all native CLI assets are attached to the GitHub release yet. Exiting.",
  );
  Deno.exit(0);
}
if (!await isOnMavenCentral(latestRelease.version)) {
  $.log("Artifact is not published on Maven Central yet. Exiting.");
  Deno.exit(0);
}

$.logStep("Updating google-java-format version...");
const isPatchBump = isSameMinor(currentVersion, latestRelease.version);
updateVersion(latestRelease.version);
await $`mise lock`.cwd(rootDir);

$.logStep("Running checks (mise run verify)...");
const checks = await runChecks();
const summary =
  `Updated google-java-format ${currentVersion} -> ${latestRelease.version} (${
    isPatchBump ? "patch" : "minor"
  }).`;
if (!checks.passed) {
  $.log(checks.output);
  $.logError("Error", `${summary} Checks failed.`);
  Deno.exit(1);
}
$.log(`${summary} Checks passed.`);

interface GitHubRelease {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  assets: { name: string }[];
}

interface ParsedRelease {
  version: string;
  assets: string[];
}

function getPinnedVersion(): string {
  const text = rootDir.join("build.gradle.kts").readTextSync();
  const match = text.match(gradleDepRegex);
  if (match == null) {
    throw new Error(
      "Could not find google-java-format version in build.gradle.kts.",
    );
  }
  return match[2];
}

async function getLatestRelease(): Promise<ParsedRelease> {
  const token = Deno.env.get("GITHUB_TOKEN");
  const releases: GitHubRelease[] = await $.request(
    "https://api.github.com/repos/google/google-java-format/releases?per_page=100",
  )
    .header("accept", "application/vnd.github+json")
    .header(token ? { authorization: `Bearer ${token}` } : {})
    .json();
  const parsed = releases
    .filter((r) => !r.draft && !r.prerelease)
    .map((r) => {
      const version = r.tag_name.match(/^v([0-9]+\.[0-9]+\.[0-9]+)$/)?.[1];
      return version == null
        ? undefined
        : { version, assets: r.assets.map((a) => a.name) };
    })
    .filter((r): r is ParsedRelease => r != null);
  parsed.sort((a, b) =>
    semver.compare(semver.parse(a.version), semver.parse(b.version))
  );
  const latest = parsed.at(-1);
  if (latest == null) {
    throw new Error("Could not find a google-java-format release.");
  }
  $.logLight("Latest google-java-format release:", latest.version);
  return latest;
}

function hasRequiredAssets(release: ParsedRelease): boolean {
  const expected = [
    `google-java-format-${release.version}.jar`,
    "google-java-format_darwin-arm64",
    "google-java-format_linux-arm64",
    "google-java-format_linux-x86-64",
    "google-java-format_windows-x86-64.exe",
  ];
  return expected.every((name) => release.assets.includes(name));
}

async function isOnMavenCentral(version: string): Promise<boolean> {
  const url =
    `https://repo1.maven.org/maven2/com/google/googlejavaformat/google-java-format/${version}/google-java-format-${version}.pom`;
  const response = await fetch(url, { method: "HEAD" });
  return response.ok;
}

function updateVersion(to: string) {
  const gradlePath = rootDir.join("build.gradle.kts");
  const gradleText = gradlePath.readTextSync();
  if (!gradleDepRegex.test(gradleText)) {
    throw new Error(
      "Could not find google-java-format dependency in build.gradle.kts.",
    );
  }
  gradlePath.writeTextSync(gradleText.replace(gradleDepRegex, `$1${to}$3`));

  const misePath = rootDir.join("mise.toml");
  const miseText = misePath.readTextSync();
  if (!miseToolRegex.test(miseText)) {
    throw new Error("Could not find google-java-format tool in mise.toml.");
  }
  misePath.writeTextSync(miseText.replace(miseToolRegex, `$1${to}$3`));
}

async function runChecks(): Promise<{ passed: boolean; output: string }> {
  const result = await $`mise run verify`
    .cwd(rootDir)
    .stdout("inheritPiped")
    .stderr("inheritPiped")
    .captureCombined()
    .noThrow();
  return {
    passed: result.code === 0,
    output: result.combined,
  };
}

function isSameMinor(a: string, b: string): boolean {
  const aVersion = semver.parse(a);
  const bVersion = semver.parse(b);
  return aVersion.major === bVersion.major && aVersion.minor === bVersion.minor;
}
