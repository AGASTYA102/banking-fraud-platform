package com.bank.service;

import com.bank.dto.JwtResponse;
import com.bank.dto.LoginRequest;
import com.bank.dto.SignupRequest;
import com.bank.dto.TokenRefreshResponse;
import com.bank.entity.RefreshToken;
import com.bank.entity.Role;
import com.bank.entity.RoleName;
import com.bank.entity.User;
import com.bank.repository.RoleRepository;
import com.bank.repository.UserRepository;
import com.bank.security.JwtUtils;
import com.bank.security.UserDetailsImpl;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AuthService {
    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder encoder;
    private final JwtUtils jwtUtils;
    private final RefreshTokenService refreshTokenService;
    private final AuditLogService auditLogService;

    @Value("${app.security.max-failed-logins:5}")
    private int maxFailedLogins;

    @Value("${app.security.lockout-duration-ms:900000}") // 15 minutes
    private long lockoutDurationMs;

    @Autowired
    public AuthService(AuthenticationManager authenticationManager, UserRepository userRepository,
                       RoleRepository roleRepository, PasswordEncoder encoder, JwtUtils jwtUtils,
                       RefreshTokenService refreshTokenService, AuditLogService auditLogService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.encoder = encoder;
        this.jwtUtils = jwtUtils;
        this.refreshTokenService = refreshTokenService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public void registerUser(SignupRequest signupRequest) {
        if (userRepository.existsByUsername(signupRequest.getUsername())) {
            throw new IllegalArgumentException("Error: Username is already taken!");
        }

        if (userRepository.existsByEmail(signupRequest.getEmail())) {
            throw new IllegalArgumentException("Error: Email is already in use!");
        }

        // Create new user's account
        User user = User.builder()
                .username(signupRequest.getUsername())
                .email(signupRequest.getEmail())
                .password(encoder.encode(signupRequest.getPassword()))
                .enabled(true)
                .accountNonLocked(true)
                .failedLoginAttempts(0)
                .build();

        Set<Role> roles = new HashSet<>();

        // By default, assign ROLE_USER. If username starts with "admin", assign ROLE_ADMIN for portfolio convenience.
        RoleName defaultRole = signupRequest.getUsername().toLowerCase().startsWith("admin") ? 
                               RoleName.ROLE_ADMIN : RoleName.ROLE_USER;
        
        Role role = roleRepository.findByName(defaultRole)
                .orElseGet(() -> roleRepository.save(Role.builder().name(defaultRole).build()));
        roles.add(role);

        user.setRoles(roles);
        User savedUser = userRepository.save(user);

        logger.info("Successfully registered user: {}", savedUser.getUsername());
        auditLogService.log(savedUser.getId(), "USER_REGISTERED", "Username: " + savedUser.getUsername() + ", Role: " + defaultRole.name(), "0.0.0.0");
    }

    @Transactional
    public JwtResponse authenticateUser(LoginRequest loginRequest, String ipAddress) {
        User user = userRepository.findByUsername(loginRequest.getUsername())
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password"));

        // 1. Check Lockout State
        if (!user.isAccountNonLocked()) {
            if (user.getLockTime() != null && user.getLockTime().plusSeconds(lockoutDurationMs / 1000).isBefore(LocalDateTime.now())) {
                // Lock has expired, unlock account
                user.setAccountNonLocked(true);
                user.setFailedLoginAttempts(0);
                user.setLockTime(null);
                userRepository.save(user);
                logger.info("Unlocked account for user: {}", user.getUsername());
                auditLogService.log(user.getId(), "ACCOUNT_UNLOCKED", "Lock expired, account auto-unlocked", ipAddress);
            } else {
                logger.warn("Attempt to login to locked account: {}", user.getUsername());
                auditLogService.log(user.getId(), "LOGIN_LOCKED_ATTEMPT", "Attempt to access locked account", ipAddress);
                throw new LockedException("Your account is locked. Please try again in 15 minutes.");
            }
        }

        try {
            // 2. Perform Authentication
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(loginRequest.getUsername(), loginRequest.getPassword()));

            SecurityContextHolder.getContext().setAuthentication(authentication);

            // 3. Reset failed attempts on success
            user.setFailedLoginAttempts(0);
            user.setLockTime(null);
            userRepository.save(user);

            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            String jwt = jwtUtils.generateJwtToken(authentication);
            RefreshToken refreshToken = refreshTokenService.createRefreshToken(userDetails.getId());

            List<String> roles = userDetails.getAuthorities().stream()
                    .map(item -> item.getAuthority())
                    .collect(Collectors.toList());

            logger.info("Successfully authenticated user: {}", userDetails.getUsername());
            auditLogService.log(userDetails.getId(), "LOGIN_SUCCESS", "User authenticated successfully", ipAddress);

            return JwtResponse.builder()
                    .token(jwt)
                    .refreshToken(refreshToken.getToken())
                    .id(userDetails.getId())
                    .username(userDetails.getUsername())
                    .email(userDetails.getEmail())
                    .roles(roles)
                    .build();

        } catch (BadCredentialsException e) {
            // 4. Increment failed attempts
            user.setFailedLoginAttempts(user.getFailedLoginAttempts() + 1);
            if (user.getFailedLoginAttempts() >= maxFailedLogins) {
                user.setAccountNonLocked(false);
                user.setLockTime(LocalDateTime.now());
                logger.warn("User account locked due to excessive failed attempts: {}", user.getUsername());
                auditLogService.log(user.getId(), "ACCOUNT_LOCKED", "Account locked due to 5 failed attempts", ipAddress);
            } else {
                userRepository.save(user);
                logger.debug("Failed login attempt #{} for user: {}", user.getFailedLoginAttempts(), user.getUsername());
                auditLogService.log(user.getId(), "LOGIN_FAILED", "Failed attempt #" + user.getFailedLoginAttempts(), ipAddress);
            }
            throw new BadCredentialsException("Invalid username or password");
        }
    }

    @Transactional
    public TokenRefreshResponse refreshAccessToken(String requestRefreshToken) {
        RefreshToken token = refreshTokenService.findByToken(requestRefreshToken)
                .orElseThrow(() -> new IllegalArgumentException("Refresh token is not present in database"));

        // Validate token expiration and revocation
        refreshTokenService.verifyExpiration(token);

        User user = token.getUser();
        
        // Refresh Token Rotation (RTR): Revoke previous token and generate a new one
        refreshTokenService.revokeToken(token);
        RefreshToken newRefreshToken = refreshTokenService.createRefreshToken(user.getId());

        String newAccessToken = jwtUtils.generateTokenFromUsername(user.getUsername());
        
        logger.info("Rotated and refreshed access token for user: {}", user.getUsername());
        auditLogService.log(user.getId(), "TOKEN_REFRESH", "Refreshed access token via Refresh Token Rotation", "0.0.0.0");

        return new TokenRefreshResponse(newAccessToken, newRefreshToken.getToken());
    }

    @Transactional
    public void logoutUser(String requestRefreshToken) {
        refreshTokenService.findByToken(requestRefreshToken)
                .ifPresent(token -> {
                    User user = token.getUser();
                    refreshTokenService.revokeToken(token);
                    logger.info("Logged out user: {}", user.getUsername());
                    auditLogService.log(user.getId(), "LOGOUT", "User logged out successfully", "0.0.0.0");
                });
    }
}
