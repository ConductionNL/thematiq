<?php

/**
 * A set or admin logo reaches the La Suite and Cunningham header.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/app-token-set-selection/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssInjectionService;
use OCA\Thematiq\Service\LogoLayerService;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCP\IConfig;
use OCP\IURLGenerator;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Issue #968: on a La Suite or Cunningham set the header kept the
 * brand-coloured Nextcloud mark even when the set shipped a logo or the admin
 * uploaded one. LogoLayerService resolved `--nldesign-logo-url`, but the La
 * Suite element overrides paint `#header .logo` with
 * `background-image: none !important` and a mask of core's logo.svg.
 *
 * This takes the layer LogoLayerService really emits, reads the real bundle
 * stylesheet, and resolves each header-logo property against the layer's
 * variables, the way the cascade does.
 */
class SetLogoReachTest extends TestCase {

	/**
	 * The bundle stylesheet lasuite and cunningham share.
	 */
	private const BUNDLE = 'css/systems/lasuite/element-overrides.css';

	/**
	 * The layer for a set with its own logo, an uploaded logo, or neither.
	 *
	 * @param bool $shipped Whether the set ships `img/logos/<set>.svg`.
	 * @param bool $uploaded Whether the admin uploaded a logo.
	 *
	 * @return string The layer CSS.
	 */
	private function layerCss(bool $shipped, bool $uploaded): string {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, string $default = ''): string => match ($uploaded === true && $key === 'logoMime') {
				true => 'image/png', default => $default
			}
		);
		$urls = $this->createMock(originalClassName: IURLGenerator::class);
		$urls->method('imagePath')->willReturn('/core/img/logo/logo.svg');
		$files = $this->createMock(originalClassName: RuntimeFileLocator::class);
		$files->method('exists')->willReturnCallback(static fn (string $name): bool => $shipped === true && $name === 'img/logos/cunningham.svg');
		$files->method('url')->willReturn('/apps/thematiq/img/logos/cunningham.svg');

		$layer = (new LogoLayerService(
			config: $config,
			urlGenerator: $urls,
			logger: $this->createMock(originalClassName: LoggerInterface::class),
			files: $files
		))->layer(tokenSet: 'cunningham');
		$this->assertNotNull(actual: $layer);

		return $layer['css'];
	}//end layerCss()

	/**
	 * The custom properties a layer declares on :root.
	 *
	 * @param string $css The layer CSS.
	 *
	 * @return array<string, string> Name => value.
	 */
	private function rootVariables(string $css): array {
		$vars = [];
		if (preg_match('/:root\{([^}]*)\}/', $css, $match) === 1) {
			foreach (explode(';', $match[1]) as $declaration) {
				$parts = explode(':', $declaration, 2);
				if (count($parts) === 2 && str_starts_with(trim($parts[0]), '--') === true) {
					$vars[trim($parts[0])] = trim($parts[1]);
				}
			}
		}

		return $vars;
	}//end rootVariables()

	/**
	 * The declarations of the bundle's `#header .logo` rule, comments removed.
	 *
	 * @param string $file The stylesheet, relative to the app root.
	 * @return array<string, string> Property => value, `!important` dropped.
	 */
	private function headerLogoRule(string $file = self::BUNDLE): array {
		$css = (string)preg_replace('#/\*.*?\*/#s', '', (string)file_get_contents(\dirname(__DIR__, 3) . '/' . $file));
		preg_match_all('/([^{}]+)\{([^{}]*)\}/', $css, $matches, PREG_SET_ORDER);
		foreach ($matches as $match) {
			$selectors = array_map('trim', explode(',', trim($match[1])));
			if (in_array('#header .logo', $selectors, true) === false) {
				continue;
			}

			$declarations = [];
			foreach (explode(';', $match[2]) as $declaration) {
				$parts = explode(':', $declaration, 2);
				if (count($parts) === 2) {
					$declarations[strtolower(trim($parts[0]))] = trim((string)preg_replace('/\s*!important\s*$/', '', trim($parts[1])));
				}
			}

			return $declarations;
		}

		$this->fail(message: $file . ' has no #header .logo rule');
	}//end headerLogoRule()

	/**
	 * Resolve the `var()` references in a value against a variable map; an
	 * unknown variable takes its fallback, or stays as written without one.
	 *
	 * @param string $value The value.
	 * @param array<string, string> $vars The variables.
	 *
	 * @return string The resolved value, whitespace collapsed.
	 */
	private function resolve(string $value, array $vars): string {
		for ($i = 0; $i < 10; $i++) {
			if (preg_match('/var\(\s*--/', $value, $found, PREG_OFFSET_CAPTURE) !== 1) {
				break;
			}

			$start = $found[0][1];

			$depth = 0;
			$comma = null;
			$end = null;
			for ($k = $start + 4; $k < strlen($value); $k++) {
				if ($value[$k] === '(') {
					$depth++;
				} elseif ($value[$k] === ')') {
					if ($depth === 0) {
						$end = $k;
						break;
					}

					$depth--;
				} elseif ($value[$k] === ',' && $depth === 0 && $comma === null) {
					$comma = $k;
				}
			}

			if ($end === null) {
				break;
			}

			$name = trim(substr($value, $start + 4, ($comma ?? $end) - $start - 4));
			if (isset($vars[$name]) === true) {
				$replacement = $vars[$name];
			} elseif ($comma !== null) {
				$replacement = substr($value, $comma + 1, $end - $comma - 1);
			} else {
				// Not this test's variable (Nextcloud's own); leave it, marked.
				$replacement = '<' . $name . '>';
			}

			$value = substr($value, 0, $start) . $replacement . substr($value, $end + 1);
		}//end for

		return trim((string)preg_replace('/\s+/', ' ', $value));
	}//end resolve()

	/**
	 * A shipped set logo replaces the Nextcloud mark on the La Suite header.
	 *
	 * @return void
	 */
	public function testAShippedSetLogoReachesTheHeader(): void {
		$vars = $this->rootVariables(css: $this->layerCss(shipped: true, uploaded: false));
		$rule = $this->headerLogoRule();

		$this->assertSame(
			expected: 'url(/apps/thematiq/img/logos/cunningham.svg)',
			actual: $this->resolve(value: ($rule['background-image'] ?? 'none'), vars: $vars)
		);
		$this->assertSame(expected: 'none', actual: $this->resolve(value: ($rule['mask'] ?? ''), vars: $vars));
		$this->assertSame(expected: 'none', actual: $this->resolve(value: ($rule['-webkit-mask'] ?? ''), vars: $vars));
		$this->assertSame(expected: 'transparent', actual: $this->resolve(value: ($rule['background-color'] ?? ''), vars: $vars));
	}//end testAShippedSetLogoReachesTheHeader()

	/**
	 * An admin-uploaded logo replaces it too, through the theming app's variables.
	 *
	 * @return void
	 */
	public function testAnUploadedLogoReachesTheHeader(): void {
		$vars = $this->rootVariables(css: $this->layerCss(shipped: false, uploaded: true));
		$rule = $this->headerLogoRule();

		// Nextcloud's own --image-logoheader / --image-logo, which this test
		// does not declare: what matters is that the image is the theming one.
		$this->assertStringStartsWith(prefix: '<--image-logo', string: $this->resolve(value: ($rule['background-image'] ?? 'none'), vars: $vars));
		$this->assertSame(expected: 'none', actual: $this->resolve(value: ($rule['mask'] ?? ''), vars: $vars));
		$this->assertSame(expected: 'transparent', actual: $this->resolve(value: ($rule['background-color'] ?? ''), vars: $vars));
	}//end testAnUploadedLogoReachesTheHeader()

	/**
	 * Without any logo the header keeps the brand-coloured Nextcloud mark.
	 *
	 * @return void
	 */
	public function testWithoutALogoTheBrandColouredMarkStays(): void {
		$vars = $this->rootVariables(css: $this->layerCss(shipped: false, uploaded: false));
		$rule = $this->headerLogoRule();

		$this->assertSame(expected: [], actual: $vars, message: 'the no-logo layer declares no logo variables');
		$this->assertSame(expected: 'none', actual: $this->resolve(value: ($rule['background-image'] ?? ''), vars: $vars));
		$this->assertStringContainsString(needle: 'core/img/logo/logo.svg', haystack: $this->resolve(value: ($rule['mask'] ?? ''), vars: $vars));
		$this->assertStringContainsString(needle: 'brand-550', haystack: $this->resolve(value: ($rule['background-color'] ?? ''), vars: $vars));
	}//end testWithoutALogoTheBrandColouredMarkStays()

	/**
	 * The declarations of the no-logo layer's own `#nextcloud .logo` rule.
	 *
	 * @param string $css The layer CSS.
	 *
	 * @return array<string, string> Property => value, `!important` dropped.
	 */
	private function layerLogoRule(string $css): array {
		$this->assertSame(
			expected: 1,
			actual: preg_match('/#nextcloud \.logo\{([^}]*)\}/', $css, $match),
			message: 'the no-logo layer paints #nextcloud .logo'
		);
		$declarations = [];
		foreach (explode(';', $match[1]) as $declaration) {
			$parts = explode(':', $declaration, 2);
			if (count($parts) === 2) {
				$declarations[strtolower(trim($parts[0]))] = trim((string)preg_replace('/\s*!important\s*$/', '', trim($parts[1])));
			}
		}

		return $declarations;
	}//end layerLogoRule()

	/**
	 * Without a logo the mark keeps the La Suite brand fill, not the header text
	 * colour (thematiq#975).
	 *
	 * The no-logo layer paints `#nextcloud .logo` with !important, the same
	 * specificity as the bundle's `#header .logo` and later in the page, so its
	 * fill is the one that renders. It filled with `--nldesign-color-header-text`,
	 * near-black on La Suite. The custom properties the bundle rule declares on
	 * the element itself are what the layer's var() resolves against.
	 *
	 * @return void
	 */
	public function testWithoutALogoTheLayerKeepsTheLaSuiteBrandFill(): void {
		$layer = $this->layerLogoRule(css: $this->layerCss(shipped: false, uploaded: false));
		$element = array_filter($this->headerLogoRule(), static fn (string $name): bool => str_starts_with($name, '--'), ARRAY_FILTER_USE_KEY);

		$fill = $this->resolve(value: ($layer['background-color'] ?? ''), vars: $element);
		$this->assertStringContainsString(needle: 'brand-550', haystack: $fill, message: 'the no-logo mark on La Suite fills with ' . $fill);
	}//end testWithoutALogoTheLayerKeepsTheLaSuiteBrandFill()

	/**
	 * On the nldesign bundle, which declares no such property, the mark still
	 * takes the set's header text colour.
	 *
	 * @return void
	 */
	public function testWithoutALogoNldesignKeepsTheHeaderTextFill(): void {
		$layer = $this->layerLogoRule(css: $this->layerCss(shipped: false, uploaded: false));

		$this->assertSame(
			expected: '#123456',
			actual: $this->resolve(value: ($layer['background-color'] ?? ''), vars: ['--nldesign-color-header-text' => '#123456'])
		);
	}//end testWithoutALogoNldesignKeepsTheHeaderTextFill()

	/**
	 * The dark logo layer for a set that ships `<set>.svg` and `<set>-dark.svg`.
	 *
	 * @param bool $darkShipped Whether the dark file exists.
	 *
	 * @return array{layer: string, kind: string, css: string, id: string}|null The layer.
	 */
	private function darkLayer(bool $darkShipped): ?array {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(static fn (string $app, string $key, string $default = ''): string => $default);
		$files = $this->createMock(originalClassName: RuntimeFileLocator::class);
		$files->method('exists')->willReturnCallback(
			static fn (string $name): bool => $name === 'img/logos/frankendesk.svg' || ($darkShipped === true && $name === 'img/logos/frankendesk-dark.svg')
		);
		$files->method('url')->willReturnCallback(static fn (string $name): string => '/custom_apps/thematiq/' . $name);

		return (new LogoLayerService(
			config: $config,
			urlGenerator: $this->createMock(originalClassName: IURLGenerator::class),
			logger: $this->createMock(originalClassName: LoggerInterface::class),
			files: $files
		))->darkLayer(tokenSet: 'frankendesk');
	}//end darkLayer()

	/**
	 * The custom properties one scope of the dark layer declares.
	 *
	 * @param string $css The layer CSS.
	 * @param string $scope A regex matching the scope's selector.
	 *
	 * @return array<string, string> Name => value.
	 */
	private function scopeVariables(string $css, string $scope): array {
		$this->assertSame(
			expected: 1,
			actual: preg_match('/' . $scope . '\{([^{}]*)\}/', $css, $match),
			message: 'the dark logo layer has a ' . $scope . ' scope'
		);
		$vars = [];
		foreach (explode(';', $match[1]) as $declaration) {
			$parts = explode(':', $declaration, 2);
			if (count($parts) === 2) {
				$vars[trim($parts[0])] = trim($parts[1]);
			}
		}

		return $vars;
	}//end scopeVariables()

	/**
	 * A set's dark logo reaches the header in both dark scopes (thematiq#1021).
	 *
	 * The generated dark file declares the dark logo as a RELATIVE url on body,
	 * and a relative url in a custom property resolves against the stylesheet
	 * that uses it: from css/token-overrides/ that path leaves the app. And
	 * `--nldesign-header-logo-image` is substituted on :root, so the light logo
	 * would reach the La Suite header anyway. The dark layer restates both as
	 * absolute urls on body, in the OS-preference scope and the explicit one.
	 *
	 * @spec openspec/specs/frankendesk-token-set/spec.md
	 *
	 * @return void
	 */
	public function testADarkSetLogoReachesTheHeaderInBothDarkScopes(): void {
		$layer = $this->darkLayer(darkShipped: true);
		$this->assertNotNull(actual: $layer);
		$this->assertSame(expected: 'inline', actual: $layer['kind']);
		$this->assertNotSame(expected: CssInjectionService::LOGO_STYLE_ID, actual: $layer['id'], message: 'its own id, so the client can swap it');

		$url = 'url(/custom_apps/thematiq/img/logos/frankendesk-dark.svg)';
		$this->assertStringContainsString(needle: '@media (prefers-color-scheme: dark)', haystack: $layer['css']);
		foreach (['body:not\(\[data-theme-light\]\)[^{]*', 'body\[data-theme-dark\],body\[data-themes\*=dark\]'] as $scope) {
			$vars = $this->scopeVariables(css: $layer['css'], scope: $scope);
			foreach ([self::BUNDLE, 'css/token-overrides/frankendesk.css'] as $file) {
				$rule = $this->headerLogoRule(file: $file);
				$this->assertSame(
					expected: $url,
					actual: $this->resolve(value: ($rule['background-image'] ?? 'none'), vars: $vars),
					message: $file . ' in ' . $scope
				);
			}
		}
	}//end testADarkSetLogoReachesTheHeaderInBothDarkScopes()

	/**
	 * Without a dark file there is no dark layer, so the light logo stays.
	 *
	 * @return void
	 */
	public function testWithoutADarkFileThereIsNoDarkLayer(): void {
		$this->assertNull(actual: $this->darkLayer(darkShipped: false));
	}//end testWithoutADarkFileThereIsNoDarkLayer()

	/**
	 * The logo layer of a set, with or without a grey emblem beside its logo.
	 *
	 * @param bool $emblemShipped Whether `img/logos/zuiddrecht-emblem-grey.svg` exists.
	 * @param bool $colourEmblemShipped Whether the colour emblem file exists too.
	 *
	 * @return string The layer CSS.
	 */
	private function layerWithEmblem(bool $emblemShipped, bool $colourEmblemShipped = false): string {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(static fn (string $app, string $key, string $default = ''): string => $default);
		$files = $this->createMock(originalClassName: RuntimeFileLocator::class);
		$files->method('exists')->willReturnCallback(
			static fn (string $name): bool => $name === 'img/logos/zuiddrecht.svg'
				|| ($emblemShipped === true && $name === 'img/logos/zuiddrecht-emblem-grey.svg')
				|| ($colourEmblemShipped === true && $name === 'img/logos/zuiddrecht-emblem.svg')
		);
		$files->method('url')->willReturnCallback(static fn (string $name): string => '/custom_apps/thematiq/' . $name);

		$layer = (new LogoLayerService(
			config: $config,
			urlGenerator: $this->createMock(originalClassName: IURLGenerator::class),
			logger: $this->createMock(originalClassName: LoggerInterface::class),
			files: $files
		))->layer(tokenSet: 'zuiddrecht');
		$this->assertNotNull(actual: $layer);

		return $layer['css'];
	}//end layerWithEmblem()

	/**
	 * A set that ships a grey emblem gets its login watermark as an absolute
	 * url in the same layer as its logo, because the rule that draws it sits
	 * at another depth than the token file that names it.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-may-draw-a-login-watermark
	 *
	 * @return void
	 */
	public function testAGreyEmblemBecomesTheLoginWatermark(): void {
		$css = $this->layerWithEmblem(emblemShipped: true);

		$this->assertStringContainsString(needle: '--nldesign-logo-url:url(/custom_apps/thematiq/img/logos/zuiddrecht.svg)', haystack: $css);
		$this->assertStringContainsString(
			needle: ';--nldesign-login-watermark-image:url(/custom_apps/thematiq/img/logos/zuiddrecht-emblem-grey.svg)}',
			haystack: $css
		);
		$this->assertStringStartsWith(prefix: ':root{', string: $css);
	}//end testAGreyEmblemBecomesTheLoginWatermark()

	/**
	 * A set without that file gets no watermark declaration at all, so the
	 * layer of every set that existed before is unchanged.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-may-draw-a-login-watermark
	 *
	 * @return void
	 */
	public function testWithoutAGreyEmblemThereIsNoWatermark(): void {
		$this->assertStringNotContainsString(needle: 'watermark', haystack: $this->layerWithEmblem(emblemShipped: false));
	}//end testWithoutAGreyEmblemThereIsNoWatermark()

	/**
	 * A set that ships its coloured emblem names it as an absolute url in
	 * --nldesign-emblem-url, because the rules that draw it live in the apps'
	 * stylesheets; a set without one gets no declaration.
	 *
	 * @return void
	 */
	public function testAColouredEmblemBecomesTheEmblemUrl(): void {
		$css = $this->layerWithEmblem(emblemShipped: true, colourEmblemShipped: true);
		$this->assertStringContainsString(
			needle: ';--nldesign-emblem-url:url(/custom_apps/thematiq/img/logos/zuiddrecht-emblem.svg)}',
			haystack: $css
		);

		$this->assertStringNotContainsString(needle: '--nldesign-emblem-url', haystack: $this->layerWithEmblem(emblemShipped: true));
	}//end testAColouredEmblemBecomesTheEmblemUrl()

	/**
	 * Only Zuiddrecht, its four demo schools, Zuidwaard, La Frankendesk, Conduction 2026,
	 * Common Ground, Office EU and Proxy Services ship a grey emblem, so only their layers change. Read off the real directory, not a mock.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-may-draw-a-login-watermark
	 * @spec openspec/specs/school-token-sets/spec.md#requirement-each-school-set-ships-its-logos-and-a-login-watermark
	 *
	 * @return void
	 */
	public function testOnlyTheDemoSetsShipAGreyEmblem(): void {
		$emblems = array_map('basename', (array)glob(\dirname(__DIR__, 3) . '/img/logos/*-emblem-grey.*'));

		$this->assertSame(
			expected: [
				'commonground-emblem-grey.svg',
				'conduction-new-emblem-grey.svg',
				'esdoornveen-emblem-grey.svg',
				'frankendesk-emblem-grey.svg',
				'officeeu-emblem-grey.svg',
				'proxyservices-emblem-grey.svg',
				'vaartveld-emblem-grey.svg',
				'warmtepompacademie-emblem-grey.svg',
				'wilgenboom-emblem-grey.svg',
				'zuiddrecht-emblem-grey.svg',
				'zuidwaard-emblem-grey.svg',
			],
			actual: $emblems
		);
	}//end testOnlyTheDemoSetsShipAGreyEmblem()
}//end class
