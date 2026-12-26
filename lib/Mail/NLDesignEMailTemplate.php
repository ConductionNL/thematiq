<?php

/**
 * NL Design Email Template.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Mail
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/email-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Mail;

use OC\Mail\EMailTemplate;
use OCA\Thematiq\Service\EmailThemingService;
use ReflectionClass;

/**
 * Branded email template — extends the server's private EMailTemplate.
 *
 * Registered via the `mail_template_class` system config, read by
 * `OC\Mail\Mailer::makeTemplate()` (server checkout, `lib/private/Mail/Mailer.php`),
 * which is the platform's own sanctioned hook for deep mail branding: it
 * instantiates any class satisfying `is_a($class, \OC\Mail\EMailTemplate::class,
 * true)` and falls back to the stock template whenever the configured class
 * does not exist (app disabled, manifest missing) — extending the
 * private-namespace parent is therefore not a hack, it is the mechanism the
 * server provides and guards.
 *
 * The server constructs this class with a FIXED argument list (Defaults,
 * IURLGenerator, l10n IFactory, logo dimensions, emailId, data) — the
 * constructor is intentionally left untouched (inherited as-is). All
 * nldesign service resolution happens lazily inside the render methods, and
 * every resolution is wrapped so ANY failure (nldesign disabled mid-request,
 * unreadable manifest, DI failure) degrades to the parent's stock rendering
 * — a theming failure must never prevent an email from being built or sent.
 *
 * @spec openspec/specs/email-theming/spec.md
 */
class NLDesignEMailTemplate extends EMailTemplate {
	/**
	 * The logo URL a branded header used; empty when the header is the parent's.
	 *
	 * @var string
	 */
	private string $headerLogoUrl = '';

	/**
	 * Whether that logo is the token set's own rather than the instance's.
	 *
	 * @var bool
	 */
	private bool $headerLogoIsOwn = false;

	/**
	 * Lazily resolve the email theming service.
	 *
	 * Returns null on ANY failure so callers fall back to stock rendering.
	 * This resolver gates presentation fallback only (branded vs. stock mail
	 * markup) — it is never used for an authorization decision, so it is not
	 * subject to the unsafe-auth-resolver concern (a null return here can
	 * never widen access; at most it removes branding).
	 *
	 * Protected (not private) so unit tests can override this single seam to
	 * inject a stubbed EmailThemingService, instead of touching the live
	 * \OCP\Server container that the server calls this constructor from.
	 *
	 * @return EmailThemingService|null The service, or null on any failure.
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - Mailer::makeTemplate() constructs this class with a
	 * fixed argument list, so constructor injection is impossible; \OCP\Server::get() is the
	 * sanctioned lazy-resolution seam here.
	 */
	protected function getEmailThemingService(): ?EmailThemingService {
		try {
			// phpcs:ignore CustomSniffs.Nextcloud.NoServiceLocator.GlobalContainerLookup -- Not a DI-built class: the server's Mailer::makeTemplate() constructs this template with a fixed argument list, so there is no constructor to inject a container into.
			$service = \OCP\Server::get(EmailThemingService::class);
			if ($service instanceof EmailThemingService === false) {
				return null;
			}

			return $service;
		} catch (\Throwable $e) {
			return null;
		}
	}//end getEmailThemingService()

	/**
	 * Resolve the active token set's email theme, or null if unavailable.
	 *
	 * @return array{primaryColor: string, primaryTextColor: string, logoUrl: ?string}|null
	 *                                                                                      The resolved theme, or null when no service/active theme is
	 *                                                                                      available.
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	private function resolveTheme(): ?array {
		$service = $this->getEmailThemingService();
		if ($service === null) {
			return null;
		}

		try {
			return $service->getActiveEmailTheme();
		} catch (\Throwable $e) {
			return null;
		}
	}//end resolveTheme()

	/**
	 * Resolve the configured compliance footer, or null if unavailable.
	 *
	 * @return array{orgName: string, accessibilityUrl: string, privacyUrl: string}|null
	 *                                                                                   The footer config, or null when no service is available.
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	private function resolveFooterConfig(): ?array {
		$service = $this->getEmailThemingService();
		if ($service === null) {
			return null;
		}

		try {
			return $service->getFooterConfig();
		} catch (\Throwable $e) {
			return null;
		}
	}//end resolveFooterConfig()

	/**
	 * Whether a resolved footer config has at least one non-empty value.
	 *
	 * @param array{orgName: string, accessibilityUrl: string, privacyUrl: string} $footerConfig The footer config.
	 *
	 * @return bool True when at least one field is non-empty.
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	private function hasFooterValues(array $footerConfig): bool {
		return ($footerConfig['orgName'] ?? '') !== ''
			|| ($footerConfig['accessibilityUrl'] ?? '') !== ''
			|| ($footerConfig['privacyUrl'] ?? '') !== '';
	}//end hasFooterValues()

	/**
	 * Adds a header to the email.
	 *
	 * Branded with the active token set's primary color and logo when
	 * available; falls back to the parent's stock header (theme colors)
	 * otherwise.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	public function addHeader(): void {
		if ($this->headerAdded === true) {
			return;
		}

		$theme = $this->resolveTheme();
		if ($theme === null) {
			parent::addHeader();
			return;
		}

		$this->headerAdded = true;
		$this->appendBrandedHeader(theme: $theme);
	}//end addHeader()

	/**
	 * Write the branded header: the set's primary colour and its logo, else the instance logo.
	 *
	 * @param array<string, mixed> $theme The active email theme.
	 *
	 * @return void
	 */
	private function appendBrandedHeader(array $theme): void {
		$logoUrl = $this->brandedLogoUrl(theme: $theme);
		$this->headerLogoUrl = $logoUrl;
		$this->htmlBody .= vsprintf(
			$this->header,
			[
				$theme['primaryColor'],
				$this->headerLogoSource(logoUrl: $logoUrl),
				$this->themingDefaults->getName(),
				$this->logoSizeAttributes(),
			]
		);
	}//end appendBrandedHeader()

	/**
	 * The header logo's URL: the set's own, else the instance logo; remembers which it is.
	 *
	 * @param array<string, mixed> $theme The active email theme.
	 *
	 * @return string The absolute URL.
	 */
	private function brandedLogoUrl(array $theme): string {
		$logoUrl = (string)($theme['logoUrl'] ?? '');
		$this->headerLogoIsOwn = ($logoUrl !== '');
		if ($logoUrl === '') {
			$logoUrl = $this->urlGenerator->getAbsoluteURL($this->themingDefaults->getLogo(false));
		}

		return $logoUrl;
	}//end brandedLogoUrl()

	/**
	 * Whether the server attaches what getInlineImages() holds without asking for
	 * renderHtmlWithInlineImages(), so the header itself has to refer to the embedded logo.
	 *
	 * Released 35 servers do this. Later ones embed while rendering, and older ones embed nothing.
	 *
	 * @return bool True when the header embeds the logo.
	 */
	protected function serverEmbedsInHeader(): bool {
		$server = new ReflectionClass(EMailTemplate::class);

		return $server->hasMethod('getInlineImages') === true
			&& $server->hasMethod('renderHtmlWithInlineImages') === false;
	}//end serverEmbedsInHeader()

	/**
	 * What the header's image points at: the embedded logo on a server that expects it there, else the URL.
	 *
	 * @param string $logoUrl The logo's absolute URL.
	 *
	 * @return string The image source.
	 */
	private function headerLogoSource(string $logoUrl): string {
		if ($this->serverEmbedsInHeader() === false) {
			return $logoUrl;
		}

		$image = $this->headerLogoImage();
		if ($image === null) {
			return $logoUrl;
		}

		$this->inlineImages[] = ['name' => 'logo'] + $image;

		return 'cid:logo';
	}//end headerLogoSource()

	/**
	 * The logo's size attributes, so it displays nicely in Outlook; mirrors the parent's behaviour.
	 *
	 * @return string The attributes, or empty when the dimensions are unknown.
	 */
	private function logoSizeAttributes(): string {
		if ($this->logoWidth === null || $this->logoHeight === null) {
			return '';
		}

		return ' width="' . $this->logoWidth . '" height="' . $this->logoHeight . '"';
	}//end logoSizeAttributes()

	/**
	 * The HTML part with a branded header's logo embedded instead of linked.
	 *
	 * Where the server renders through this method, the parent replaces only the logo URL it
	 * wrote itself, kept in a private member, so a branded header has to do this itself.
	 *
	 * @return string The HTML; the caller attaches getInlineImages() afterwards.
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	public function renderHtmlWithInlineImages(): string {
		if ($this->headerLogoUrl === '') {
			return parent::renderHtmlWithInlineImages();
		}

		$html = $this->renderHtml();
		$this->inlineImages = [];
		$logoSrc = 'src="' . $this->headerLogoUrl . '"';
		$position = strpos($html, $logoSrc);
		$image = $this->headerLogoImage();
		if ($position === false || $image === null) {
			return $html;
		}

		$this->inlineImages[] = ['name' => 'logo'] + $image;

		return substr_replace($html, 'src="cid:logo"', $position, strlen($logoSrc));
	}//end renderHtmlWithInlineImages()

	/**
	 * The bytes of the logo a branded header shows.
	 *
	 * @return array{content: string, mimeType: string}|null The image, or null when it stays linked.
	 */
	private function headerLogoImage(): ?array {
		if ($this->headerLogoIsOwn === false) {
			return $this->themingDefaults->getLogoImage();
		}

		try {
			return $this->getEmailThemingService()?->getActiveEmailLogoImage();
		} catch (\Throwable $e) {
			return null;
		}
	}//end headerLogoImage()

	/**
	 * Adds a button to the body of the email.
	 *
	 * Branded with the active token set's primary color/text color when
	 * available; falls back to the parent's stock button otherwise. Reuses
	 * the parent's `$button` HEREDOC markup unchanged — only the substituted
	 * color values change.
	 *
	 * @param string $text Text of button (HTML-escaped unless $plainText given).
	 * @param string $url URL of button.
	 * @param string|false $plainText Text of button in plain text version, or false to omit.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	public function addBodyButton(string $text, string $url, $plainText = ''): void {
		$theme = $this->resolveTheme();
		if ($theme === null) {
			parent::addBodyButton(text: $text, url: $url, plainText: $plainText);
			return;
		}

		if ($this->footerAdded === true) {
			return;
		}

		$this->openBodyForButtons();
		$buttons = new BrandedMailButtons(theme: $theme);
		[$text, $plainText] = $buttons->texts(text: $text, plainText: $plainText);
		$this->htmlBody .= $buttons->button(template: $this->button, button: new MailButton(text: $text, url: $url));
		$this->plainBody .= $buttons->plainLine(plainText: $plainText, url: $url);
	}//end addBodyButton()

	/**
	 * Open the body and close a running list, as the parent does before a button.
	 *
	 * @return void
	 */
	private function openBodyForButtons(): void {
		$this->ensureBodyIsOpened();
		$this->ensureBodyListClosed();
	}//end openBodyForButtons()

	/**
	 * Adds a button group of two buttons to the body of the email.
	 *
	 * Branded analogously to addBodyButton() — the primary (left) button
	 * uses the token set's color/text color; the secondary (right) button
	 * keeps the parent's neutral styling.
	 *
	 * @param string $textLeft Text of left button.
	 * @param string $urlLeft URL of left button.
	 * @param string $textRight Text of right button.
	 * @param string $urlRight URL of right button.
	 * @param string $plainTextLeft Plain-text override for the left button.
	 * @param string $plainTextRight Plain-text override for the right button.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	public function addBodyButtonGroup(
		string $textLeft,
		string $urlLeft,
		string $textRight,
		string $urlRight,
		string $plainTextLeft = '',
		string $plainTextRight = '',
	): void {
		$this->addBrandedButtonGroup(given: [$textLeft, $urlLeft, $textRight, $urlRight, $plainTextLeft, $plainTextRight]);
	}//end addBodyButtonGroup()

	/**
	 * Adds the button group branded with the token set, or stock when no set applies.
	 *
	 * @param array<int, string> $given The six arguments of addBodyButtonGroup(), in order.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	private function addBrandedButtonGroup(array $given): void {
		[$textLeft, $urlLeft, $textRight, $urlRight, $plainTextLeft, $plainTextRight] = $given;
		$theme = $this->resolveTheme();
		if ($theme === null) {
			parent::addBodyButtonGroup(...$given);
			return;
		}

		if ($this->footerAdded === true) {
			return;
		}

		$this->appendBrandedButtonGroup(
			buttons: new BrandedMailButtons(theme: $theme),
			left: [new MailButton(text: $textLeft, url: $urlLeft), $plainTextLeft],
			right: [new MailButton(text: $textRight, url: $urlRight), $plainTextRight]
		);
	}//end addBrandedButtonGroup()

	/**
	 * Renders a branded button group and appends it to the HTML and plain-text body.
	 *
	 * @param BrandedMailButtons $buttons The branded renderer.
	 * @param array{0: MailButton, 1: string} $left The left button and its plain-text override.
	 * @param array{0: MailButton, 1: string} $right The right button and its plain-text override.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	private function appendBrandedButtonGroup(BrandedMailButtons $buttons, array $left, array $right): void {
		[$htmlLeft, $plainLeft] = $buttons->parts(button: $left[0], plainText: $left[1]);
		[$htmlRight, $plainRight] = $buttons->parts(button: $right[0], plainText: $right[1]);
		$this->openBodyForButtons();
		$this->htmlBody .= $buttons->group(template: $this->buttonGroup, buttons: new MailButtonPair(left: $htmlLeft, right: $htmlRight));
		$this->plainBody .= $buttons->groupPlain(buttons: new MailButtonPair(left: $plainLeft, right: $plainRight));
	}//end appendBrandedButtonGroup()

	/**
	 * Adds a logo and text to the footer, then appends the configured
	 * compliance block (organization name, accessibility statement link,
	 * privacy statement link) when at least one value is configured.
	 *
	 * Always calls the parent implementation first — when no footer values
	 * are configured (or the service is unavailable), the output is
	 * byte-identical to stock. When values ARE configured, the compliance
	 * block is spliced in BEFORE the parent's closing `$tail` (which closes
	 * `</body></html>`), so the appended markup stays inside a valid HTML
	 * document instead of trailing after the closing tag.
	 *
	 * @param string $text The footer text override (parent semantics unchanged).
	 * @param string|null $lang The language override (parent semantics unchanged).
	 *
	 * @return void
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 */
	public function addFooter(string $text = '', ?string $lang = null): void {
		if ($this->footerAdded === true) {
			return;
		}

		parent::addFooter(text: $text, lang: $lang);

		$footerConfig = $this->resolveFooterConfig();
		if ($footerConfig === null || $this->hasFooterValues(footerConfig: $footerConfig) === false) {
			return;
		}

		$this->appendCompliance(footerConfig: $footerConfig, lang: $lang);
	}//end addFooter()

	/**
	 * Write the compliance block into both parts, in the HTML before the parent's closing tail.
	 *
	 * @param array<string, string> $footerConfig The configured footer values.
	 * @param string|null $lang The language override.
	 *
	 * @return void
	 */
	private function appendCompliance(array $footerConfig, ?string $lang): void {
		$complianceHtml = (new ComplianceMailFooter())->html(footerConfig: $footerConfig, l10n: $this->l10nFactory->get('thematiq', $lang));
		$this->spliceBeforeTail(html: $complianceHtml);
		$this->plainBody .= (new ComplianceMailFooter())->plain(footerConfig: $footerConfig, l10n: $this->l10nFactory->get('thematiq', $lang));
	}//end appendCompliance()

	/**
	 * Put HTML before the parent's closing tail, or after everything when the tail is not there.
	 *
	 * @param string $html The HTML.
	 *
	 * @return void
	 */
	private function spliceBeforeTail(string $html): void {
		$complianceHtml = $html;
		$tailFound = str_ends_with($this->htmlBody, $this->tail);
		if ($tailFound === true) {
			$this->htmlBody = substr($this->htmlBody, 0, -strlen($this->tail)) . $complianceHtml . $this->tail;
		}

		if ($tailFound === false) {
			// Defensive: parent's tail marker not found verbatim (should not
			// happen given the current server implementation) — append
			// rather than silently drop the compliance block.
			$this->htmlBody .= $complianceHtml;
		}
	}//end spliceBeforeTail()

}//end class
