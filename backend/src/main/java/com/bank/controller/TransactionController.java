package com.bank.controller;

import com.bank.dto.ApiResponse;
import com.bank.dto.TransactionRequestDto;
import com.bank.entity.Transaction;
import com.bank.repository.AuditLogRepository;
import com.bank.security.UserDetailsImpl;
import com.bank.service.TransactionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import com.bank.repository.FraudPredictionRepository;
import com.bank.entity.FraudPrediction;

@RestController
@RequestMapping("/transactions")
public class TransactionController {

    private final TransactionService transactionService;
    private final AuditLogRepository auditLogRepository;
    private final FraudPredictionRepository fraudPredictionRepository;

    @Autowired
    public TransactionController(TransactionService transactionService, AuditLogRepository auditLogRepository, FraudPredictionRepository fraudPredictionRepository) {
        this.transactionService = transactionService;
        this.auditLogRepository = auditLogRepository;
        this.fraudPredictionRepository = fraudPredictionRepository;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Transaction>> initiateTransaction(@Valid @RequestBody TransactionRequestDto requestDto,
                                                                        HttpServletRequest request,
                                                                        Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        String ipAddress = request.getRemoteAddr();

        // Query failed logins in last 24h for fraud modeling
        int failedLogins24h = (int) auditLogRepository.countByUserIdAndActionAndTimestampAfter(
                userDetails.getId(), "LOGIN_FAILED", LocalDateTime.now().minusDays(1));

        Transaction transaction = transactionService.initiateTransaction(
                userDetails.getId(),
                requestDto.getSourceAccountNumber(),
                requestDto.getDestinationAccountNumber(),
                requestDto.getAmount(),
                requestDto.getType(),
                requestDto.getDescription(),
                ipAddress,
                failedLogins24h
        );

        String message = transaction.getStatus().name().equals("SUCCESS") ? 
                         "Transaction processed successfully" : "Transaction pending fraud verification";

        return ResponseEntity.ok(ApiResponse.success(message, transaction));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<Page<Transaction>>> getHistory(@RequestParam(required = false) Long userId,
                                                                     @RequestParam(required = false) Long accountId,
                                                                     @RequestParam(defaultValue = "0") int page,
                                                                     @RequestParam(defaultValue = "10") int size,
                                                                     Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        Pageable pageable = PageRequest.of(page, size, Sort.by("timestamp").descending());
        
        // Default to current user if not specified and not admin
        Long targetUserId = userId;
        if (targetUserId == null && !isAdmin) {
            targetUserId = userDetails.getId();
        }

        Page<Transaction> transactions = transactionService.getTransactionHistory(
                targetUserId, accountId, userDetails.getId(), isAdmin, pageable);
                
        return ResponseEntity.ok(ApiResponse.success(transactions));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<Transaction>> searchTransaction(@RequestParam String uuid) {
        return transactionService.getTransactionByUuid(uuid)
                .map(tx -> ResponseEntity.ok(ApiResponse.success(tx)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/fraud/predictions")
    public ResponseEntity<ApiResponse<Page<FraudPrediction>>> getUserFraudPredictions(@RequestParam(defaultValue = "0") int page,
                                                                                      @RequestParam(defaultValue = "50") int size,
                                                                                      Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Pageable pageable = PageRequest.of(page, size, Sort.by("timestamp").descending());
        Page<FraudPrediction> predictions = fraudPredictionRepository.findByUserId(userDetails.getId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(predictions));
    }
}
