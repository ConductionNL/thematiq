<?php

/**
 * Unit tests for EmailLogoAddress: the absolute logo address a mail client loads.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/email-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\EmailLogoAddress;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCP\IURLGenerator;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Pins how a stored logo path becomes an absolute address.
 */
#[CoversClass(\OCA\Thematiq\Service\EmailLogoAddress::class)]
final class EmailLogoAddressTest extends TestCase {

	/**
	 * A URL generator that makes any relative address absolute on a fixed host.
	 *
	 * @return IURLGenerator
	 */
	private function urls(): IURLGenerator {
		$urls = $this->createMock(type: IURLGenerator::class);
		$urls->method('getAbsoluteURL')->willReturnCallback(
			static fn (string $url): string => 'https://cloud.example'.$url
		);
		$urls->method('imagePath')->willReturnCallback(
			static fn (string $app, string $image): string => '/apps/'.$app.'/img/'.$image
		);

		return $urls;
	}

	/**
	 * A missing or empty logo path has no address, and nothing is looked up.
	 *
	 * @return void
	 */
	public function testNoLogoPathHasNoAddress(): void {
		$subject = new EmailLogoAddress(urlGenerator: $this->urls(), files: null);

		self::assertNull(actual: $subject->urlOf(null));
		self::assertNull(actual: $subject->urlOf(''));
	}

	/**
	 * A shipped logo drops the img/ prefix before the image path is resolved.
	 *
	 * @return void
	 */
	public function testShippedLogoIsResolvedWithoutTheImgPrefix(): void {
		$subject = new EmailLogoAddress(urlGenerator: $this->urls(), files: null);

		self::assertSame(
			expected: 'https://cloud.example/apps/thematiq/img/logos/amsterdam.svg',
			actual: $subject->urlOf('img/logos/amsterdam.svg')
		);
		self::assertSame(
			expected: 'https://cloud.example/apps/thematiq/img/logos/amsterdam.svg',
			actual: $subject->urlOf('logos/amsterdam.svg')
		);
	}

	/**
	 * A shipped name the locator recognises is resolved as a shipped logo.
	 *
	 * @return void
	 */
	public function testShippedNameKnownToTheLocatorStaysShipped(): void {
		$files = $this->createMock(type: RuntimeFileLocator::class);
		$files->method('isShipped')->with('img/logos/denhaag.svg')->willReturn(true);
		$files->expects(self::never())->method('url');
		$subject = new EmailLogoAddress(urlGenerator: $this->urls(), files: $files);

		self::assertSame(
			expected: 'https://cloud.example/apps/thematiq/img/logos/denhaag.svg',
			actual: $subject->urlOf('img/logos/denhaag.svg')
		);
	}

	/**
	 * An uploaded logo takes the runtime file address, made absolute.
	 *
	 * @return void
	 */
	public function testUploadedLogoUsesTheRuntimeFileAddress(): void {
		$files = $this->createMock(type: RuntimeFileLocator::class);
		$files->method('isShipped')->with('upload-1.svg')->willReturn(false);
		$files->method('url')->with('upload-1.svg')->willReturn('/apps/thematiq/runtime/upload-1.svg');
		$subject = new EmailLogoAddress(urlGenerator: $this->urls(), files: $files);

		self::assertSame(expected: 'https://cloud.example/apps/thematiq/runtime/upload-1.svg', actual: $subject->urlOf('upload-1.svg'));
	}

	/**
	 * An uploaded logo whose file is gone has no address.
	 *
	 * @return void
	 */
	public function testUploadedLogoThatIsGoneHasNoAddress(): void {
		$files = $this->createMock(type: RuntimeFileLocator::class);
		$files->method('isShipped')->willReturn(false);
		$files->method('url')->willReturn(null);
		$subject = new EmailLogoAddress(urlGenerator: $this->urls(), files: $files);

		self::assertNull(actual: $subject->urlOf('upload-2.svg'));
	}

	/**
	 * A generator that cannot resolve the image gives no address instead of an error.
	 *
	 * @return void
	 */
	public function testAnUnresolvableShippedLogoHasNoAddress(): void {
		$urls = $this->createMock(type: IURLGenerator::class);
		$urls->method('imagePath')->willThrowException(new \RuntimeException('no such image'));
		$subject = new EmailLogoAddress(urlGenerator: $urls, files: null);

		self::assertNull(actual: $subject->urlOf('img/logos/gone.svg'));
	}
}
