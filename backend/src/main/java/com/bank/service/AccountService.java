package com.bank.service;

import com.bank.entity.Account;
import com.bank.entity.AccountState;
import com.bank.entity.AccountType;
import com.bank.entity.User;
import com.bank.repository.AccountRepository;
import com.bank.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;
import java.util.Random;

@Service
public class AccountService {
    private static final Logger logger = LoggerFactory.getLogger(AccountService.class);

    private final AccountRepository accountRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    @Autowired
    public AccountService(AccountRepository accountRepository, UserRepository userRepository, AuditLogService auditLogService) {
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    @CacheEvict(value = "userAccounts", key = "#userId")
    public Account createAccount(Long userId, AccountType type, BigDecimal initialDeposit) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));

        if (initialDeposit.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Initial deposit cannot be negative");
        }

        String accountNumber = generateUniqueAccountNumber();

        Account account = Account.builder()
                .accountNumber(accountNumber)
                .balance(initialDeposit)
                .type(type)
                .state(AccountState.ACTIVE)
                .user(user)
                .build();

        Account savedAccount = accountRepository.save(account);
        logger.info("Created account {} of type {} for user ID: {}", accountNumber, type, userId);
        auditLogService.log(userId, "ACCOUNT_CREATED", "Account Number: " + accountNumber + ", Balance: " + initialDeposit, "0.0.0.0");
        return savedAccount;
    }

    @Cacheable(value = "userAccounts", key = "#userId")
    public List<Account> getAccountsByUserId(Long userId) {
        logger.debug("Fetching accounts from database for user ID: {}", userId);
        return accountRepository.findByUserId(userId);
    }

    public Account getAccountById(Long accountId, Long currentUserId, boolean isAdmin) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new IllegalArgumentException("Account not found with ID: " + accountId));

        if (!isAdmin && !account.getUser().getId().equals(currentUserId)) {
            logger.warn("Unauthorized access attempt to account ID: {} by user ID: {}", accountId, currentUserId);
            throw new AccessDeniedException("You do not have permission to view this account");
        }

        return account;
    }

    public Account getAccountByNumber(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new IllegalArgumentException("Account not found with number: " + accountNumber));
    }

    @Transactional
    @CacheEvict(value = "userAccounts", key = "#userId")
    public void freezeAccount(Long accountId, Long userId) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new IllegalArgumentException("Account not found with ID: " + accountId));

        account.setState(AccountState.FROZEN);
        accountRepository.save(account);

        logger.info("Account {} has been frozen", account.getAccountNumber());
        auditLogService.log(userId, "ACCOUNT_FROZEN", "Account number: " + account.getAccountNumber(), "0.0.0.0");
    }

    @Transactional
    @CacheEvict(value = "userAccounts", key = "#userId")
    public void unfreezeAccount(Long accountId, Long userId) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new IllegalArgumentException("Account not found with ID: " + accountId));

        account.setState(AccountState.ACTIVE);
        accountRepository.save(account);

        logger.info("Account {} has been unfrozen", account.getAccountNumber());
        auditLogService.log(userId, "ACCOUNT_UNFROZEN", "Account number: " + account.getAccountNumber(), "0.0.0.0");
    }

    private String generateUniqueAccountNumber() {
        Random random = new Random();
        String number;
        do {
            long rawNumber = 1000000000L + random.nextInt(900000000);
            number = "ACCT" + rawNumber;
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }
}
