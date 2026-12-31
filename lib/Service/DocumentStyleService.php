<?php

/**
 * Thematiq document house style profile.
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
 * @spec openspec/specs/document-house-style/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;

/**
 * The values a generated document needs to follow the house style: the
 * organisation name, a logo, an optional cover, five colours, the heading
 * and body fonts and the footer lines. Thematiq does not render documents;
 * filinq (templates) and OpenRegister (PDF exports) read this profile.
 *
 * Fleet apps resolve this class from the server container when thematiq is
 * installed, or call `GET /apps/thematiq/api/document-style`; both return
 * {@see forUser()}. The colours come from the token set that applies to the
 * user, so a group-mapped house style yields its own profile.
 *
 * @spec openspec/specs/document-house-style/spec.md
 *
 * @SuppressWarnings(PHPMD.CouplingBetweenObjects) - the profile gathers values from every part of the house style.
 */
class DocumentStyleService {

	/**
	 * The contrast a document's text needs on its background.
	 *
	 * @var float
	 */
	public const MIN_TEXT_CONTRAST = 4.5;

	/**
	 * Documents print on white unless the set says otherwise.
	 *
	 * @var string
	 */
	private const PAPER = '#ffffff';

	/**
	 * The token whose family a font role falls back to.
	 *
	 * @var array<string, string>
	 */
	private const FONT_TOKENS = ['heading' => '--nldesign-typography-heading-font-family', 'body' => '--nldesign-font-family'];

	/**
	 * Constructor.
	 *
	 * @param DocumentSetSources $setSources The set resolver, the set list, the token preview and the design systems.
	 * @param DocumentBrandAssets $brandAssets The fonts, the footer settings, the document assets and the URL generator.
	 * @param ContrastService $contrast WCAG contrast.
	 */
	public function __construct(
		private readonly DocumentSetSources $setSources,
		private readonly DocumentBrandAssets $brandAssets,
		private readonly ContrastService $contrast,
	) {
	}//end __construct()

	/**
	 * The profile for a user.
	 *
	 * @param string|null $uid The user id; null for the instance default house style.
	 *
	 * @return array<string, mixed> `{tokenSet, organisation, logo, cover, colours, fonts, footer, warnings}`.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	public function forUser(?string $uid): array {
		$setId = $this->setSources->resolver->forUser(uid: $uid);
		$tokens = $this->setSources->preview->getResolvedTokens(tokenSetId: $setId);

		return $this->styleFor(set: new DocumentSet(id: $setId, tokens: $tokens));
	}//end forUser()

	/**
	 * The house style of one resolved set.
	 *
	 * @param DocumentSet $set The set and its resolved tokens.
	 *
	 * @return array<string, mixed> The profile.
	 */
	private function styleFor(DocumentSet $set): array {
		$footer = $this->brandAssets->emailTheming->getFooterConfig();
		$colours = $this->colours(tokens: $set->tokens);
		$footerBlock = $this->footerBlock(footer: $footer);

		return [
			'tokenSet' => ['id' => $set->id, 'name' => $this->setName(setId: $set->id)],
			'organisation' => (string)($footer['orgName'] ?? ''),
			'logo' => ($this->asset(kind: 'logo') ?? $this->setLogo(setId: $set->id)),
			'cover' => $this->asset(kind: 'cover'),
			'colours' => $colours,
			'fonts' => $this->fonts(tokens: $set->tokens),
			'footer' => $footerBlock,
			'warnings' => $this->warnings(colours: $colours),
		];
	}//end styleFor()

	/**
	 * The footer: the organisation and the document footer line that are set, and the two statement links.
	 *
	 * @param array<string, mixed> $footer The email footer configuration.
	 *
	 * @return array{lines: list<string>, accessibilityUrl: string, privacyUrl: string} The footer.
	 */
	private function footerBlock(array $footer): array {
		$lines = array_filter(
			[(string)($footer['orgName'] ?? ''), $this->brandAssets->assets->getFooterLine()],
			static fn (string $line): bool => $line !== ''
		);

		return [
			'lines' => array_values($lines),
			'accessibilityUrl' => (string)($footer['accessibilityUrl'] ?? ''),
			'privacyUrl' => (string)($footer['privacyUrl'] ?? ''),
		];
	}//end footerBlock()

	/**
	 * The five colours of the profile.
	 *
	 * @param array<string, string> $tokens The resolved `--nldesign-*` tokens.
	 *
	 * @return array{primary: string|null, primaryText: string|null, text: string|null, background: string, accent: string|null} The colours.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function colours(array $tokens): array {
		return [
			'primary' => $this->resolve(name: '--nldesign-color-primary', tokens: $tokens),
			'primaryText' => $this->resolve(name: '--nldesign-color-primary-text', tokens: $tokens),
			'text' => $this->resolve(name: '--nldesign-color-text', tokens: $tokens),
			'background' => ($this->resolve(name: '--nldesign-color-background', tokens: $tokens) ?? self::PAPER),
			'accent' => $this->resolve(name: '--nldesign-color-primary-light', tokens: $tokens),
		];
	}//end colours()

	/**
	 * A token's literal value.
	 *
	 * @param string $name The token name.
	 * @param array<string, string> $tokens The resolved tokens.
	 *
	 * @return string|null The literal value, or null when it does not resolve.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function resolve(string $name, array $tokens): ?string {
		return $this->resolveValue(value: ($tokens[$name] ?? null), tokens: $tokens);
	}//end resolve()

	/**
	 * Follow `var()` references to a literal value.
	 *
	 * @param string|null $value The value, possibly a `var()` reference.
	 * @param array<string, string> $tokens The resolved tokens.
	 *
	 * @return string|null The literal value, or null when it does not resolve.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function resolveValue(string|null $value, array $tokens): string|null {
		for ($hop = 0; $hop < 10 && $value !== null; $hop++) {
			if (preg_match('/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/s', trim($value), $match) !== 1) {
				return trim((string)preg_replace('/\s+/', ' ', $value));
			}

			$value = ($tokens[$match[1]] ?? ($match[2] ?? null));
		}

		return null;
	}//end resolveValue()

	/**
	 * The heading and body fonts. A set without a heading font sets its headings
	 * in the body font, so that is the heading font apps receive.
	 *
	 * @param array<string, string> $tokens The set's resolved tokens.
	 *
	 * @return array{heading: array{family: string|null, url: string|null}, body: array{family: string|null, url: string|null}} The fonts.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function fonts(array $tokens): array {
		$body = $this->font(role: 'body', tokens: $tokens);
		$heading = $this->font(role: 'heading', tokens: $tokens);
		if ($heading['family'] === null || $heading['family'] === '') {
			$heading = $body;
		}

		return ['heading' => $heading, 'body' => $body];
	}//end fonts()

	/**
	 * A font role: the uploaded font assigned to it, else the family the set declares.
	 *
	 * @param string $role `heading` or `body`.
	 * @param array<string, string> $tokens The resolved tokens: the role's family token, and var() references.
	 *
	 * @return array{family: string|null, url: string|null} The family and, for an uploaded font, its file URL.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function font(string $role, array $tokens): array {
		foreach ($this->brandAssets->fonts->getManifest() as $id => $entry) {
			if (is_array($entry) === true && ($entry['role'] ?? 'body') === $role) {
				return [
					'family' => (string)($entry['name'] ?? $id),
					'url' => $this->brandAssets->urls->linkToRoute('thematiq.font.serve', ['id' => (string)$id]),
				];
			}
		}

		return ['family' => $this->resolveValue(value: ($tokens[self::FONT_TOKENS[$role]] ?? null), tokens: $tokens), 'url' => null];
	}//end font()

	/**
	 * An uploaded document asset.
	 *
	 * @param string $kind `logo` or `cover`.
	 *
	 * @return array{url: string, mime: string}|null The asset, or null when none is uploaded.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function asset(string $kind): ?array {
		$meta = ($this->brandAssets->assets->getAssets()[$kind] ?? null);
		if (is_array($meta) === false) {
			return null;
		}

		return [
			'url' => $this->brandAssets->urls->linkToRoute('thematiq.documentStyle.asset', ['kind' => $kind, 'v' => (int)($meta['uploadedAt'] ?? 0)]),
			'mime' => (string)$meta['mime'],
		];
	}//end asset()

	/**
	 * The logo of a token set.
	 *
	 * @param string $setId The set id.
	 *
	 * @return array{url: string, mime: string}|null The logo, or null when the set has none.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function setLogo(string $setId): ?array {
		$path = ($this->setSources->designSystem->getTokenSetMeta(tokenSetId: $setId)['theming']['logo'] ?? null);
		if (is_string($path) === false || $path === '') {
			return null;
		}

		$relative = $path;
		if (str_starts_with($relative, 'img/') === true) {
			$relative = substr($relative, 4);
		}

		return [
			'url' => $this->brandAssets->urls->imagePath(AppIdentity::APP_ID, $relative),
			'mime' => $this->imageMime(path: $relative),
		];
	}//end setLogo()

	/**
	 * The media type of an image by its extension.
	 *
	 * @param string $path The image path.
	 *
	 * @return string The type, `application/octet-stream` for an unknown extension.
	 */
	private function imageMime(string $path): string {
		$mimes = ['svg' => 'image/svg+xml', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'webp' => 'image/webp'];
		$extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

		return ($mimes[$extension] ?? 'application/octet-stream');
	}//end imageMime()

	/**
	 * The display name of a set.
	 *
	 * @param string $setId The set id.
	 *
	 * @return string The name, or the id when the set is unknown.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function setName(string $setId): string {
		foreach ($this->setSources->tokenSets->getAvailableTokenSets() as $set) {
			if (($set['id'] ?? null) === $setId) {
				return (string)($set['name'] ?? $setId);
			}
		}

		return $setId;
	}//end setName()

	/**
	 * Warnings about the colours.
	 *
	 * @param array<string, string|null> $colours The profile colours.
	 *
	 * @return array<int, array{code: string, ratio: float|null}> One entry per problem.
	 *
	 * @spec openspec/specs/document-house-style/spec.md
	 */
	private function warnings(array $colours): array {
		$ratio = null;
		if ($colours['text'] !== null) {
			$ratio = $this->contrast->measure(foreground: $colours['text'], background: (string)$colours['background']);
		}

		if ($ratio === null || $ratio < self::MIN_TEXT_CONTRAST) {
			return [['code' => 'text-contrast', 'ratio' => $ratio]];
		}

		return [];
	}//end warnings()
}//end class
