<?php

/**
 * Unit tests for NLDesignEMailTemplate.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/email-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Mail;

use OC\Mail\EMailTemplate;
use OCA\Thematiq\Mail\NLDesignEMailTemplate;
use OCA\Thematiq\Service\EmailThemingService;
use OCP\Defaults;
use OCP\IL10N;
use OCP\IURLGenerator;
use OCP\L10N\IFactory;
use PHPUnit\Framework\TestCase;

/**
 * Test seam: overrides the private-service resolver so a stubbed
 * EmailThemingService (or null, for the fallback-proof scenario) can be
 * injected without touching the live \OCP\Server container the real
 * `Mailer::makeTemplate()` resolves through.
 */
class TestableNLDesignEMailTemplate extends NLDesignEMailTemplate {

	/**
	 * The stubbed email theming service, or null.
	 *
	 * @var EmailThemingService|null
	 */
	private ?EmailThemingService $stubService = null;

	/**
	 * Whether this server embeds in the header; null asks the real server.
	 *
	 * @var bool|null
	 */
	private ?bool $embedsInHeader = null;

	/**
	 * Inject a stubbed service (or null, to simulate total resolution failure).
	 *
	 * @param EmailThemingService|null $service The stubbed service.
	 *
	 * @return void
	 */
	public function setStubService(?EmailThemingService $service): void {
		$this->stubService = $service;
	}//end setStubService()

	/**
	 * Test seam override — returns the injected stub instead of resolving
	 * \OCP\Server::get().
	 *
	 * @return EmailThemingService|null The stubbed service.
	 */
	protected function getEmailThemingService(): ?EmailThemingService {
		return $this->stubService;
	}//end getEmailThemingService()

	/**
	 * Decide whether this server embeds in the header.
	 *
	 * @param bool|null $embeds The answer, or null for the real server's.
	 *
	 * @return void
	 */
	public function setEmbedsInHeader(?bool $embeds): void {
		$this->embedsInHeader = $embeds;
	}//end setEmbedsInHeader()

	/**
	 * The chosen answer, else the real server's.
	 *
	 * @return bool
	 */
	protected function serverEmbedsInHeader(): bool {
		return ($this->embedsInHeader ?? parent::serverEmbedsInHeader());
	}//end serverEmbedsInHeader()

	/**
	 * The HTML as this server's message would take it.
	 *
	 * @return string
	 */
	public function heldInlineImages(): array {
		// getInlineImages() exists from Nextcloud 34 on; before that nothing is held.
		if (method_exists(EMailTemplate::class, 'getInlineImages') === true) {
			return $this->getInlineImages();
		}

		return $this->inlineImages ?? [];
	}//end heldInlineImages()

	public function messageHtml(): string {
		if (method_exists(EMailTemplate::class, 'renderHtmlWithInlineImages') === true) {
			return $this->renderHtmlWithInlineImages();
		}

		return $this->renderHtml();
	}//end messageHtml()
}//end class

/**
 * Test seam: a template whose service lookup appends to the HTML, so the
 * parent's closing tail is no longer the last thing in the body when the
 * compliance footer is spliced in.
 */
class TailLosingNLDesignEMailTemplate extends TestableNLDesignEMailTemplate {

	/**
	 * Append a trailer, then answer the stubbed service.
	 *
	 * @return EmailThemingService|null The stubbed service.
	 */
	protected function getEmailThemingService(): ?EmailThemingService {
		$this->htmlBody .= '<!--trailer-->';

		return parent::getEmailThemingService();
	}//end getEmailThemingService()
}//end class

/**
 * Unit tests for NLDesignEMailTemplate.
 */
class NLDesignEMailTemplateTest extends TestCase {

	/**
	 * The theming defaults mock.
	 *
	 * @var Defaults
	 */
	private Defaults $themingDefaults;

	/**
	 * The URL generator mock.
	 *
	 * @var IURLGenerator
	 */
	private IURLGenerator $urlGenerator;

	/**
	 * The l10n factory mock.
	 *
	 * @var IFactory
	 */
	private IFactory $l10nFactory;

	/**
	 * Set up shared constructor-argument mocks before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->themingDefaults = $this->createMock(originalClassName: Defaults::class);
		$this->themingDefaults->method('getDefaultColorPrimary')->willReturn('#0082c9');
		$this->themingDefaults->method('getDefaultTextColorPrimary')->willReturn('#ffffff');
		$this->themingDefaults->method('getLogo')->willReturn('/core/img/logo/logo.svg');
		$this->themingDefaults->method('getName')->willReturn('Nextcloud');
		$this->themingDefaults->method('getSlogan')->willReturn('');

		$this->urlGenerator = $this->createMock(originalClassName: IURLGenerator::class);
		$this->urlGenerator->method('getAbsoluteURL')->willReturnCallback(
			fn (string $url) => 'https://cloud.example.com' . $url
		);

		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('t')->willReturnCallback(fn (string $text, $params = []) => $text);

		$this->l10nFactory = $this->createMock(originalClassName: IFactory::class);
		$this->l10nFactory->method('get')->willReturn($l10n);
	}//end setUp()

	/**
	 * Build a testable branded template, stubbed with the given service.
	 *
	 * @param EmailThemingService|null $service The stubbed service, or null.
	 *
	 * @return TestableNLDesignEMailTemplate The template under test.
	 */
	private function makeTemplate(?EmailThemingService $service): TestableNLDesignEMailTemplate {
		$template = new TestableNLDesignEMailTemplate(
			$this->themingDefaults,
			$this->urlGenerator,
			$this->l10nFactory,
			32,
			32,
			'test',
			[]
		);
		$template->setStubService($service);

		return $template;
	}//end makeTemplate()

	/**
	 * Build a stock EMailTemplate with the same constructor arguments, for
	 * byte-identical fallback comparison.
	 *
	 * @return EMailTemplate The stock template.
	 */
	private function makeStockTemplate(): EMailTemplate {
		return new EMailTemplate(
			$this->themingDefaults,
			$this->urlGenerator,
			$this->l10nFactory,
			32,
			32,
			'test',
			[]
		);
	}//end makeStockTemplate()

	/**
	 * Whether this server embeds a mail's images (Nextcloud 34 and later).
	 *
	 * Older servers have no inline-image API, so their mails keep every logo linked.
	 *
	 * @return bool
	 */
	private static function serverInlinesImages(): bool {
		return method_exists(EMailTemplate::class, 'getInlineImages') === true;
	}//end serverInlinesImages()

	/**
	 * Configure the instance logo's bytes where the server can read them.
	 *
	 * @return void
	 */
	private function instanceLogoBytes(): void {
		if (method_exists(Defaults::class, 'getLogoImage') === true) {
			$this->themingDefaults->method('getLogoImage')->willReturn(['content' => 'instance', 'mimeType' => 'image/png']);
		}
	}//end instanceLogoBytes()

	/**
	 * On a server without inline images the logo stays linked and nothing is held.
	 *
	 * @param TestableNLDesignEMailTemplate $template The template, its header added.
	 * @param string                        $url      The logo URL the mail must link.
	 *
	 * @return void
	 */
	private function assertLinkedOnOlderServer(TestableNLDesignEMailTemplate $template, string $url): void {
		$html = $template->messageHtml();
		$this->assertStringContainsString(needle: 'src="' . $url . '"', haystack: $html);
		$this->assertStringNotContainsString(needle: 'cid:logo', haystack: $html);
		$this->assertSame(expected: [], actual: $template->heldInlineImages());
	}//end assertLinkedOnOlderServer()

	/**
	 * (a) Header and body button markup use the active token set's color
	 * and the absolute logo URL.
	 *
	 * @return void
	 */
	public function testHeaderAndButtonUseActiveTokenSetTheme(): void {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getActiveEmailTheme')->willReturn(
			[
				'primaryColor' => '#154273',
				'primaryTextColor' => '#ffffff',
				'logoUrl' => 'https://cloud.example.com/apps/thematiq/img/logos/test.svg',
			]
		);
		$service->method('getFooterConfig')->willReturn(['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => '']);

		$template = $this->makeTemplate(service: $service);
		$template->setSubject('Test');
		$template->addHeader();
		$template->addHeading('Heading');
		$template->addBodyText('Body text');
		$template->addBodyButton('Click', 'https://example.org/action');
		$template->addFooter();

		$html = $template->renderHtml();

		$this->assertStringContainsString(needle: '#154273', haystack: $html);
		$this->assertStringNotContainsString(needle: '#0082c9', haystack: $html);
		$this->assertStringContainsString(needle: 'https://cloud.example.com/apps/thematiq/img/logos/test.svg', haystack: $html);
	}//end testHeaderAndButtonUseActiveTokenSetTheme()

	/**
	 * A template with a branded header, over a service answering the given logo and image.
	 *
	 * @param string|null $logoUrl The theme's logo URL.
	 * @param array{content: string, mimeType: string}|null $image The logo's bytes.
	 *
	 * @return TestableNLDesignEMailTemplate The template, its header added.
	 */
	private function brandedTemplate(?string $logoUrl, ?array $image): TestableNLDesignEMailTemplate {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getActiveEmailTheme')->willReturn(['primaryColor' => '#154273', 'primaryTextColor' => '#ffffff', 'logoUrl' => $logoUrl]);
		$service->method('getActiveEmailLogoImage')->willReturn($image);
		$service->method('getFooterConfig')->willReturn(['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => '']);
		$template = $this->makeTemplate(service: $service);
		$template->addHeader();

		return $template;
	}//end brandedTemplate()

	/**
	 * A branded logo is embedded, replacing its link, with the set's own bytes.
	 *
	 * @return void
	 */
	public function testABrandedLogoIsEmbedded(): void {
		$url = 'https://cloud.example.com/apps/thematiq/img/logos/test.svg';
		$template = $this->brandedTemplate(logoUrl: $url, image: ['content' => '<svg/>', 'mimeType' => 'image/svg+xml']);
		if (self::serverInlinesImages() === false) {
			$this->assertLinkedOnOlderServer(template: $template, url: $url);
			return;
		}

		$html = $template->messageHtml();

		$this->assertStringContainsString(needle: 'src="cid:logo"', haystack: $html);
		$this->assertStringNotContainsString(needle: $url, haystack: $html);
		$this->assertStringContainsString(needle: ' width="32" height="32"', haystack: $html);
		$this->assertSame(expected: [['name' => 'logo', 'content' => '<svg/>', 'mimeType' => 'image/svg+xml']], actual: $template->heldInlineImages());
	}//end testABrandedLogoIsEmbedded()

	/**
	 * A branded logo whose bytes cannot be read stays a link.
	 *
	 * @return void
	 */
	public function testAnUnreadableBrandedLogoStaysLinked(): void {
		$url = 'https://cloud.example.com/apps/thematiq/img/logos/test.svg';
		$template = $this->brandedTemplate(logoUrl: $url, image: null);

		$this->assertStringContainsString(needle: 'src="' . $url . '"', haystack: $template->messageHtml());
		$this->assertSame(expected: [], actual: $template->heldInlineImages());
	}//end testAnUnreadableBrandedLogoStaysLinked()

	/**
	 * A branded header without a logo of its own embeds the instance's logo, not the set's bytes.
	 *
	 * @return void
	 */
	public function testABrandedHeaderWithoutALogoEmbedsTheInstanceLogo(): void {
		$this->instanceLogoBytes();
		$template = $this->brandedTemplate(logoUrl: null, image: ['content' => 'wrong', 'mimeType' => 'image/png']);
		if (self::serverInlinesImages() === false) {
			$this->assertLinkedOnOlderServer(template: $template, url: 'https://cloud.example.com/core/img/logo/logo.svg');
			return;
		}

		$this->assertStringContainsString(needle: 'src="cid:logo"', haystack: $template->messageHtml());
		$this->assertSame(expected: 'instance', actual: $template->heldInlineImages()[0]['content']);
	}//end testABrandedHeaderWithoutALogoEmbedsTheInstanceLogo()

	/**
	 * On a server that attaches without asking, the header itself refers to the embedded logo.
	 *
	 * @return void
	 */
	public function testAHeaderEmbedsOnAServerThatAttachesWithoutAsking(): void {
		$url = 'https://cloud.example.com/apps/thematiq/img/logos/test.svg';
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$theme = ['primaryColor' => '#154273', 'primaryTextColor' => '#ffffff', 'logoUrl' => $url];
		$service->method('getActiveEmailTheme')->willReturn($theme);
		$service->method('getActiveEmailLogoImage')->willReturn(['content' => '<svg/>', 'mimeType' => 'image/svg+xml']);
		$template = $this->makeTemplate(service: $service);
		$template->setEmbedsInHeader(embeds: true);
		$template->addHeader();

		$html = $template->renderHtml();

		$this->assertStringContainsString(needle: 'src="cid:logo"', haystack: $html);
		$this->assertStringNotContainsString(needle: $url, haystack: $html);
		$this->assertSame(expected: '<svg/>', actual: $template->heldInlineImages()[0]['content']);
	}//end testAHeaderEmbedsOnAServerThatAttachesWithoutAsking()

	/**
	 * On such a server a logo without bytes stays a link, and nothing is attached.
	 *
	 * @return void
	 */
	public function testAHeaderKeepsTheLinkWithoutBytes(): void {
		$url = 'https://cloud.example.com/apps/thematiq/img/logos/test.svg';
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$theme = ['primaryColor' => '#154273', 'primaryTextColor' => '#ffffff', 'logoUrl' => $url];
		$service->method('getActiveEmailTheme')->willReturn($theme);
		$service->method('getActiveEmailLogoImage')->willReturn(null);
		$template = $this->makeTemplate(service: $service);
		$template->setEmbedsInHeader(embeds: true);
		$template->addHeader();

		$this->assertStringContainsString(needle: 'src="' . $url . '"', haystack: $template->renderHtml());
		$this->assertSame(expected: [], actual: $template->heldInlineImages());
	}//end testAHeaderKeepsTheLinkWithoutBytes()

	/**
	 * A stock header is still embedded by the parent.
	 *
	 * @return void
	 */
	public function testAStockHeaderIsEmbeddedByTheParent(): void {
		$this->instanceLogoBytes();
		$template = $this->makeTemplate(service: null);
		$template->addHeader();
		if (self::serverInlinesImages() === false) {
			$this->assertLinkedOnOlderServer(template: $template, url: 'https://cloud.example.com/core/img/logo/logo.svg');
			return;
		}

		$this->assertStringContainsString(needle: 'src="cid:logo"', haystack: $template->messageHtml());
		$this->assertSame(expected: 'instance', actual: $template->heldInlineImages()[0]['content']);
	}//end testAStockHeaderIsEmbeddedByTheParent()

	/**
	 * A failing logo read leaves the mail intact, the logo linked.
	 *
	 * @return void
	 */
	public function testAFailingLogoReadStaysLinked(): void {
		$url = 'https://cloud.example.com/apps/thematiq/img/logos/test.svg';
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getActiveEmailTheme')->willReturn(['primaryColor' => '#154273', 'primaryTextColor' => '#ffffff', 'logoUrl' => $url]);
		$service->method('getActiveEmailLogoImage')->willThrowException(new \RuntimeException('store down'));
		$template = $this->makeTemplate(service: $service);
		$template->addHeader();

		$this->assertStringContainsString(needle: 'src="' . $url . '"', haystack: $template->messageHtml());
		$this->assertSame(expected: [], actual: $template->heldInlineImages());
	}//end testAFailingLogoReadStaysLinked()

	/**
	 * A body button takes the active token set's colours on its own, without a header.
	 *
	 * @return void
	 */
	public function testBodyButtonUsesActiveTokenSetColours(): void {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getActiveEmailTheme')->willReturn(['primaryColor' => '#154273', 'primaryTextColor' => '#fefefe', 'logoUrl' => null]);
		$service->method('getFooterConfig')->willReturn(['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => '']);

		$template = $this->makeTemplate(service: $service);
		$template->addBodyButton('Click', 'https://example.org/action');
		$html = $template->renderHtml();

		$this->assertStringContainsString(needle: '#154273', haystack: $html);
		$this->assertStringContainsString(needle: '#fefefe', haystack: $html);
		$this->assertStringNotContainsString(needle: '#0082c9', haystack: $html);
	}//end testBodyButtonUsesActiveTokenSetColours()

	/**
	 * (b) Configured footer org name and both URLs appear in the HTML part
	 * AND as plain lines in renderText().
	 *
	 * @return void
	 */
	public function testFooterConfigRendersInBothParts(): void {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getActiveEmailTheme')->willReturn(null);
		$service->method('getFooterConfig')->willReturn(
			[
				'orgName' => 'Gemeente Voorbeeld',
				'accessibilityUrl' => 'https://voorbeeld.nl/toegankelijkheid',
				'privacyUrl' => 'https://voorbeeld.nl/privacy',
			]
		);

		$template = $this->makeTemplate(service: $service);
		$template->addHeader();
		$template->addFooter();

		$html = $template->renderHtml();
		$text = $template->renderText();

		$this->assertStringContainsString(needle: 'Gemeente Voorbeeld', haystack: $html);
		$this->assertStringContainsString(needle: 'https://voorbeeld.nl/toegankelijkheid', haystack: $html);
		$this->assertStringContainsString(needle: 'https://voorbeeld.nl/privacy', haystack: $html);

		$this->assertStringContainsString(needle: 'Gemeente Voorbeeld', haystack: $text);
		$this->assertStringContainsString(needle: 'https://voorbeeld.nl/toegankelijkheid', haystack: $text);
		$this->assertStringContainsString(needle: 'https://voorbeeld.nl/privacy', haystack: $text);
	}//end testFooterConfigRendersInBothParts()

	/**
	 * (c) With the service resolver returning null, HTML and plain output
	 * are byte-identical to a stock EMailTemplate render — the fallback proof.
	 *
	 * @return void
	 */
	public function testNullServiceFallsBackToStockRendering(): void {
		$branded = $this->makeTemplate(service: null);
		$stock = $this->makeStockTemplate();

		foreach ([$branded, $stock] as $tpl) {
			$tpl->setSubject('Test');
			$tpl->addHeader();
			$tpl->addHeading('Heading');
			$tpl->addBodyText('Body text');
			$tpl->addBodyButton('Click', 'https://example.org/action');
			$tpl->addFooter();
		}

		$this->assertSame(expected: $stock->renderHtml(), actual: $branded->renderHtml());
		$this->assertSame(expected: $stock->renderText(), actual: $branded->renderText());
	}//end testNullServiceFallsBackToStockRendering()

	/**
	 * (d) The plain-text part of a full email (header/heading/body/button/
	 * footer) still contains the button URL and the standard footer text —
	 * plain part stays intact, no HTML leakage.
	 *
	 * @return void
	 */
	public function testPlainTextPartStaysIntact(): void {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getActiveEmailTheme')->willReturn(
			[
				'primaryColor' => '#154273',
				'primaryTextColor' => '#ffffff',
				'logoUrl' => null,
			]
		);
		$service->method('getFooterConfig')->willReturn(['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => '']);

		$template = $this->makeTemplate(service: $service);
		$template->addHeader();
		$template->addHeading('Heading');
		$template->addBodyText('Body text');
		$template->addBodyButton('Click here', 'https://example.org/action');
		$template->addFooter();

		$text = $template->renderText();

		$this->assertStringContainsString(needle: 'https://example.org/action', haystack: $text);
		$this->assertStringContainsString(needle: 'Nextcloud', haystack: $text);
		$this->assertStringNotContainsString(needle: '<', haystack: $text);
	}//end testPlainTextPartStaysIntact()

	/**
	 * (e) Footer values containing markup/quotes are HTML-escaped in the
	 * HTML part, never rendered as live markup.
	 *
	 * @return void
	 */
	public function testFooterValuesAreOutputEncoded(): void {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getActiveEmailTheme')->willReturn(null);
		$service->method('getFooterConfig')->willReturn(
			[
				'orgName' => '<script>alert(1)</script>',
				'accessibilityUrl' => 'https://voorbeeld.nl/a"onclick="x',
				'privacyUrl' => 'https://voorbeeld.nl/p"onmouseover="y',
			]
		);

		$template = $this->makeTemplate(service: $service);
		$template->addHeader();
		$template->addFooter();

		$html = $template->renderHtml();

		$this->assertStringNotContainsString(needle: '<script>', haystack: $html);
		$this->assertStringContainsString(needle: '&lt;script&gt;', haystack: $html);
		$this->assertStringNotContainsString(needle: '"onclick="x"', haystack: $html);
		$this->assertStringNotContainsString(needle: '"onmouseover="y"', haystack: $html);
	}//end testFooterValuesAreOutputEncoded()
	/**
	 * Golden: the exact HTML and plain text of branded mails with every kind of button, and of the stock fallback.
	 *
	 * Recorded on the code before the split as hashes of both parts, so any changed byte fails.
	 *
	 * @return void
	 */
	public function testTheBrandedMailGolden(): void {
		$compose = function (?array $theme, array $footer): string {
			$service = $this->createMock(originalClassName: EmailThemingService::class);
			$service->method('getActiveEmailTheme')->willReturn($theme);
			$service->method('getFooterConfig')->willReturn($footer);
			$template = ($theme === null && $footer === []) ? $this->makeStockTemplate() : $this->makeTemplate(service: $service);
			$template->setSubject('Golden');
			$template->addHeader();
			$template->addHeader();
			$template->addHeading('Heading <b>');
			$template->addBodyListItem('Item');
			$template->addBodyButton('Click & go', 'https://example.org/a');
			$template->addBodyButton('<i>raw</i>', 'https://example.org/b', 'Raw plain');
			$template->addBodyButton('No plain', 'https://example.org/c', false);
			$template->addBodyListItem('Second list');
			$template->addBodyButtonGroup('Left & 1', 'https://example.org/l', 'Right < 2', 'https://example.org/r');
			$template->addBodyButtonGroup('<b>L</b>', 'https://example.org/l2', '<b>R</b>', 'https://example.org/r2', 'L plain', 'R plain');
			$template->addFooter();
			$template->addFooter('again');
			$template->addBodyButton('After footer', 'https://example.org/z');
			$template->addBodyButtonGroup('After', 'https://example.org/z1', 'Footer', 'https://example.org/z2');

			return substr(hash('sha256', $template->renderHtml()), 0, 12) . ' ' . substr(hash('sha256', $template->renderText()), 0, 12);
		};

		$theme = ['primaryColor' => '#154273', 'primaryTextColor' => '#fefefe', 'logoUrl' => 'https://cloud.example.com/apps/thematiq/img/logos/test.svg'];
		$footer = ['orgName' => 'Gemeente & Co', 'accessibilityUrl' => 'https://voorbeeld.nl/a11y', 'privacyUrl' => ''];
		$empty = ['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => ''];
		$actual = [
			'branded with footer' => $compose($theme, $footer),
			'branded without a logo' => $compose(['logoUrl' => null] + $theme, $empty),
			'footer only' => $compose(null, $footer),
			'stock' => $compose(null, []),
			'unbranded through the service' => $compose(null, $empty),
		];

		$this->assertSame(
			expected: [
				'branded with footer' => 'ecac28996d8d 41c0c7bf51c7',
				'branded without a logo' => 'b5bedad2a5d8 4b430318f965',
				'footer only' => 'f99c73aa65d6 41c0c7bf51c7',
				'stock' => '24e09df429e2 4b430318f965',
				'unbranded through the service' => '24e09df429e2 4b430318f965',
			],
			actual: $actual
		);
	}//end testTheBrandedMailGolden()
	/**
	 * Without a booted server the real service lookup fails, and the template falls back to the stock header.
	 *
	 * @return void
	 */
	public function testRealServiceLookupFailureFallsBackToStock(): void {
		$branded = new NLDesignEMailTemplate($this->themingDefaults, $this->urlGenerator, $this->l10nFactory, 32, 32, 'test', []);
		$stock = $this->makeStockTemplate();
		foreach ([$branded, $stock] as $tpl) {
			$tpl->addHeader();
		}

		$this->assertSame(expected: $stock->renderHtml(), actual: $branded->renderHtml());
	}//end testRealServiceLookupFailureFallsBackToStock()

	/**
	 * A theme lookup that throws falls back to the stock header; a footer lookup that throws adds no compliance block.
	 *
	 * @return void
	 */
	public function testThrowingServiceFallsBackToStock(): void {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->expects($this->once())->method('getActiveEmailTheme')->willThrowException(new \RuntimeException('theme'));
		$service->expects($this->once())->method('getFooterConfig')->willThrowException(new \RuntimeException('footer'));

		$branded = $this->makeTemplate(service: $service);
		$stock = $this->makeStockTemplate();
		foreach ([$branded, $stock] as $tpl) {
			$tpl->addHeader();
			$tpl->addBodyText('Body');
			$tpl->addFooter();
		}

		$this->assertSame(expected: $stock->renderHtml(), actual: $branded->renderHtml());
		$this->assertSame(expected: $stock->renderText(), actual: $branded->renderText());
	}//end testThrowingServiceFallsBackToStock()

	/**
	 * A branded header without known logo dimensions carries no size attributes.
	 *
	 * @return void
	 */
	public function testBrandedHeaderWithoutLogoDimensionsHasNoSizeAttributes(): void {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getActiveEmailTheme')->willReturn(['primaryColor' => '#154273', 'primaryTextColor' => '#ffffff', 'logoUrl' => 'https://cloud.example.com/l.svg']);
		$template = new TestableNLDesignEMailTemplate($this->themingDefaults, $this->urlGenerator, $this->l10nFactory, null, null, 'test', []);
		$template->setStubService($service);
		$template->setEmbedsInHeader(false);
		$template->addHeader();

		$html = $template->renderHtml();

		$this->assertStringContainsString(needle: 'src="https://cloud.example.com/l.svg"', haystack: $html);
		$this->assertStringNotContainsString(needle: ' width="', haystack: $html);
		$this->assertStringContainsString(needle: '#154273', haystack: $html);
	}//end testBrandedHeaderWithoutLogoDimensionsHasNoSizeAttributes()

	/**
	 * When the HTML no longer ends with the parent's tail, the compliance block is appended at the end.
	 *
	 * @return void
	 */
	public function testComplianceIsAppendedWhenTailMissing(): void {
		$service = $this->createMock(originalClassName: EmailThemingService::class);
		$service->method('getFooterConfig')->willReturn(['orgName' => 'Gemeente Test', 'accessibilityUrl' => '', 'privacyUrl' => '']);
		$template = new TailLosingNLDesignEMailTemplate($this->themingDefaults, $this->urlGenerator, $this->l10nFactory, 32, 32, 'test', []);
		$template->setStubService($service);
		$template->addFooter();

		$html = $template->renderHtml();
		$trailer = strpos($html, '<!--trailer-->');
		$org = strpos($html, 'Gemeente Test');

		$this->assertNotFalse(condition: $trailer);
		$this->assertNotFalse(condition: $org);
		$this->assertGreaterThan(expected: $trailer, actual: $org);
		$this->assertStringEndsNotWith(suffix: '</body></html>', string: $html);
	}//end testComplianceIsAppendedWhenTailMissing()
}//end class
