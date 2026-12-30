<?php

/**
 * NL Design Custom Overrides Service.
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
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/token-import-export/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;
use RuntimeException;

/**
 * Service for reading and writing the custom-overrides.css file.
 *
 * This service is the sole write path for user-defined token customizations.
 * It validates all token names against the TokenRegistry before writing.
 *
 * The CSS file format is strictly controlled:
 * - One :root {} block with the light values, read back by read()
 * - For every brand-layer colour override, the two dark scopes of the generated dark
 *   stylesheets with its derived dark value, so a user who chose the dark
 *   theme (whose colours Nextcloud declares on body) and a user whose system
 *   is dark see the same colour
 * - One declaration per line
 * - Each declaration carries !important so user overrides win the cascade over
 *   the nldesign design-system stylesheets and Nextcloud core theming
 * - No selectors other than :root and the two dark scopes
 *
 * A SET ON NO DESIGN SYSTEM NEVER READS THE SHARED FILE.
 *
 * `css/custom-overrides.css` holds the edits made on every set that wears a
 * design system. A set on `none` — the stock `nextcloud` set, and every
 * theme saved off it — keeps its edits in a file of its own,
 * `css/custom-overrides-{set}.css`, and only that file is loaded while it is
 * the set on the page. Such a set is Nextcloud plus its own values and
 * nothing else: the stock set loads no token file at all, so emptying its
 * edit file — the reset — gives stock back.
 *
 * Before the split there was one file, loaded whatever the set. A value an
 * admin pinned while on some other theme stayed on the page after switching
 * back to "Nextcloud", so the stock set was not stock, and every theme saved
 * off it wore the other themes' pinned values too.
 *
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/custom-css-overrides/spec.md
 * @spec openspec/specs/token-import-export/spec.md
 */
class CustomOverridesService {

	/**
	 * The CSS file header comment.
	 *
	 * @var string
	 */
	private const CSS_HEADER = OverridesCssBuilder::CSS_HEADER;

	/**
	 * The overrides file of every set that wears a design system (under `css/`, no extension).
	 *
	 * @var string
	 */
	public const FILE = 'custom-overrides';

	/**
	 * Builds the file content, deriving each colour override's dark value exactly
	 * as the generated dark stylesheets do.
	 *
	 * @var OverridesCssBuilder
	 */
	private OverridesCssBuilder $css;

	/**
	 * The value grammar per token type.
	 *
	 * @var TokenValueValidator
	 */
	private TokenValueValidator $values;

	/**
	 * The motion tokens the editor sets, and the thematiq name each one also writes, so both
	 * Nextcloud's components and anything reading the thematiq name follow the same speed.
	 *
	 * @var array<string, string>
	 */
	public const MOTION_TWINS = OverridesCssBuilder::MOTION_TWINS;

	/**
	 * Constructor.
	 *
	 * @param OverridesStorage $storage The runtime store, the CSS parser and the dark palette.
	 * @param OverridesSetContext $setContext The config, the design systems, the value grammar and the own tokens; each optional.
	 */
	public function __construct(
		private readonly OverridesStorage $storage,
		private readonly OverridesSetContext $setContext = new OverridesSetContext(),
	) {
		$this->values = ($setContext->values ?? new TokenValueValidator());
		$this->css = new OverridesCssBuilder(darkPalette: $storage->darkPalette, values: $this->values);
	}//end __construct()

	/**
	 * The overrides file a token set reads, under `css/` and without extension.
	 *
	 * @param string $tokenSet The token set id.
	 * @param string $designSystemId The design system the set wears.
	 *
	 * @return string `custom-overrides-{set}` for a set on `none`, {@see self::FILE} for every other.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	public static function fileFor(string $tokenSet, string $designSystemId): string {
		// The stock set is on `none` by definition; named here too so its
		// file does not depend on its metadata being readable.
		if ($designSystemId !== 'none' && $tokenSet !== CssInjectionService::STOCK_TOKEN_SET) {
			return self::FILE;
		}

		return self::FILE . '-' . preg_replace('/[^a-z0-9-]/', '', strtolower($tokenSet));
	}//end fileFor()

	/**
	 * The runtime file name of a token set's overrides file.
	 *
	 * @param string|null $tokenSet The token set id, or null for the instance's active set.
	 *
	 * @return string The name in the store, such as `css/custom-overrides.css`.
	 */
	private function getFilePath(?string $tokenSet): string {
		// Built without the set lookup (a caller that constructs the service
		// by hand): the shared file, which is every set's on a design system.
		if ($this->setContext->config === null || $this->setContext->designSystems === null) {
			return 'css/' . self::FILE . '.css';
		}

		$tokenSet = (string)$this->setId(tokenSet: $tokenSet);
		$meta = $this->setContext->designSystems->getTokenSetMeta(tokenSetId: $tokenSet);
		$file = self::fileFor(tokenSet: $tokenSet, designSystemId: (string)($meta['design_system'] ?? 'nldesign'));

		return 'css/' . $file . '.css';
	}//end getFilePath()

	/**
	 * Ensure the overrides file of a token set exists.
	 *
	 * Creates an empty :root {} file if the file is absent.
	 * Safe to call on every page load (no-op if file already exists).
	 *
	 * @param string|null $tokenSet The token set id, or null for the instance's active set.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md
	 */
	public function ensureExists(?string $tokenSet = null): void {
		$name = $this->getFilePath(tokenSet: $tokenSet);
		if ($this->storage->store->exists(name: $name) === false) {
			$this->writeFile(tokens: [], name: $name);
		}

	}//end ensureExists()

	/**
	 * Read the current custom overrides from the CSS file.
	 *
	 * Returns only the tokens explicitly set in the file.
	 * Does not return defaults or resolved values from the full CSS stack.
	 *
	 * @param string|null $tokenSet The token set id, or null for the instance's active set.
	 *
	 * @return array<string, string> Map of token name => value for all overrides in the file.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md
	 */
	public function read(?string $tokenSet = null): array {
		$content = $this->storage->store->read(name: $this->getFilePath(tokenSet: $tokenSet));
		if ($content === null) {
			return [];
		}

		// Only the editor's names: the motion twins and own tokens share the block.
		return $this->filterEditable(tokens: $this->parseDeclarations(css: $content));
	}//end read()

	/**
	 * The dark values an administrator set, as opposed to the ones derived from the light value.
	 *
	 * @param string|null $tokenSet The set whose file to read, or null for the active one.
	 *
	 * @return array<string, string> Token => dark value, only where it differs from the derived value.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-colour-token-has-an-optional-dark-value
	 */
	public function readDark(?string $tokenSet = null): array {
		return $this->ownDarkValues(css: $this->getRawContent(tokenSet: $tokenSet));
	}//end readDark()

	/**
	 * The administrator's own dark values in one overrides file's content,
	 * such as a configuration bundle's `customOverridesCss`.
	 *
	 * @param string $css The content of an overrides file.
	 *
	 * @return array<string, string> Token => dark value, only where it differs from the derived value.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-colour-token-has-an-optional-dark-value
	 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
	 */
	public function ownDarkValues(string $css): array {
		$block = $this->darkBlock(css: $css);
		if ($block === null) {
			return [];
		}

		// Only the editor's names: own tokens keep their dark values in their own store.
		$light = $this->filterEditable(tokens: $this->parseDeclarations(css: $css));
		$derived = $this->css->darkValues(tokens: $light);
		$own = [];
		foreach ($block as $name => $value) {
			if (isset($light[$name]) === true && ($derived[$name] ?? null) !== $value) {
				$own[$name] = $value;
			}
		}

		return $own;
	}//end ownDarkValues()

	/**
	 * The declarations of the `body[data-theme-dark]` block, null when the stylesheet has none.
	 *
	 * Read through parseDeclarations(), so a settable variable stored as its
	 * `--nldesign-nc-*` token comes back under the editor's name.
	 *
	 * @param string $css The overrides stylesheet.
	 *
	 * @return array<string, string>|null The block's declarations.
	 */
	private function darkBlock(string $css): ?array {
		$start = strpos($css, 'body[data-theme-dark]');
		if ($start === false) {
			return null;
		}

		$open = (int)strpos($css, '{', $start);
		$close = (int)strpos($css, '}', $open);

		return $this->parseDeclarations(css: ':root {' . substr($css, ($open + 1), ($close - $open - 1)) . '}');
	}//end darkBlock()

	/**
	 * Write every overrides file again in today's shape, keeping its values.
	 *
	 * A file written before typed values gains the thematiq twin of each motion
	 * override and a dark value for each colour override (the administrator's own,
	 * else the derived one). Values are not type-checked here: a value that saved
	 * before keeps saving, so an upgrade never drops what an administrator set.
	 * Running it twice changes nothing the second time.
	 *
	 * @return array<string> The files that changed, by basename.
	 *
	 * @throws RuntimeException When a file cannot be written.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-motion-tokens-are-typed-and-reach-every-transition
	 */
	public function rewriteAll(): array {
		$changed = [];
		foreach ($this->overrideFileNames() as $name) {
			if ($this->rewriteFile(name: $name) === true) {
				$changed[] = basename($name);
			}
		}

		return $changed;
	}//end rewriteAll()

	/**
	 * The stored overrides files: the global one and one per token set.
	 *
	 * @return array<string> The file names in the store.
	 */
	private function overrideFileNames(): array {
		return array_filter(
			$this->storage->store->listDirectory(directory: 'css'),
			static fn (string $name): bool => preg_match('#^css/' . self::FILE . '(-[a-z0-9-]+)?\.css$#', $name) === 1
		);
	}//end overrideFileNames()

	/**
	 * Rewrite one overrides file in the current shape, if that changes it.
	 *
	 * @param string $name The file name in the store.
	 *
	 * @return bool Whether the file was rewritten.
	 *
	 * @throws RuntimeException When the file cannot be written.
	 */
	private function rewriteFile(string $name): bool {
		$css = (string)$this->storage->store->read(name: $name);
		// The editable filter also drops the motion twins: the registry lists only the editor's names.
		$tokens = $this->filterEditable(tokens: $this->parseDeclarations(css: $css));
		$own = $this->ownDarkValues(css: $css);
		if ($this->buildCss(tokens: $tokens, darkTokens: $own) === $css) {
			return false;
		}

		$this->writeFile(tokens: $tokens, name: $name, darkTokens: $own);
		return true;
	}//end rewriteFile()

	/**
	 * The dark value each colour token gets when the administrator sets none: derived from
	 * the override for an overridden token, else the value the set's dark variant gives it.
	 *
	 * @param string|null $tokenSet The set whose file to read, or null for the active one.
	 *
	 * @return array<string, string> Token => dark value.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-colour-token-has-an-optional-dark-value
	 */
	public function derivedDark(?string $tokenSet = null): array {
		return array_merge(
			$this->setDark(tokenSet: $tokenSet),
			$this->css->darkValues(tokens: $this->read(tokenSet: $tokenSet))
		);
	}//end derivedDark()

	/**
	 * The dark value the set's dark variant gives each mapped colour token of the editor.
	 * A settable variable keeps Nextcloud's own dark value, so it gets none here.
	 *
	 * @param string|null $tokenSet The set, or null for the active one.
	 *
	 * @return array<string, string> Token => dark value.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-colour-token-has-an-optional-dark-value
	 */
	private function setDark(string|null $tokenSet): array {
		$setId = $this->setId(tokenSet: $tokenSet);
		if ($setId === null) {
			return [];
		}

		$reader = new SetFileReader();
		$css = (string)$reader->read(appPath: dirname(__DIR__, 2), name: 'css/tokens/dark/' . $setId . '.css', store: $this->storage->store);
		$declared = $reader->darkDeclarations(css: $css);

		return $this->mappedDark(declared: $declared);
	}//end setDark()

	/**
	 * The declared dark value of each editor token that takes one.
	 *
	 * @param array<string, string> $declared The set's dark declarations by CSS variable.
	 *
	 * @return array<string, string> Token => dark value.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - TokenRegistry uses static methods by design
	 */
	private function mappedDark(array $declared): array {
		$dark = [];
		foreach (TokenRegistry::getTokens() as $name => $meta) {
			$token = TokenRegistry::mappedToken(tokenName: $name);
			if ($token !== null && isset($declared[$token]) === true && $this->takesDark(meta: $meta) === true) {
				$dark[$name] = $declared[$token];
			}
		}

		return $dark;
	}//end mappedDark()

	/**
	 * Whether a token keeps a dark value of its own: not settable, and one the registry knows.
	 *
	 * @param array<string, mixed> $meta The token's registry entry.
	 *
	 * @return bool True when it takes one.
	 */
	private function takesDark(array $meta): bool {
		return ($meta['settable'] ?? false) !== true && $this->values->hasDarkValue(meta: $meta) === true;
	}//end takesDark()

	/**
	 * The set a call is about: the one named, else the instance's active set.
	 *
	 * @param string|null $tokenSet The set named, or null.
	 *
	 * @return string|null The set id, or null for a service built without the set lookup.
	 */
	private function setId(?string $tokenSet): ?string {
		if ($tokenSet !== null || $this->setContext->config === null) {
			return $tokenSet;
		}

		return $this->setContext->config->getAppValue(
			AppIdentity::APP_ID,
			'token_set',
			CssInjectionService::STOCK_TOKEN_SET
		);
	}//end setId()

	/**
	 * Write a new set of token overrides to the overrides file of a token set.
	 *
	 * Only tokens present in TokenRegistry are accepted — others are silently ignored.
	 * The store replaces the whole file in one write, so a reader never sees half of it.
	 *
	 * @param array<string, string> $tokens Map of token name => value to persist.
	 * @param string|null $tokenSet The token set id, or null for the instance's active set.
	 * @param array<string, string> $darkTokens The administrator's own dark values, by token.
	 *
	 * @return void
	 *
	 * @throws RuntimeException When the file cannot be written.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md
	 */
	public function write(array $tokens, ?string $tokenSet = null, array $darkTokens = []): void {
		$validated = $this->filterEditable(tokens: $tokens);

		$this->writeFile(tokens: $validated, name: $this->getFilePath(tokenSet: $tokenSet), darkTokens: $darkTokens);
	}//end write()

	/**
	 * The tokens a save would drop or refuse, with the reason, which names the type.
	 *
	 * @param array<string, mixed> $tokens Token name => light value.
	 * @param array<string, mixed> $darkTokens Token name => the administrator's own dark value.
	 *
	 * @return array<string, string> Token name => reason; empty when everything passes.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md#requirement-the-server-checks-each-value-against-its-token-type
	 */
	public function findRejected(array $tokens, array $darkTokens = []): array {
		return $this->values->findRejected(tokens: $tokens, darkTokens: $darkTokens);
	}//end findRejected()

	/**
	 * Filter a token map to only those present in the registry.
	 *
	 * @param array<string, string> $tokens Input token map.
	 *
	 * @return array<string, string> Filtered tokens.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - TokenRegistry uses static methods by design
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md
	 */
	private function filterEditable(array $tokens): array {
		$result = [];
		foreach ($tokens as $name => $value) {
			if (TokenRegistry::isEditable(tokenName: $name) === true) {
				$result[$name] = $value;
			}
		}

		return $result;
	}//end filterEditable()

	/**
	 * Write the CSS file to the store.
	 *
	 * @param array<string, string> $tokens Validated token map to write.
	 * @param string $name The runtime file name to write.
	 * @param array<string, string> $darkTokens The administrator's own dark values, by token.
	 *
	 * @return void
	 *
	 * @throws RuntimeException When the store cannot write the file.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md
	 */
	private function writeFile(array $tokens, string $name, array $darkTokens = []): void {
		$this->storage->store->write(name: $name, content: $this->buildCss(tokens: $tokens, darkTokens: $darkTokens));

	}//end writeFile()

	/**
	 * Build the CSS file content from a token map.
	 *
	 * @param array<string, string> $tokens Token name => value pairs.
	 * @param array<string, string> $darkTokens The administrator's own dark values, by token.
	 *
	 * @return string The CSS file content.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md
	 */
	private function buildCss(array $tokens, array $darkTokens = []): string {
		return $this->css->build(tokens: $tokens, darkTokens: $darkTokens, own: $this->setContext->ownTokens?->css());
	}//end buildCss()

	/**
	 * Parse CSS custom property declarations from a :root {} block.
	 *
	 * Delegates to CssParserService to avoid duplicating the parse logic.
	 *
	 * @param string $css The raw CSS string.
	 *
	 * @return array<string, string> Map of token name => value.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - TokenRegistry uses static methods by design
	 */
	private function parseDeclarations(string $css): array {
		$byToken = [];
		foreach (TokenRegistry::getSettableTokens() as $name => $meta) {
			$byToken[$meta['token']] = $name;
		}

		// Read a stored token back under the Nextcloud name the editor uses.
		$tokens = [];
		foreach ($this->storage->cssParser->parseRootBlock(css: $css) as $name => $value) {
			$tokens[($byToken[$name] ?? $name)] = $value;
		}

		return $tokens;
	}//end parseDeclarations()

	/**
	 * Return the raw CSS file content for download.
	 *
	 * @param string|null $tokenSet The token set id, or null for the instance's active set.
	 *
	 * @return string The raw file content, or an empty :root {} if the file does not exist.
	 *
	 * @spec openspec/specs/token-import-export/spec.md
	 */
	public function getRawContent(?string $tokenSet = null): string {
		$content = $this->storage->store->read(name: $this->getFilePath(tokenSet: $tokenSet));
		if ($content === null) {
			return self::CSS_HEADER . PHP_EOL . ':root {}' . PHP_EOL;
		}

		return $content;
	}//end getRawContent()
}//end class
