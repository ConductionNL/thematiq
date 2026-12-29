<?php

/**
 * NL Design Custom Token Set Controller.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Controller
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 * @spec openspec/specs/custom-token-sets/spec.md
 * @spec openspec/specs/custom-token-sets/spec.md
 * @spec openspec/specs/custom-token-sets/spec.md
 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Service\BrandDocument;
use OCA\Thematiq\Service\BrandSelection;
use OCA\Thematiq\Service\CustomSetRecords;
use OCA\Thematiq\Service\CustomSetSources;
use OCA\Thematiq\Service\CustomSetUploadPipeline;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\MultiBrandImportService;
use OCA\Thematiq\Service\NewCustomTokenSet;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\DataDownloadResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use RuntimeException;

/**
 * Admin-only controller for the custom token set upload lifecycle.
 *
 * Every method is restricted to delegated theming admins via
 * AuthorizedAdminSetting and CSRF-protected (no NoCSRFRequired). The upload
 * output is CSS served to every user, so the validation pipeline is strict and
 * the served file is always re-serialised from parsed declarations.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
 *
 * @SuppressWarnings(PHPMD.ExcessiveClassComplexity) - one endpoint family (import, list, export, delete) for one resource; the branches
 *   are the order the validation has to run in, and splitting them across classes would spread that order out rather than simplify it.
 * @SuppressWarnings(PHPMD.CouplingBetweenObjects) - importing a theme genuinely needs all of them: convert, validate, parse, store, audit,
 *   and — when the deleted set was the active one — undo what it pushed into core theming. Each is called here; none is passed through.
 * @SuppressWarnings(PHPMD.TooManyMethods) - one method per route of the same endpoint family plus its validation steps, in the order
 *   above; splitting the routes over two controllers would split that one lifecycle.
 */
class CustomTokenSetController extends Controller {
	use ErrorStatusTrait;

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request object.
	 * @param CustomSetUploadPipeline $pipeline The custom set service, the validator, the CSS parser and the converter.
	 * @param CustomSetRecords $records The translator, the audit trail, the config and core theming.
	 * @param CustomSetSources $sources The design systems, the branding capture and the multi-brand import.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly CustomSetUploadPipeline $pipeline,
		private readonly CustomSetRecords $records,
		private readonly CustomSetSources $sources,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * Import a design-system theme (or a finished token set) as a custom set.
	 *
	 * Accepts a `name` plus EITHER a multipart `file` or a `content` paste —
	 * identical from the read onward, because a theme usually arrives as text
	 * in a clipboard, not as a file on disk. The content is CONVERTED first
	 * (`TokenSetConverterService`, which detects which of the four accepted
	 * shapes it is from the content itself, never from the file name), and the
	 * converter's emitted CSS is then put through the existing validator and
	 * stored as `css/tokens/custom-{slug}.css`.
	 *
	 * Conversion runs BEFORE validation, never instead of it: the validator is
	 * still the last gate on the bytes that get written.
	 *
	 * THE CONVERTER IS WIRED IN UNCONDITIONALLY, ON PURPOSE, AND IS NOT
	 * FINISHED. There is no feature flag and no bypass, because the path it
	 * replaces was strictly worse: it accepted only pre-baked `--nldesign-*`
	 * CSS, so every other shape a design system publishes — a W3C Design Tokens
	 * document, a Style Dictionary `tokens.json`, a built theme stylesheet — was
	 * simply refused. The converter accepts all four and is already better than
	 * what was here before, which is why it ships now rather than behind a flag
	 * nobody would turn on.
	 *
	 * What is NOT yet done, and is tracked in
	 * `openspec/changes/nlds-theme-converter`: the parity tests between this
	 * runtime and its JS mirror, the paste box, the report rendering in the
	 * admin panel, and regenerating the shipped sets. Until those land, expect
	 * conversions to need review — the emitted file is validated, so nothing
	 * unsafe is written, but "it stored something" is not yet "it stored the
	 * right thing".
	 *
	 * @return JSONResponse `{ id, imported, skipped, warnings, report, counts, inputKind }` or an error.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function upload(): JSONResponse {
		$input = $this->namedInput();
		if ($input instanceof JSONResponse) {
			return $input;
		}

		// One source, several brands: listed first, stored on the admin's choice.
		$brands = ($this->sources->multiBrand?->brands(content: $input['read']['content']) ?? []);
		if ($brands !== []) {
			return $this->uploadBrands(input: $input, brands: $brands);
		}

		return $this->storeUploaded(input: $input);
	}//end upload()

	/**
	 * The set's name, its slug and the uploaded content, or the refusal of a missing name, a name without a letter or digit, or no usable input.
	 *
	 * @return array{name: string, slug: string, read: array{content: string, sourceName: string|null}}|JSONResponse The input, or the error.
	 */
	private function namedInput(): array|JSONResponse {
		$name = trim((string)($this->request->getParam('name', '')));
		if ($name === '') {
			return new JSONResponse(['error' => $this->records->l->t('A token set name is required.')], 400);
		}

		$slug = $this->pipeline->service->slugify(name: $name);
		if ($slug === '') {
			return new JSONResponse(['error' => $this->records->l->t('A token set name must contain at least one letter or digit.')], 422);
		}

		$read = $this->readInput();
		if ($read instanceof JSONResponse) {
			return $read;
		}

		return ['name' => $name, 'slug' => $slug, 'read' => $read];
	}//end namedInput()

	/**
	 * Store a single-brand upload: a token set as it is, or an unknown document through the converter.
	 *
	 * @param array{name: string, slug: string, read: array{content: string, sourceName: string|null}} $input The input from namedInput().
	 *
	 * @return JSONResponse The stored set, or the error.
	 */
	private function storeUploaded(array $input): JSONResponse {
		// ALREADY A TOKEN SET — store it without converting it.
		//
		// The token editor's "save as a new theme" serialises the active set and
		// the admin's overrides straight into the `css/tokens/*.css` shape, so
		// there is nothing to convert. Running it through the converter anyway
		// was actively wrong: the converter's job is to make an incomplete NLDS
		// document whole, and it does that by filling every unmapped target from
		// the mapping table's fallbacks. An admin who changed one colour got a
		// theme carrying 121 component tokens of Rijkshuisstijl defaults they
		// never chose.
		//
		// A file an admin picks off disk is an unknown document and goes through
		// the converter — unless Thematiq exported it. "Export as token set"
		// marks its file with the design system it was taken from, and that
		// file is a token set already: converting it filled every token the set
		// left out with nldesign fallbacks, so an exported theme came back as a
		// different one.
		$exported = $this->exportedDesignSystem(content: $input['read']['content']);
		if ($this->request->getParam('raw', false) === true || $exported !== null) {
			return $this->storeRaw(input: $input, designSystem: $exported);
		}

		return $this->storeConverted(input: $input);
	}//end storeUploaded()

	/**
	 * A multi-brand upload: without `brands` the brands are listed and nothing is stored;
	 * with `brands` the chosen ones are stored together, or none.
	 *
	 * @param array{name: string, slug: string, read: array{content: string, sourceName: string|null}} $input The source's display
	 *     name and the payload from readInput().
	 * @param array<int, array<string, mixed>> $brands The brands the source holds.
	 *
	 * @return JSONResponse `{multiBrand, stored, brands}` or `{multiBrand, stored, sourceId, sets}`, or an error naming the brand.
	 *
	 * @spec openspec/specs/multi-brand-token-sources/spec.md#requirement-a-brand-is-a-custom-token-set-linked-to-its-source
	 */
	private function uploadBrands(array $input, array $brands): JSONResponse {
		$chosen = $this->request->getParam('brands', null);
		$importer = $this->sources->multiBrand;
		if ($chosen === null || $importer === null) {
			return new JSONResponse(['multiBrand' => true, 'stored' => false, 'brands' => $brands]);
		}

		$document = new BrandDocument(content: $input['read']['content'], fileName: $input['read']['sourceName']);
		$selection = new BrandSelection(document: $document, keys: (array)$chosen);

		return $this->importBrands(importer: $importer, request: ['name' => $input['name'], 'selection' => $selection]);
	}//end uploadBrands()

	/**
	 * Import the chosen brands of a multi-brand source.
	 *
	 * @param MultiBrandImportService $importer Lists and imports the brands of a multi-brand source.
	 * @param array{name: string, selection: BrandSelection} $request The source's display name and the brands chosen.
	 *
	 * @return JSONResponse The stored sets, or an error naming the brand.
	 *
	 * @spec openspec/specs/multi-brand-token-sources/spec.md#requirement-a-brand-is-a-custom-token-set-linked-to-its-source
	 */
	private function importBrands(MultiBrandImportService $importer, array $request): JSONResponse {
		try {
			$result = $importer->import(sourceName: $request['name'], selection: $request['selection']);
		} catch (RuntimeException $e) {
			$code = 422;
			if (in_array($e->getCode(), [404, 409], true) === true) {
				$code = $e->getCode();
			}

			return new JSONResponse(['error' => $e->getMessage()], $code);
		}

		return new JSONResponse(['multiBrand' => true, 'stored' => true] + $result);
	}//end importBrands()

	/**
	 * The design system a file exported by Thematiq says it was taken from.
	 *
	 * `js/playground.js` `exportCss()` writes the marker as a comment of its
	 * own, so the exported file stays a plain token set that any other reader
	 * can take as it is.
	 *
	 * @param string $content The uploaded document.
	 *
	 * @return string|null The design system id, or null for a file without the marker.
	 *
	 * @spec openspec/specs/token-import-export/spec.md#requirement-token-set-round-trip
	 */
	private function exportedDesignSystem(string $content): ?string {
		if (preg_match('/\/\*\s*thematiq-token-set:\s*design-system=([a-z0-9-]+)\s*\*\//', $content, $match) !== 1) {
			return null;
		}

		return $match[1];
	}//end exportedDesignSystem()

	/**
	 * Store a token set that arrived already in the `css/tokens/*.css` shape.
	 *
	 * @param array{name: string, slug: string, read: array{content: string, sourceName: string|null}} $input The input from namedInput(), as sent;
	 *     only its validated declarations are stored.
	 * @param string|null $designSystem The design system the file itself names, which outranks the request's claim.
	 *
	 * @return JSONResponse The persisted set, or the validator's error.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function storeRaw(array $input, ?string $designSystem = null): JSONResponse {
		$name = $input['name'];
		$slug = $input['slug'];
		$content = $input['read']['content'];
		$parsed = $this->mapFromCss(content: $content, slug: $slug);
		if ($parsed instanceof JSONResponse) {
			return $parsed;
		}

		// No `css` key: persist() then writes the accepted declarations
		// re-serialised, as a bundle import does, never the bytes as sent.
		// The selector guard and the parser strip comments without regard to
		// strings, while a browser does not treat a `/*` inside `url('…')` as
		// one, so a crafted file could hide a whole rule between two :root
		// declarations and still validate.

		$claimed = $this->claimedDesignSystem(designSystem: $designSystem);
		if ($claimed !== null) {
			$parsed['designSystem'] = $claimed;
		}

		return $this->withCapturedTheming(response: $this->persist(name: $name, parsed: $parsed));
	}//end storeRaw()

	/**
	 * The design system the editor was looking at when it serialised the set, when it is a shipped one.
	 *
	 * Allow-listed against the shipped manifest rather than taken on trust: it decides which
	 * stylesheet layers every page load emits.
	 *
	 * @param string|null $designSystem The design system the file itself names, which outranks the request's claim.
	 *
	 * @return string|null The design system, or null to store none.
	 */
	private function claimedDesignSystem(?string $designSystem): ?string {
		$claimed = ($designSystem ?? trim((string)$this->request->getParam('designSystem', '')));
		if ($claimed !== '' && isset($this->sources->designSystems->getDesignSystems()[$claimed]) === true) {
			return $claimed;
		}

		return null;
	}//end claimedDesignSystem()

	/**
	 * The response of a stored set, with the Nextcloud branding that was on when it was saved.
	 *
	 * A theme saved from the editor keeps the branding (colours, background, logos, favicon) so
	 * applying it later brings that back too. Only once the set is safely stored: a refused save
	 * must not leave copied images behind.
	 *
	 * @param JSONResponse $response The response of persist().
	 *
	 * @return JSONResponse The response, with `theming` where it was captured.
	 */
	private function withCapturedTheming(JSONResponse $response): JSONResponse {
		if ($this->request->getParam('captureTheming', false) !== true
			|| $this->sources->brandingCapture === null
			|| $response->getStatus() !== 200
		) {
			return $response;
		}

		// The persist() response is always an array; getData() is typed
		// array|object, so say which before indexing it.
		$data = $response->getData();
		if (is_array($data) === true) {
			$data['theming'] = $this->sources->brandingCapture->capture(setId: (string)$data['id']);
			$response->setData($data);
		}

		return $response;
	}//end withCapturedTheming()

	/**
	 * Convert an uploaded design-system document and store the result.
	 *
	 * @param array{name: string, slug: string, read: array{content: string, sourceName: string|null}} $input The input from namedInput().
	 *
	 * @return JSONResponse `{ id, imported, skipped, warnings, report, counts, inputKind }` or an error.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function storeConverted(array $input): JSONResponse {
		$name = $input['name'];
		$slug = $input['slug'];
		$read = $input['read'];
		$converted = $this->convertUpload(upload: $read + ['name' => $name, 'slug' => $slug]);
		if ($converted instanceof JSONResponse) {
			return $converted;
		}

		$parsed = $this->parsedUpload(converted: $converted, slug: $slug);
		if ($parsed instanceof JSONResponse) {
			return $parsed;
		}

		return $this->persist(name: $name, parsed: $parsed);
	}//end storeConverted()

	/**
	 * Validate the emitted file and add what the conversion and the dark values brought.
	 *
	 * @param array<string, mixed> $converted The converter result.
	 * @param string $slug The slug derived from the name.
	 *
	 * @return array<string, mixed>|JSONResponse The validated upload, or the refusal.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function parsedUpload(array $converted, string $slug): array|JSONResponse {
		// The validator sees the EMITTED file, which is the thing being stored.
		$parsed = $this->mapFromCss(content: $converted['css'], slug: $slug);
		if ($parsed instanceof JSONResponse) {
			return $parsed;
		}

		return $this->withDarkPins(
			parsed: $this->withDiagnostics(parsed: $this->withConversion(parsed: $parsed, converted: $converted), converted: $converted),
			dark: ['declarations' => ($converted['darkDeclarations'] ?? []), 'slug' => $slug]
		);
	}//end parsedUpload()

	/**
	 * Run the converter on an upload, refusing a document that yields nothing.
	 *
	 * @param array{content: string, sourceName: string|null, name: string, slug: string} $upload The payload, name and slug.
	 *
	 * @return array<string, mixed>|JSONResponse The converter result, or the error response.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function convertUpload(array $upload): array|JSONResponse {
		try {
			$converted = $this->callConverter(upload: $upload);
		} catch (RuntimeException $e) {
			return new JSONResponse(['error' => $e->getMessage()], $this->errorStatus(exception: $e, fallback: 422));
		}

		// What the ADMIN'S DOCUMENT yielded, reported by the converter from the
		// end of its input parse — not the size of the emitted file. The
		// converter fills every unmapped target from the mapping table's
		// fallbacks, so the emitted file is always the complete semantic layer
		// and says nothing about what was uploaded.
		if ((int)($converted['imported'] ?? 0) === 0) {
			return $this->nothingImported(converted: $converted);
		}

		return $converted;
	}//end convertUpload()

	/**
	 * Run the converter on an upload.
	 *
	 * @param array{content: string, sourceName: string|null, name: string, slug: string} $upload The payload, name and slug.
	 *
	 * @return array<string, mixed> The converter result.
	 *
	 * @throws RuntimeException When the document cannot be converted.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function callConverter(array $upload): array {
		return $this->pipeline->converter->convert(
			content: $upload['content'],
			slug: $upload['slug'],
			displayName: $upload['name'],
			options: [
				'sourceName' => $upload['sourceName'],
				// An extracted logo lands under the SET's id, not the bare
				// slug, so an uploaded theme named "Amsterdam" can never
				// overwrite the shipped img/logos/amsterdam.svg.
				'assetName' => CustomTokenSetService::ID_PREFIX . $upload['slug'],
			]
		);
	}//end callConverter()

	/**
	 * The refusal of a document that yields no token: a fixable mistake, so it carries the findings.
	 *
	 * @param array<string, mixed> $converted The converter result.
	 *
	 * @return JSONResponse
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function nothingImported(array $converted): JSONResponse {
		return new JSONResponse(
			[
				'error' => $this->records->l->t(
					'Nothing in this document maps onto a Nextcloud token. The skipped list'
					. ' shows what was found and why each token could not be used.'
				),
				'imported' => 0,
				'skipped' => $this->skippedFrom(report: $converted['report']),
				'errors' => $converted['errors'],
			],
			422
		);
	}//end nothingImported()

	/**
	 * Add what the conversion produced to the validated split.
	 *
	 * What the admin's document yielded, and what of it could not be used, describe the UPLOAD,
	 * so they replace the validator's split, which describes the emitted file.
	 *
	 * @param array<string, mixed> $parsed The validated split of the emitted file.
	 * @param array<string, mixed> $converted The converter result.
	 *
	 * @return array<string, mixed>
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function withConversion(array $parsed, array $converted): array {
		$parsed['imported'] = (int)($converted['imported'] ?? 0);
		$parsed['skipped'] = $this->skippedFrom(report: $converted['report']);
		$parsed['css'] = $converted['css'];
		$parsed['theming'] = ($converted['manifestEntry']['theming'] ?? []);
		$parsed['logoAsset'] = ($converted['logoAsset'] ?? null);
		$parsed['report'] = $converted['report'];
		$parsed['counts'] = $converted['counts'];
		$parsed['inputKind'] = $converted['inputKind'];
		$parsed['reasons'] = $this->pipeline->converter->getReasons();

		return $parsed;
	}//end withConversion()

	/**
	 * Add the declared version and the DTCG-only diagnostics.
	 *
	 * `$deprecated` notices about the SOURCE document and hard mapping errors keep the shape of the
	 * pre-converter upload path, separate from the conversion report.
	 *
	 * @param array<string, mixed> $parsed The upload so far.
	 * @param array<string, mixed> $converted The converter result.
	 *
	 * @return array<string, mixed>
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function withDiagnostics(array $parsed, array $converted): array {
		if (isset($converted['manifestEntry']['upstreamVersion']) === true) {
			$parsed['version'] = $converted['manifestEntry']['upstreamVersion'];
		}

		if (empty($converted['importWarnings']) === false) {
			$parsed['importWarnings'] = $converted['importWarnings'];
		}

		if (empty($converted['errors']) === false) {
			$parsed['errors'] = $converted['errors'];
		}

		return $parsed;
	}//end withDiagnostics()

	/**
	 * Judge the dark values the file brought like the light ones, and keep the accepted ones.
	 *
	 * One that the validator refuses refuses the upload, as a light value does.
	 *
	 * @param array<string, mixed> $parsed The upload so far.
	 * @param array{declarations: array<string, string>, slug: string} $dark The file's dark declarations and the slug.
	 *
	 * @return array<string, mixed>|JSONResponse The upload with its dark pins, or the refusal.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function withDarkPins(array $parsed, array $dark): array|JSONResponse {
		if (empty($dark['declarations']) === true) {
			return $parsed;
		}

		$split = $this->pipeline->validator->validateDeclarations(declarations: $dark['declarations'], slug: $dark['slug']);
		if ($split === null) {
			$error = $this->pipeline->validator->getLastError();

			$message = $this->records->l->t('A dark value in the file is not allowed: %s', [(string)($error['property'] ?? '')]);
			return new JSONResponse(['error' => $message], 422);
		}

		$parsed['darkPins'] = $split['accepted'];

		return $parsed;
	}//end withDarkPins()

	/**
	 * Read the import payload from either the file picker or the paste box.
	 *
	 * Both surfaces enforce the same 512 KB limit, and an empty file picker and
	 * an empty textarea are deliberately the same error: from here on the two
	 * paths are indistinguishable, so they must fail identically too.
	 *
	 * @return array{content: string, sourceName: string|null}|JSONResponse The payload, or the error response.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function readInput() {
		$file = $this->request->getUploadedFile(key: 'file');
		if (empty($file) === false && isset($file['tmp_name']) === true) {
			return $this->readUpload(file: $file);
		}

		return $this->pastedInput();
	}//end readInput()

	/**
	 * The import payload from the paste box.
	 *
	 * @return array{content: string, sourceName: string|null}|JSONResponse The payload, or the error response.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function pastedInput(): array|JSONResponse {
		$pasted = (string)($this->request->getParam('content', ''));
		if (trim($pasted) === '') {
			return new JSONResponse(['error' => $this->records->l->t('Choose a file or paste the contents of a theme file.')], 400);
		}

		if (strlen($pasted) > CustomTokenSetValidator::MAX_SIZE) {
			return new JSONResponse(['error' => $this->records->l->t('Pasted content exceeds the 512 KB size limit.')], 413);
		}

		return [
			'content' => $pasted,
			'sourceName' => $this->pastedSourceName(),
		];
	}//end pastedInput()

	/**
	 * The name the admin gave the pasted source, or null when none was given.
	 *
	 * @return string|null The trimmed name.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function pastedSourceName(): ?string {
		$sourceName = trim((string)($this->request->getParam('sourceName', '')));

		if ($sourceName === '') {
			return null;
		}

		return $sourceName;
	}//end pastedSourceName()

	/**
	 * The import payload from the file picker: the envelope validated, the content read.
	 *
	 * @param array<string, mixed>|null $file The uploaded file array from the request.
	 *
	 * @return array{content: string, sourceName: string|null}|JSONResponse The payload, or the error response.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function readUpload(?array $file) {
		$refusal = $this->uploadRefusal(file: $file);
		if ($refusal !== null) {
			return $refusal;
		}

		$content = file_get_contents($file['tmp_name']);
		if ($content === false) {
			return new JSONResponse(['error' => $this->records->l->t('Could not read the uploaded file.')], 400);
		}

		$fileName = trim((string)($file['name'] ?? ''));
		if ($fileName === '') {
			$fileName = null;
		}

		return ['content' => $content, 'sourceName' => $fileName];
	}//end readUpload()

	/**
	 * The error response for an upload that is missing or too large, or null when it may be read.
	 *
	 * @param array<string, mixed>|null $file The uploaded file array from the request.
	 *
	 * @return JSONResponse|null The refusal.
	 */
	private function uploadRefusal(array|null $file): JSONResponse|null {
		if (empty($file) === true || isset($file['tmp_name']) === false) {
			return new JSONResponse(['error' => $this->records->l->t('No file uploaded.')], 400);
		}

		if (($file['size'] ?? 0) > CustomTokenSetValidator::MAX_SIZE) {
			return new JSONResponse(['error' => $this->records->l->t('File exceeds the 512 KB size limit.')], 413);
		}

		return null;
	}//end uploadRefusal()

	/**
	 * The tokens the conversion could not use, in the `{path, reason}` shape the
	 * admin panel groups by reason.
	 *
	 * Read from the same report the count comes from, so the number and the
	 * breakdown can never disagree with one another.
	 *
	 * @param array<int, array<string, mixed>> $report The conversion report.
	 *
	 * @return array<int, array{path: string, reason: string|null}> The skipped tokens.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function skippedFrom(array $report): array {
		$skipped = [];

		foreach ($report as $entry) {
			if ((string)($entry['action'] ?? '') !== 'skipped') {
				continue;
			}

			$skipped[] = [
				'path' => (string)($entry['source'] ?? ''),
				'reason' => ($entry['reason'] ?? null),
			];
		}

		return $skipped;
	}//end skippedFrom()

	/**
	 * Parse and map a CSS upload into the accepted/skipped split.
	 *
	 * @param string $content The raw CSS upload.
	 * @param string $slug The derived slug (for `--{slug}-*` extras).
	 *
	 * @return array{accepted: array<string, string>, skipped: string[]}|JSONResponse
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function mapFromCss(string $content, string $slug) {
		if ($this->pipeline->validator->hasDisallowedSelector(css: $content) === true) {
			return new JSONResponse(
				['error' => $this->records->l->t('The CSS contains a selector or at-rule other than :root, which is not allowed in a token set.')],
				422
			);
		}

		$declarations = $this->pipeline->cssParser->parseRootBlock(css: $content);
		$split = $this->pipeline->validator->validateDeclarations(declarations: $declarations, slug: $slug);
		if ($split === null) {
			return $this->validationRefusal();
		}

		return $split;
	}//end mapFromCss()

	/**
	 * The error response for the validator's last refusal.
	 *
	 * @return JSONResponse The error, 422 unless the validator named a status.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function validationRefusal(): JSONResponse {
		$error = $this->pipeline->validator->getLastError();

		return new JSONResponse(
			['error' => ($error['message'] ?? $this->records->l->t('The uploaded CSS could not be validated.'))],
			($error['status'] ?? 422)
		);
	}//end validationRefusal()

	/**
	 * Store the accepted declarations and build the upload response.
	 *
	 * The response's `warnings` key is always the WCAG contrast warnings
	 * (pre-existing behaviour, unchanged). A DTCG (JSON) upload additionally
	 * carries `errors` (structured, non-recoverable per-token diagnostics),
	 * `importWarnings` (structured `$deprecated` notices — deliberately not
	 * named `warnings` to avoid colliding with the contrast warnings above)
	 * and `version` (the declared package version, when present). A CSS
	 * upload carries none of those three — `$parsed` simply omits them.
	 *
	 * @param string $name The display name.
	 * @param array<string, mixed> $parsed The validated split (`accepted`, `skipped`), plus — for a
	 *                                     DTCG upload — `errors`, `importWarnings` and `version` (see the description above).
	 *
	 * @return JSONResponse The upload result or a collision/storage error.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 * @spec openspec/specs/custom-token-sets/spec.md
	 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
	 */
	private function persist(string $name, array $parsed): JSONResponse {
		try {
			$result = $this->pipeline->service->store(set: new NewCustomTokenSet(fields: $this->storeArguments(name: $name, parsed: $parsed)));
			if (empty($parsed['darkPins']) === false) {
				$this->pipeline->service->keepDarkValues(id: $result['id'], declarations: $parsed['darkPins']);
			}
		} catch (RuntimeException $e) {
			return new JSONResponse(['error' => $this->persistRefusal(name: $name, exception: $e)], $this->errorStatus(exception: $e, fallback: 500));
		}

		$context = $this->auditContext(parsed: $parsed, stored: ['id' => $result['id'], 'name' => $name]);
		$this->records->auditService->log(action: 'custom_set_uploaded', context: $context);

		return new JSONResponse($this->uploadResponse(parsed: $parsed, result: $result));
	}//end persist()

	/**
	 * The message a refused store answers with: a name collision in the admin's language, anything else as the service said it.
	 *
	 * @param string $name The display name.
	 * @param RuntimeException $exception The refusal of the store.
	 *
	 * @return string The error message.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-slug-collisions-are-rejected
	 */
	private function persistRefusal(string $name, RuntimeException $exception): string {
		if ($exception->getCode() !== 409) {
			return $exception->getMessage();
		}

		return $this->records->l->t('A custom token set named "%s" already exists. Delete or rename it first.', [$name]);
	}//end persistRefusal()

	/**
	 * The named arguments {@see CustomTokenSetService::store()} gets for an upload.
	 *
	 * @param string $name The display name.
	 * @param array<string, mixed> $parsed The validated upload.
	 *
	 * @return array<string, mixed>
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function storeArguments(string $name, array $parsed): array {
		return [
			'displayName' => $name,
			'description' => trim((string)($this->request->getParam('description', ''))),
			'declarations' => $parsed['accepted'],
			'version' => ($parsed['version'] ?? null),
			'importWarnings' => ($parsed['importWarnings'] ?? []),
			// The converter's own file, so its four sections and provenance
			// block are what lands on disk rather than a flat re-serialise.
			'css' => ($parsed['css'] ?? null),
			'theming' => ($parsed['theming'] ?? []),
			'logoAsset' => ($parsed['logoAsset'] ?? null),
			'designSystem' => ($parsed['designSystem'] ?? null),
			'origin' => ['kind' => 'file', 'input' => $this->originInput(kind: (string)($parsed['inputKind'] ?? ''))],
		];
	}//end storeArguments()

	/**
	 * The converter's input kind as the set's origin keeps it: A, B, C or D, anything else as ''.
	 *
	 * @param string $kind The converter's input kind.
	 *
	 * @return string The kept kind.
	 */
	private function originInput(string $kind): string {
		if (in_array($kind, ['A', 'B', 'C', 'D'], true) === true) {
			return $kind;
		}

		return '';
	}//end originInput()

	/**
	 * What the audit log records about an upload.
	 *
	 * @param array<string, mixed> $parsed The validated upload.
	 * @param array{id: string, name: string} $stored The stored set's id and display name.
	 *
	 * @return array<string, mixed>
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
	 */
	private function auditContext(array $parsed, array $stored): array {
		return [
			'id' => $stored['id'],
			'name' => $stored['name'],
			'declarationCount' => (int)($parsed['imported'] ?? 0),
			'contentHash' => $this->servedHash(id: $stored['id']),
		];
	}//end auditContext()

	/**
	 * A short hash of the CSS the stored set serves, for the audit log.
	 *
	 * @param string $id The stored set id.
	 *
	 * @return string|null `sha256:` and 12 hex digits, or null when the set serves nothing.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
	 */
	private function servedHash(string $id): ?string {
		$servedCss = $this->pipeline->service->getRawContent(id: $id);
		if ($servedCss === null) {
			return null;
		}

		return 'sha256:' . substr(hash(algo: 'sha256', data: $servedCss), 0, 12);
	}//end servedHash()

	/**
	 * The upload result: id, yield, contrast warnings and dark values, plus what the upload carried.
	 *
	 * The conversion report says what the theme asked for that Nextcloud will not do, and why;
	 * `reasons` carries the human sentence per code so the panel keeps no copy of the mapping table.
	 *
	 * @param array<string, mixed> $parsed The validated upload.
	 * @param array{id: string, warnings: array<int, array<string, mixed>>} $result The stored set.
	 *
	 * @return array<string, mixed>
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function uploadResponse(array $parsed, array $result): array {
		$response = [
			'id' => $result['id'],
			'imported' => (int)($parsed['imported'] ?? 0),
			'skipped' => ($parsed['skipped'] ?? []),
			'warnings' => $result['warnings'],
			'darkValues' => count(($parsed['darkPins'] ?? [])),
		];

		return $response + $this->carriedFields(parsed: $parsed) + ['selectable' => true];
	}//end uploadResponse()

	/**
	 * What an upload carried beyond its yield: DTCG errors and import warnings, the declared version
	 * (kept even when null) and the conversion report.
	 *
	 * @param array<string, mixed> $parsed The validated upload.
	 *
	 * @return array<string, mixed>
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	private function carriedFields(array $parsed): array {
		$fields = [];
		foreach (['errors', 'importWarnings', 'version', 'report', 'counts', 'inputKind', 'reasons'] as $key) {
			if (isset($parsed[$key]) === true || ($key === 'version' && array_key_exists('version', $parsed) === true)) {
				$fields[$key] = $parsed[$key];
			}
		}

		return $fields;
	}//end carriedFields()

	/**
	 * List stored custom token sets with their metadata and contrast warnings.
	 *
	 * @return JSONResponse The list of custom sets.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function list(): JSONResponse {
		return new JSONResponse(['sets' => $this->pipeline->service->list()]);
	}//end list()

	/**
	 * Export (download) the served CSS of a custom token set.
	 *
	 * @param string $id The custom set id.
	 *
	 * @return DataDownloadResponse|JSONResponse The CSS download or a 404.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function export(string $id) {
		$content = $this->pipeline->service->getRawContent(id: $id);
		if ($content === null) {
			return new JSONResponse(['error' => $this->records->l->t('Token set not found.')], 404);
		}

		return new DataDownloadResponse(
			data: $content,
			filename: $id . '.css',
			contentType: 'text/css'
		);
	}//end export()

	/**
	 * Delete a custom token set (file + manifest), resetting the active set if needed.
	 *
	 * @param string $id The custom set id.
	 *
	 * @return JSONResponse The deletion result.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function delete(string $id): JSONResponse {
		if ($this->pipeline->service->isCustomId(id: $id) === false) {
			return new JSONResponse(['error' => $this->records->l->t('Only custom token sets can be deleted.')], 400);
		}

		$context = $this->deletionContext(id: $id);

		if ($this->pipeline->service->delete(id: $id) === false) {
			return new JSONResponse(['error' => $this->records->l->t('Token set not found.')], 404);
		}

		$this->removeTraces(id: $id, activeReset: $context['activeReset']);
		$this->records->auditService->log(action: 'custom_set_deleted', context: $context);

		return new JSONResponse(['status' => 'ok']);
	}//end delete()

	/**
	 * What the audit entry of a deletion records, read before the set is gone.
	 *
	 * @param string $id The custom set id.
	 *
	 * @return array{id: string, activeReset: bool, themingReset: bool, contentHash: string|null} Whether the set was the
	 *     active one, and the hash of the content it served.
	 */
	private function deletionContext(string $id): array {
		$activeReset = ($this->records->config->getAppValue(AppIdentity::APP_ID, 'token_set', 'nextcloud') === $id);

		return ['id' => $id, 'activeReset' => $activeReset, 'themingReset' => $activeReset, 'contentHash' => $this->servedHash(id: $id)];
	}//end deletionContext()

	/**
	 * Remove what a deleted set left behind.
	 *
	 * The source record of a multi-brand import goes with its last brand, and the
	 * branding it captured, and the images copied for it, go with it; the theming
	 * is put back when the deleted set was the active one.
	 *
	 * @param string $id The deleted set id.
	 * @param bool $activeReset Whether the deleted set was the active one.
	 *
	 * @return void
	 */
	private function removeTraces(string $id, bool $activeReset): void {
		$this->sources->multiBrand?->forgetSet(id: $id);
		$this->sources->brandingCapture?->forget(setId: $id);

		if ($activeReset === true) {
			$this->resetActiveTheming();
		}
	}//end removeTraces()

	/**
	 * Put Nextcloud's own colours and logo back after the active set was deleted.
	 *
	 * Deleting the ACTIVE set puts the instance back on stock, and stock
	 * means Nextcloud's own colours and logo, not the deleted set's,
	 * stranded in core theming with no set left to explain them. The service
	 * resets the `token_set` app value; the sync it pushed into core has to
	 * be undone here, exactly as selecting the stock set does. Nothing is
	 * synced any more, so nothing is remembered as synced.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
	 */
	private function resetActiveTheming(): void {
		$this->records->themingService->resetToDefaults();
		foreach (['logo', 'logoheader', 'favicon', 'background'] as $imageKey) {
			$this->records->config->deleteAppValue(
				AppIdentity::APP_ID,
				SettingsController::SYNCED_IMAGE_PREFIX . $imageKey
			);
		}
	}//end resetActiveTheming()
}//end class
