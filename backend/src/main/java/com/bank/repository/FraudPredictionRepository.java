package com.bank.repository;

import com.bank.entity.FraudPrediction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface FraudPredictionRepository extends JpaRepository<FraudPrediction, Long> {
    Optional<FraudPrediction> findByTransactionId(Long transactionId);
    Optional<FraudPrediction> findByTransactionTransactionId(String transactionId);
    Page<FraudPrediction> findByRiskLevel(String riskLevel, Pageable pageable);
    long countByRiskLevel(String riskLevel);

    @org.springframework.data.jpa.repository.Query("SELECT f FROM FraudPrediction f WHERE f.transaction.sourceAccount.user.id = :userId OR f.transaction.destinationAccount.user.id = :userId")
    Page<FraudPrediction> findByUserId(@org.springframework.data.repository.query.Param("userId") Long userId, Pageable pageable);
}
