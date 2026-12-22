<?php

/**
 * Thematiq branding package import and export.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/theme-as-code/spec.md
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use RuntimeException;

/**
 * Applies a branding package (bundle, fonts, DTCG sources) and writes one.
 *
 * The bundle half is the existing {@see ConfigBundleService}: this class adds
 * what a bare bundle cannot carry. A package is validated whole before
 * anything is written: the DTCG sources are converted, every font file is
 * checked by the existing {@see FontValidator}, and the bundle runs through
 * the bundle's own dry run. Any failure writes nothing.
 *
 * Fonts in the package are added, or replace a font with the same id. Fonts
 * the running server has that the package does not name are left alone.
 *
 * @spec openspec/specs/theme-as-code/spec.md
 * @spec openspec/specs/config-portability/spec.md
 *
 * @SuppressWarnings(PHPMD.CouplingBetweenObjects) - the package is the meeting point of the bundle, fonts and converter.
 */
class BrandingPackageService {

	/**
	 * Constructor.
	 *
	 * @param BrandingPackageReader $reader Reads and writes the package files.
	 * @param ConfigBundleService $bundleService The existing bundle import and export.
	 * @param FontService $fontService Font storage.
	 * @param FontValidator $fontValidator The upload rules for fonts.
	 * @param PackageTokenSourceConverter $tokenSources Converts the DTCG sources into bundle custom sets.
	 */
	public function __construct(
		private readonly BrandingPackageReader $reader,
		private readonly ConfigBundleService $bundleService,
		private readonly FontService $fontService,
		private readonly FontValidator $fontValidator,
		private readonly PackageTokenSourceConverter $tokenSources,
	) {
	}//end __construct()

	/**
	 * Whether a path names a package (a directory or a ZIP) rather than a bare bundle file.
	 *
	 * @param string $path The path given to the import.
	 *
	 * @return bool True for a directory or a ZIP file.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 */
	public function isPackage(string $path): bool {
		if (is_dir($path) === true) {
			return true;
		}

		if (is_file($path) === false || is_readable($path) === false) {
			return false;
		}

		$handle = fopen($path, 'rb');
		if ($handle === false) {
			return false;
		}

		$magic = (string)fread($handle, 4);
		fclose($handle);

		return ($magic === "PK\x03\x04");
	}//end isPackage()

	/**
	 * Export the running configuration as a package directory, fonts included.
	 *
	 * @param string $dir The target directory.
	 *
	 * @return array<int, string> The relative paths written.
	 *
	 * @throws RuntimeException When the directory cannot be written.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 */
	public function export(string $dir): array {
		$bundle = $this->bundleService->export();
		$fonts = [];
		foreach (array_keys($this->fontService->getManifest()) as $id) {
			$bytes = $this->fontService->readFontBytes(id: (string)$id);
			if ($bytes !== null) {
				$fonts[(string)$id] = $bytes;
			}
		}

		$bundle['customFonts']['binariesIncluded'] = true;
		$bundle['customFonts']['note'] = 'Font files are in the fonts/ directory of this package.';

		return $this->reader->write(dir: $dir, content: new PackageContent(bundle: $bundle, fonts: $fonts));
	}//end export()

	/**
	 * Validate a package and, unless `$dryRun`, apply it.
	 *
	 * @param string $path The package directory or ZIP.
	 * @param bool $dryRun When true, validate only.
	 *
	 * @return array<string, mixed> `{valid, dryRun, applied, sections?, errors?, revision, hash}`.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 * @spec openspec/specs/config-portability/spec.md
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - mirrors ConfigBundleService::import(), the occ --dry-run switch.
	 */
	public function import(string $path, bool $dryRun = false): array {
		try {
			$package = $this->reader->read(path: $path);
		} catch (RuntimeException $e) {
			return $this->invalid(errors: [['section' => 'package', 'message' => $e->getMessage()]], dryRun: $dryRun);
		}

		return $this->outcome(prepared: $this->prepare(package: $package), dryRun: $dryRun);
	}//end import()

	/**
	 * Convert a read package into its bundle and fonts and dry-run the bundle import.
	 *
	 * @param array<string, mixed> $package The package as the reader returns it.
	 *
	 * @return array<string, mixed> `{package, bundle, fonts, check, errors}`: the package, its converted bundle,
	 *     the fonts to store, the dry-run result and every error found.
	 */
	private function prepare(array $package): array {
		$errors = [];
		$bundle = $this->tokenSources->intoBundle(package: $package, errors: $errors);
		$fonts = $this->validateFonts(source: ['bundle' => $bundle, 'files' => $package['fonts']], errors: $errors);

		$check = $this->bundleService->import(bundle: $bundle, dryRun: true);
		if ($check['valid'] === false) {
			$errors = array_merge($errors, $check['errors']);
		}

		return ['package' => $package, 'bundle' => $bundle, 'fonts' => $fonts, 'check' => $check, 'errors' => $errors];
	}//end prepare()

	/**
	 * Refuse a prepared package with errors, or apply it (unless `$dryRun`) and describe the result.
	 *
	 * @param array<string, mixed> $prepared The output of prepare().
	 * @param bool $dryRun When true, apply nothing.
	 *
	 * @return array<string, mixed> The import result.
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - carries import()'s occ --dry-run switch.
	 */
	private function outcome(array $prepared, bool $dryRun): array {
		if ($prepared['errors'] !== []) {
			return $this->invalidPackage(prepared: $prepared, dryRun: $dryRun);
		}

		if ($dryRun === false) {
			$this->bundleService->import(bundle: $prepared['bundle'], dryRun: false);
			$this->applyFonts(fonts: $prepared['fonts']);
		}

		return $this->applied(prepared: $prepared, dryRun: $dryRun);
	}//end outcome()

	/**
	 * The result of a valid import: the bundle's sections plus the custom fonts.
	 *
	 * @param array<string, mixed> $prepared The output of prepare().
	 * @param bool $dryRun Whether the import was a dry run.
	 *
	 * @return array<string, mixed> `{valid, dryRun, applied, sections, revision, hash}`.
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - carries import()'s occ --dry-run switch.
	 */
	private function applied(array $prepared, bool $dryRun): array {
		$sections = ($prepared['check']['sections'] ?? []);
		$sections['customFonts'] = $this->fontsSection(fonts: $prepared['fonts'], dryRun: $dryRun);

		return [
			'valid' => true,
			'dryRun' => $dryRun,
			'applied' => ($dryRun === false),
			'sections' => $sections,
			'revision' => $prepared['package']['revision'],
			'hash' => $prepared['package']['hash'],
		];
	}//end applied()

	/**
	 * The `customFonts` section of an import result.
	 *
	 * @param array<string, mixed> $fonts The package's fonts, keyed by id.
	 * @param bool $dryRun Whether the import was a dry run.
	 *
	 * @return array{applied: bool, binariesIncluded: true, count: int, ids: list<string>} The section.
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - carries import()'s occ --dry-run switch.
	 */
	private function fontsSection(array $fonts, bool $dryRun): array {
		return [
			'applied' => ($dryRun === false),
			'binariesIncluded' => true,
			'count' => count($fonts),
			'ids' => array_keys($fonts),
		];
	}//end fontsSection()

	/**
	 * The bundle of a package as it would be applied, with its DTCG sources converted.
	 *
	 * @param string $path The package directory or ZIP.
	 *
	 * @return array<string, mixed> The bundle.
	 *
	 * @throws RuntimeException When the package cannot be read.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 */
	public function readBundle(string $path): array {
		$errors = [];

		return $this->tokenSources->intoBundle(package: $this->reader->read(path: $path), errors: $errors);
	}//end readBundle()

	/**
	 * Check every `customFonts` entry against its file in the package.
	 *
	 * @param array{bundle: array<string, mixed>, files: array<string, string>} $source The bundle and the font
	 *     bytes keyed by id.
	 * @param array<int, array<string, mixed>> $errors Accumulator.
	 *
	 * @return array<string, array{name: string, role: string, bytes: string}> The fonts to store, keyed by id.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function validateFonts(array $source, array &$errors): array {
		$manifest = ($source['bundle']['customFonts']['manifest'] ?? []);
		if (is_array($manifest) === false) {
			return [];
		}

		$fonts = [];
		foreach ($manifest as $id => $meta) {
			$font = $this->validateFont(entry: ['id' => (string)$id, 'meta' => $meta, 'bytes' => ($source['files'][(string)$id] ?? null)], errors: $errors);
			if ($font !== null) {
				$fonts[(string)$id] = $font;
			}
		}

		$this->checkFontCount(fonts: $fonts, errors: $errors);

		return $fonts;
	}//end validateFonts()

	/**
	 * Refuse a package whose fonts, with those already on the server, exceed the cap.
	 *
	 * @param array<string, array{name: string, role: string, bytes: string}> $fonts The fonts the package brings.
	 * @param array<int, array<string, mixed>> $errors Accumulator.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function checkFontCount(array $fonts, array &$errors): void {
		$kept = array_diff(array_keys($this->fontService->getManifest()), array_keys($fonts));
		if ((count($kept) + count($fonts)) > FontValidator::MAX_FONTS) {
			$errors[] = ['section' => 'customFonts', 'message' => 'The package would take the server over ' . FontValidator::MAX_FONTS . ' fonts.'];
		}
	}//end checkFontCount()

	/**
	 * Check one font entry and its file.
	 *
	 * @param array{id: string, meta: mixed, bytes: string|null} $entry The font id, its manifest entry and
	 *     the file (null when the package lacks it).
	 * @param array<int, array<string, mixed>> $errors Accumulator.
	 *
	 * @return array{name: string, role: string, bytes: string}|null The font, or null on failure.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function validateFont(array $entry, array &$errors): ?array {
		if ($entry['bytes'] === null) {
			$errors[] = ['section' => 'customFonts', 'id' => $entry['id'], 'message' => 'Missing font file fonts/' . $entry['id'] . '.woff2.'];

			return null;
		}

		$font = $this->fontFields(meta: $entry['meta'], bytes: $entry['bytes']);
		$message = $this->fontProblem(id: $entry['id'], font: $font);
		if ($message !== null) {
			$errors[] = ['section' => 'customFonts', 'id' => $entry['id'], 'message' => $message];

			return null;
		}

		return $font;
	}//end validateFont()

	/**
	 * One package font as name, role and bytes; metadata that is not an object reads as empty.
	 *
	 * @param mixed $meta The font's metadata from the manifest.
	 * @param string $bytes The font file.
	 *
	 * @return array{name: string, role: string, bytes: string} The font.
	 */
	private function fontFields($meta, string $bytes): array {
		if (is_array($meta) === false) {
			$meta = [];
		}

		return ['name' => (string)($meta['name'] ?? ''), 'role' => (string)($meta['role'] ?? ''), 'bytes' => $bytes];
	}//end fontFields()

	/**
	 * What is wrong with one package font, if anything: its name, role, bytes or size,
	 * or an id that does not match its name.
	 *
	 * @param string $id The font id.
	 * @param array{name: string, role: string, bytes: string} $font The font.
	 *
	 * @return string|null The error message, or null when the font is valid.
	 */
	private function fontProblem(string $id, array $font): ?string {
		try {
			$this->fontValidator->validateDisplayName(name: $font['name']);
			$this->fontValidator->validateRole(role: $font['role']);
			$this->fontValidator->validateMagicBytes(bytes: $font['bytes']);
			$this->fontValidator->validateSize(size: strlen($font['bytes']));
		} catch (RuntimeException $e) {
			return 'fonts/' . $id . '.woff2: ' . $e->getMessage();
		}

		if (FontService::ID_PREFIX . $this->fontService->slugify(name: $font['name']) !== $id) {
			return 'The font id ' . $id . ' does not match its name "' . $font['name'] . '".';
		}

		return null;
	}//end fontProblem()

	/**
	 * Store the package fonts, replacing a font with the same id.
	 *
	 * @param array<string, array{name: string, role: string, bytes: string}> $fonts The validated fonts.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function applyFonts(array $fonts): void {
		foreach ($fonts as $id => $font) {
			if ($this->fontService->getEntry(id: $id) !== null) {
				$this->fontService->delete(id: $id);
			}

			$this->fontService->store(
				displayName: $font['name'],
				role: $font['role'],
				bytes: $font['bytes'],
				reportedSize: strlen($font['bytes'])
			);
		}
	}//end applyFonts()

	/**
	 * The result of a refused package.
	 *
	 * @param array<int, array<string, mixed>> $errors The errors.
	 * @param bool $dryRun Whether this was a dry run.
	 *
	 * @return array<string, mixed> The result.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 */
	private function invalid(array $errors, bool $dryRun): array {
		return [
			'valid' => false,
			'dryRun' => $dryRun,
			'applied' => false,
			'errors' => $errors,
			'revision' => null,
			'hash' => null,
		];
	}//end invalid()

	/**
	 * The result of a refused package that could be read: it names the package's revision and hash.
	 *
	 * @param array<string, mixed> $prepared The prepared package, with its errors and the read package.
	 * @param bool $dryRun Whether this was a dry run.
	 *
	 * @return array<string, mixed> The result.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 */
	private function invalidPackage(array $prepared, bool $dryRun): array {
		$package = $prepared['package'];
		return array_merge(
			$this->invalid(errors: $prepared['errors'], dryRun: $dryRun),
			['revision' => ($package['revision'] ?? null), 'hash' => ($package['hash'] ?? null)]
		);
	}//end invalidPackage()
}//end class
