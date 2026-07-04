package com.bank.service;

import com.bank.entity.*;
import com.bank.event.TransactionCreatedEvent;
import com.bank.repository.AccountRepository;
import com.bank.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
public class TransactionService {
    private static final Logger logger = LoggerFactory.getLogger(TransactionService.class);

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final AuditLogService auditLogService;

    @Autowired
    private org.springframework.cache.CacheManager cacheManager;

    private void evictUserAccountsCache(Long userId) {
        if (userId != null && cacheManager != null) {
            org.springframework.cache.Cache cache = cacheManager.getCache("userAccounts");
            if (cache != null) {
                cache.evict(userId);
                logger.debug("Evicted userAccounts cache for user ID: {}", userId);
            }
        }
    }

    @Autowired
    public TransactionService(TransactionRepository transactionRepository, AccountRepository accountRepository,
                              ApplicationEventPublisher eventPublisher, AuditLogService auditLogService) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.eventPublisher = eventPublisher;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public Transaction initiateTransaction(Long currentUserId, String sourceNumber, String destNumber, 
                                           BigDecimal amount, TransactionType type, String description, 
                                           String ipAddress, int failedLogins24h) {
        
        logger.info("Initiating transaction type: {}, amount: {}", type, amount);

        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Transaction amount must be greater than zero");
        }

        Account source = null;
        Account destination = null;

        if (type == TransactionType.WITHDRAWAL || type == TransactionType.TRANSFER) {
            source = accountRepository.findByAccountNumber(sourceNumber)
                    .orElseThrow(() -> new IllegalArgumentException("Source account not found: " + sourceNumber));

            // Security check: must own source account
            if (!source.getUser().getId().equals(currentUserId)) {
                throw new AccessDeniedException("You do not own the source account");
            }

            if (source.getState() == AccountState.FROZEN) {
                throw new IllegalStateException("Source account is frozen and cannot transact");
            }

            if (source.getBalance().compareTo(amount) < 0) {
                throw new IllegalArgumentException("Insufficient funds in source account");
            }

            // Immediately debit source account (funds held)
            source.setBalance(source.getBalance().subtract(amount));
            accountRepository.save(source);
        }

        if (type == TransactionType.DEPOSIT || type == TransactionType.TRANSFER) {
            destination = accountRepository.findByAccountNumber(destNumber)
                    .orElseThrow(() -> new IllegalArgumentException("Destination account not found: " + destNumber));

            if (destination.getState() == AccountState.FROZEN) {
                throw new IllegalStateException("Destination account is frozen");
            }

            if (type == TransactionType.DEPOSIT) {
                // For direct deposits, we credit immediately (low fraud scenario)
                destination.setBalance(destination.getBalance().add(amount));
                accountRepository.save(destination);
            }
        }

        // Create transaction record
        Transaction transaction = Transaction.builder()
                .transactionId(UUID.randomUUID().toString())
                .sourceAccount(source)
                .destinationAccount(destination)
                .amount(amount)
                .type(type)
                .status(type == TransactionType.DEPOSIT ? TransactionStatus.SUCCESS : TransactionStatus.PENDING)
                .description(description)
                .build();

        Transaction savedTx = transactionRepository.save(transaction);
        logger.info("Transaction persisted: UUID={}, status={}", savedTx.getTransactionId(), savedTx.getStatus());
        
        auditLogService.log(currentUserId, "TRANSACTION_INITIATED", 
                String.format("Type: %s, Amount: %s, Source: %s, Dest: %s", type, amount, sourceNumber, destNumber), ipAddress);

        // If it's a transfer or withdrawal, publish TransactionCreatedEvent for async ML check
        if (type == TransactionType.TRANSFER || type == TransactionType.WITHDRAWAL) {
            eventPublisher.publishEvent(new TransactionCreatedEvent(
                    savedTx.getId(),
                    savedTx.getTransactionId(),
                    ipAddress,
                    failedLogins24h
            ));
            logger.debug("Published TransactionCreatedEvent for UUID: {}", savedTx.getTransactionId());
        }

        evictUserAccountsCache(currentUserId);
        return savedTx;
    }

    public Page<Transaction> getTransactionHistory(Long userId, Long accountId, Long currentUserId, boolean isAdmin, Pageable pageable) {
        if (accountId != null) {
            // Verify ownership
            Account account = accountRepository.findById(accountId)
                    .orElseThrow(() -> new IllegalArgumentException("Account not found"));
            if (!isAdmin && !account.getUser().getId().equals(currentUserId)) {
                throw new AccessDeniedException("Unauthorized account history access");
            }
            return transactionRepository.findAllByAccountId(accountId, pageable);
        }
        
        if (!isAdmin && !userId.equals(currentUserId)) {
            throw new AccessDeniedException("Unauthorized user history access");
        }
        return transactionRepository.findAllByUserId(userId, pageable);
    }

    public Optional<Transaction> getTransactionByUuid(String uuid) {
        return transactionRepository.findByTransactionId(uuid);
    }

    // Velocity logic for last hour transactions
    public long getTransactionCountInLastHour(Long accountId) {
        LocalDateTime oneHourAgo = LocalDateTime.now().minusHours(1);
        return transactionRepository.countBySourceAccountIdAndTimestampAfter(accountId, oneHourAgo);
    }
}
