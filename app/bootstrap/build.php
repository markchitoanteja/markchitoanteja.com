<?php
declare(strict_types=1);

function loadBuildManifest(): array
{
  $manifestPath = APP_ROOT . '/config/build-manifest.json';

  if (!is_file($manifestPath) || !is_readable($manifestPath)) {
    throw new RuntimeException('The application build manifest is unavailable.');
  }

  $manifest = json_decode(
    (string) file_get_contents($manifestPath),
    true,
    512,
    JSON_THROW_ON_ERROR
  );

  if (!is_array($manifest)) {
    throw new RuntimeException('The application build manifest is invalid.');
  }

  $application = $manifest['application'] ?? null;
  $version = $manifest['version'] ?? null;
  $build = $manifest['build'] ?? null;
  $buildId = $manifest['build_id'] ?? null;
  $builtAt = $manifest['built_at'] ?? null;
  $totalBuilds = $manifest['total_builds'] ?? null;
  $history = $manifest['history'] ?? null;
  $lastModifiedFile = $manifest['last_modified_file'] ?? null;
  $invalidLastModifiedFile = $lastModifiedFile !== null && (
    !is_string($lastModifiedFile) ||
    str_contains($lastModifiedFile, '..') ||
    str_starts_with($lastModifiedFile, '/') ||
    str_contains($lastModifiedFile, '\\')
  );

  if (
    $application !== 'MARKOS' ||
    !is_string($version) ||
    !preg_match('/^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/', $version) ||
    !is_int($build) ||
    $build < 1 ||
    !is_string($buildId) ||
    $buildId !== sprintf('MARKOS-%s+%04d', $version, $build) ||
    !is_string($builtAt) ||
    !is_int($totalBuilds) ||
    $totalBuilds < 1 ||
    !is_array($history) ||
    $totalBuilds !== count($history) ||
    !is_array($manifest['latest_files'] ?? null) ||
    !is_array($manifest['latest_categories'] ?? null) ||
    !is_string($manifest['build_reason'] ?? null) ||
    $invalidLastModifiedFile
  ) {
    throw new RuntimeException('The application build manifest is invalid.');
  }

  new DateTimeImmutable($builtAt);

  return $manifest;
}

$applicationBuildManifest = loadBuildManifest();

define('APP_BUILD_MANIFEST', $applicationBuildManifest);
define('APP_VERSION', $applicationBuildManifest['version']);
define('BUILD_NUMBER', $applicationBuildManifest['build']);
define('BUILD_ID', $applicationBuildManifest['build_id']);

function buildVersionLabel(): string
{
  return sprintf(
    '%s v%s+BUILD.%04d',
    APP_BUILD_MANIFEST['application'],
    APP_VERSION,
    BUILD_NUMBER
  );
}

function buildAssetFingerprint(string $relativePath): string
{
  $relativePath = trim(str_replace('\\', '/', $relativePath), '/');

  if (
    $relativePath === '' ||
    str_contains($relativePath, '..') ||
    !preg_match('/^assets\/(?:css|js)\/[A-Za-z0-9._\/-]+\.(?:css|js)$/', $relativePath)
  ) {
    throw new InvalidArgumentException('Unsupported public asset path.');
  }

  $publicRoot = realpath(PUBLIC_PATH);
  $assetPath = realpath(
    PUBLIC_PATH . DIRECTORY_SEPARATOR .
    str_replace('/', DIRECTORY_SEPARATOR, $relativePath)
  );

  if (
    $publicRoot === false ||
    $assetPath === false ||
    !is_file($assetPath) ||
    !str_starts_with(
      $assetPath,
      $publicRoot . DIRECTORY_SEPARATOR
    )
  ) {
    throw new RuntimeException('A public asset required for versioning is unavailable.');
  }

  $files = [$assetPath];

  if ($relativePath === 'assets/css/style.css') {
    $cssRoot = realpath(ASSETS_PATH . '/css');

    if ($cssRoot === false) {
      throw new RuntimeException('The public stylesheet directory is unavailable.');
    }

    $iterator = new RecursiveIteratorIterator(
      new RecursiveDirectoryIterator(
        $cssRoot,
        FilesystemIterator::SKIP_DOTS
      )
    );

    foreach ($iterator as $file) {
      if (
        $file->isFile() &&
        strtolower($file->getExtension()) === 'css'
      ) {
        $files[] = $file->getPathname();
      }
    }

    $bundlePath = ASSETS_PATH . '/css/style-bundle.php';

    if (!is_file($bundlePath)) {
      throw new RuntimeException('The public stylesheet bundle is unavailable.');
    }

    $files[] = $bundlePath;
  }

  $components = [];
  $files = array_values(array_unique($files));
  sort($files, SORT_STRING);

  foreach ($files as $filePath) {
    $fileHash = hash_file('sha256', $filePath);

    if ($fileHash === false) {
      throw new RuntimeException('Unable to fingerprint a public asset.');
    }

    $components[] = str_replace(
      '\\',
      '/',
      substr($filePath, strlen($publicRoot) + 1)
    ) . ':' . $fileHash;
  }

  return substr(hash('sha256', implode("\n", $components)), 0, 16);
}

function publicAssetVersionMap(): array
{
  static $versions;

  if (is_array($versions)) {
    return $versions;
  }

  $versions = [];
  $assetRoot = realpath(ASSETS_PATH);

  if ($assetRoot === false) {
    throw new RuntimeException('The public assets directory is unavailable.');
  }

  $iterator = new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator(
      $assetRoot,
      FilesystemIterator::SKIP_DOTS
    )
  );

  foreach ($iterator as $file) {
    if (
      !$file->isFile() ||
      !in_array(strtolower($file->getExtension()), ['css', 'js'], true)
    ) {
      continue;
    }

    $relativePath = 'assets/' . str_replace(
      '\\',
      '/',
      substr($file->getPathname(), strlen($assetRoot) + 1)
    );
    $versions[$relativePath] = buildAssetFingerprint($relativePath);
  }

  ksort($versions, SORT_STRING);

  return $versions;
}
