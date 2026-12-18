<?php

/**
 * The audits the token set list reports per set.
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
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use LogicException;
use Psr\Container\ContainerInterface;

/**
 * The shipped set contrast audit, the vocabulary completeness audit and the typeface audit.
 *
 * Built by the container with only the container itself (Application::register()),
 * so each audit service, and the contrast, parser and pair services behind it,
 * is resolved the first time a caller asks for it. TokenSetService is built on
 * many requests that never audit a set (the shell tokens, the document style,
 * the setup status, the e-mail theming); they no longer build the audit graph.
 * Tests hand the services in directly.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
final class TokenSetAudits {

	/**
	 * Whether the warnings store was resolved (or handed in) already.
	 *
	 * @var boolean
	 */
	private bool $storedResolved = false;

	/**
	 * Constructor.
	 *
	 * @param ShippedTokenSetAuditService|null $audit The shipped-set contrast audit service, or null to resolve it on first use.
	 * @param TokenSetVocabularyAuditService|null $vocabularyAudit The vocabulary-completeness audit service, or null to resolve it.
	 * @param TokenSetFontAuditService|null $fontAudit The typeface audit service, or null to resolve it.
	 * @param AuditWarningsStore|null $stored The warnings kept in app data, read on a local cache miss;
	 *                                        null without a container keeps them in the local cache only.
	 * @param ContainerInterface|null $container Resolves the services not handed in.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function __construct(
		private ShippedTokenSetAuditService|null $audit = null,
		private TokenSetVocabularyAuditService|null $vocabularyAudit = null,
		private TokenSetFontAuditService|null $fontAudit = null,
		private AuditWarningsStore|null $stored = null,
		private readonly ContainerInterface|null $container = null,
	) {
		$this->storedResolved = ($stored !== null || $container === null);
	}//end __construct()

	/**
	 * The shipped-set contrast audit service.
	 *
	 * @return ShippedTokenSetAuditService The service.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function audit(): ShippedTokenSetAuditService {
		if ($this->audit === null) {
			$this->audit = $this->resolve(class: ShippedTokenSetAuditService::class);
		}

		return $this->audit;
	}//end audit()

	/**
	 * The vocabulary-completeness audit service.
	 *
	 * @return TokenSetVocabularyAuditService The service.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function vocabularyAudit(): TokenSetVocabularyAuditService {
		if ($this->vocabularyAudit === null) {
			$this->vocabularyAudit = $this->resolve(class: TokenSetVocabularyAuditService::class);
		}

		return $this->vocabularyAudit;
	}//end vocabularyAudit()

	/**
	 * The typeface audit service.
	 *
	 * @return TokenSetFontAuditService The service.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function fontAudit(): TokenSetFontAuditService {
		if ($this->fontAudit === null) {
			$this->fontAudit = new TokenSetFontAuditService();
			if ($this->container !== null) {
				$this->fontAudit = $this->resolve(class: TokenSetFontAuditService::class);
			}
		}

		return $this->fontAudit;
	}//end fontAudit()

	/**
	 * The warnings kept in app data, or null when they are kept in the local cache only.
	 *
	 * @return AuditWarningsStore|null The store.
	 *
	 * @spec openspec/specs/token-sets/spec.md
	 */
	public function stored(): ?AuditWarningsStore {
		if ($this->storedResolved === false) {
			$this->stored = $this->resolve(class: AuditWarningsStore::class);
			$this->storedResolved = true;
		}

		return $this->stored;
	}//end stored()

	/**
	 * Resolve a service from the container.
	 *
	 * @param class-string<T> $class The service class.
	 *
	 * @return T The service.
	 *
	 * @throws LogicException When the service was neither handed in nor can be resolved.
	 *
	 * @template T of object
	 */
	private function resolve(string $class): object {
		if ($this->container === null) {
			throw new LogicException('TokenSetAudits: ' . $class . ' was not handed in and there is no container.');
		}

		$service = $this->container->get($class);
		if (($service instanceof $class) === false) {
			throw new LogicException('TokenSetAudits: the container did not answer ' . $class . '.');
		}

		return $service;
	}//end resolve()
}//end class
