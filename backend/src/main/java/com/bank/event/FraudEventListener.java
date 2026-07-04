package com.bank.event;

import com.bank.dto.MlPredictRequest;
import com.bank.dto.MlPredictResponse;
import com.bank.entity.*;
import com.bank.integration.MlServiceIntegration;
import com.bank.repository.AccountRepository;
import com.bank.repository.FraudPredictionRepository;
import com.bank.repository.NotificationRepository;
import com.bank.repository.TransactionRepository;
import com.bank.service.AuditLogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.stream.Collectors;

@Component
public class FraudEventListener {
    private static final Logger logger = LoggerFactory.getLogger(FraudEventListener.class);

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final FraudPredictionRepository fraudPredictionRepository;
    private final NotificationRepository notificationRepository;
    private final MlServiceIntegration mlServiceIntegration;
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
    public FraudEventListener(TransactionRepository transactionRepository, AccountRepository accountRepository,
                                FraudPredictionRepository fraudPredictionRepository, NotificationRepository notificationRepository,
                                MlServiceIntegration mlServiceIntegration, AuditLogService auditLogService) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.fraudPredictionRepository = fraudPredictionRepository;
        this.notificationRepository = notificationRepository;
        this.mlServiceIntegration = mlServiceIntegration;
        this.auditLogService = auditLogService;
    }

    @Async
    @EventListener
    @Transactional
    public void handleTransactionCreatedEvent(TransactionCreatedEvent event) {
        logger.info("Asynchronously processing TransactionCreatedEvent for ID: {}", event.getTransactionId());

        Optional<Transaction> txOpt = transactionRepository.findById(event.getTransactionId());
        if (txOpt.isEmpty()) {
            logger.error("Transaction not found for ID: {}", event.getTransactionId());
            return;
        }

        Transaction transaction = txOpt.get();
        Account source = transaction.getSourceAccount();
        Account destination = transaction.getDestinationAccount();

        // 1. Calculate Velocity
        LocalDateTime oneHourAgo = LocalDateTime.now().minusHours(1);
        long velocity = transactionRepository.countBySourceAccountIdAndTimestampAfter(source.getId(), oneHourAgo);

        // 2. Determine if International (mock logic: ends with "9" or description contains "intl")
        int isInternational = 0;
        if (destination != null) {
            String destNo = destination.getAccountNumber();
            if (destNo.endsWith("9") || 
               (transaction.getDescription() != null && transaction.getDescription().toLowerCase().contains("intl"))) {
                isInternational = 1;
            }
        }

        // 3. Construct ML Request
        // Standard Time metric: seconds elapsed in current day
        LocalDateTime now = LocalDateTime.now();
        double secondsOfDay = now.getHour() * 3600 + now.getMinute() * 60 + now.getSecond();

        MlPredictRequest mlRequest = MlPredictRequest.builder()
                .amount(transaction.getAmount().doubleValue())
                .time(secondsOfDay)
                .is_international(isInternational)
                .failed_logins_24h(event.getFailedLogins24h())
                .velocity_1h((int) velocity)
                .build();

        // 4. Call ML service
        MlPredictResponse mlResponse = mlServiceIntegration.predictFraud(mlRequest);

        // 5. Parse and persist prediction
        String factorsList = "";
        if (mlResponse.getExplanation() != null && mlResponse.getExplanation().getFactors() != null) {
            factorsList = mlResponse.getExplanation().getFactors().stream()
                    .map(f -> f.getFactor() + " (" + f.getImpact() + "): " + f.getDescription())
                    .collect(Collectors.joining("; "));
        }

        FraudPrediction prediction = FraudPrediction.builder()
                .transaction(transaction)
                .probability(mlResponse.getProbability())
                .predictionLabel(mlResponse.getPrediction())
                .riskLevel(mlResponse.getRisk_level())
                .modelVersion(mlResponse.getModelVersion())
                .factors(factorsList)
                .build();

        fraudPredictionRepository.save(prediction);
        logger.info("Saved FraudPrediction: Probability={}, Label={}, RiskLevel={}", 
                prediction.getProbability(), prediction.getPredictionLabel(), prediction.getRiskLevel());

        // 6. Handle Action based on Fraud Classification
        User user = source.getUser();
        
        if (mlResponse.getPrediction() == 1 || "HIGH".equalsIgnoreCase(mlResponse.getRisk_level())) {
            // FRAUD DETECTED -> Freeze account and flag transaction
            logger.warn("ML Service flagged transaction UUID {} as HIGH risk!", transaction.getTransactionId());

            transaction.setStatus(TransactionStatus.FLAGGED);
            transactionRepository.save(transaction);

            // Freeze the source account to lock out compromised sessions
            source.setState(AccountState.FROZEN);
            accountRepository.save(source);

            // Create notification alert
            String alertMessage = String.format("CRITICAL ALERT: A transaction of $%s was flagged as high-risk. " +
                    "Your account %s has been frozen for security. Please contact support.", 
                    transaction.getAmount().setScale(2, BigDecimal.ROUND_HALF_UP), source.getAccountNumber());
            
            notificationRepository.save(Notification.builder()
                    .user(user)
                    .message(alertMessage)
                    .read(false)
                    .build());

            auditLogService.log(user.getId(), "FRAUD_BLOCKED", 
                    "Suspicious transaction flagged. Account frozen. Factors: " + factorsList, event.getIpAddress());
            evictUserAccountsCache(user.getId());
        } else {
            // LEGITIMATE TRANSACTION -> Complete transfer
            logger.info("Transaction UUID {} cleared ML check. Processing transfer...", transaction.getTransactionId());

            transaction.setStatus(TransactionStatus.SUCCESS);
            transactionRepository.save(transaction);

            if (destination != null) {
                destination.setBalance(destination.getBalance().add(transaction.getAmount()));
                accountRepository.save(destination);
            }

            // Notify user of transfer completion
            String successMessage = String.format("Transfer of $%s from %s to %s completed successfully.", 
                    transaction.getAmount().setScale(2, BigDecimal.ROUND_HALF_UP), 
                    source.getAccountNumber(), 
                    destination != null ? destination.getAccountNumber() : "withdrawal");

            notificationRepository.save(Notification.builder()
                    .user(user)
                    .message(successMessage)
                    .read(false)
                    .build());
            
            // If it is a transfer, also notify the recipient!
            if (destination != null && !destination.getUser().getId().equals(user.getId())) {
                String receiveMessage = String.format("You received a transfer of $%s from %s.", 
                        transaction.getAmount().setScale(2, BigDecimal.ROUND_HALF_UP), source.getAccountNumber());
                notificationRepository.save(Notification.builder()
                        .user(destination.getUser())
                        .message(receiveMessage)
                        .read(false)
                        .build());
            }

            auditLogService.log(user.getId(), "TRANSACTION_SUCCESS", 
                    "Transaction completed successfully. ML score: " + mlResponse.getProbability(), event.getIpAddress());
            evictUserAccountsCache(user.getId());
            if (destination != null) {
                evictUserAccountsCache(destination.getUser().getId());
            }
        }
    }
}
