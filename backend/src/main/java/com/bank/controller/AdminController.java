package com.bank.controller;

import com.bank.dto.ApiResponse;
import com.bank.entity.*;
import com.bank.repository.AccountRepository;
import com.bank.repository.FraudPredictionRepository;
import com.bank.repository.TransactionRepository;
import com.bank.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final FraudPredictionRepository fraudPredictionRepository;

    @Autowired
    public AdminController(UserRepository userRepository, AccountRepository accountRepository, 
                           TransactionRepository transactionRepository, FraudPredictionRepository fraudPredictionRepository) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.fraudPredictionRepository = fraudPredictionRepository;
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<Page<User>>> getAllUsers(@RequestParam(defaultValue = "0") int page,
                                                               @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("username").ascending());
        Page<User> users = userRepository.findAll(pageable);
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    @GetMapping("/accounts")
    public ResponseEntity<ApiResponse<List<Account>>> getAllAccounts() {
        List<Account> accounts = accountRepository.findAll();
        return ResponseEntity.ok(ApiResponse.success(accounts));
    }

    @GetMapping("/fraud/predictions")
    public ResponseEntity<ApiResponse<Page<FraudPrediction>>> getFraudPredictions(@RequestParam(required = false) String riskLevel,
                                                                                  @RequestParam(defaultValue = "0") int page,
                                                                                  @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("timestamp").descending());
        Page<FraudPrediction> predictions;
        if (riskLevel != null && !riskLevel.isEmpty()) {
            predictions = fraudPredictionRepository.findByRiskLevel(riskLevel.toUpperCase(), pageable);
        } else {
            predictions = fraudPredictionRepository.findAll(pageable);
        }
        return ResponseEntity.ok(ApiResponse.success(predictions));
    }

    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSystemReports() {
        Map<String, Object> report = new HashMap<>();

        long totalTxCount = transactionRepository.count();
        long totalUsers = userRepository.count();
        long totalAccounts = accountRepository.count();

        long lowRiskCount = fraudPredictionRepository.countByRiskLevel("LOW");
        long mediumRiskCount = fraudPredictionRepository.countByRiskLevel("MEDIUM");
        long highRiskCount = fraudPredictionRepository.countByRiskLevel("HIGH");

        // Sum total balances and transfer volumes
        BigDecimal totalVolume = transactionRepository.findAll().stream()
                .filter(t -> t.getStatus() == TransactionStatus.SUCCESS)
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalBalances = accountRepository.findAll().stream()
                .map(Account::getBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        report.put("totalUsers", totalUsers);
        report.put("totalAccounts", totalAccounts);
        report.put("totalTransactionsCount", totalTxCount);
        report.put("totalSuccessVolume", totalVolume);
        report.put("totalAssetHoldings", totalBalances);
        
        Map<String, Long> fraudStats = new HashMap<>();
        fraudStats.put("LOW", lowRiskCount);
        fraudStats.put("MEDIUM", mediumRiskCount);
        fraudStats.put("HIGH", highRiskCount);
        report.put("fraudRiskDistribution", fraudStats);

        double fraudRate = totalTxCount > 0 ? (double) highRiskCount / totalTxCount : 0.0;
        report.put("fraudRate", fraudRate);

        return ResponseEntity.ok(ApiResponse.success(report));
    }
}
