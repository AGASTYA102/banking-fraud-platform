package com.bank.controller;

import com.bank.dto.ApiResponse;
import com.bank.entity.Account;
import com.bank.entity.AccountType;
import com.bank.security.UserDetailsImpl;
import com.bank.service.AccountService;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/accounts")
public class AccountController {

    private final AccountService accountService;

    @Autowired
    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Account>> createAccount(@NotNull @RequestParam AccountType type,
                                                              @NotNull @DecimalMin("0.00") @RequestParam BigDecimal initialDeposit,
                                                              Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Account account = accountService.createAccount(userDetails.getId(), type, initialDeposit);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Account created successfully", account));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Account>>> getAccounts(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        List<Account> accounts = accountService.getAccountsByUserId(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success(accounts));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Account>> getAccountDetails(@PathVariable Long id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        
        Account account = accountService.getAccountById(id, userDetails.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.success(account));
    }

    @PutMapping("/{id}/freeze")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> freezeAccount(@PathVariable Long id, Authentication authentication) {
        UserDetailsImpl adminDetails = (UserDetailsImpl) authentication.getPrincipal();
        accountService.freezeAccount(id, adminDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Account frozen successfully", null));
    }

    @PutMapping("/{id}/unfreeze")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> unfreezeAccount(@PathVariable Long id, Authentication authentication) {
        UserDetailsImpl adminDetails = (UserDetailsImpl) authentication.getPrincipal();
        accountService.unfreezeAccount(id, adminDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Account unfrozen successfully", null));
    }
}
