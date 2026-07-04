package com.bank.event;

import lombok.Getter;

@Getter
public class TransactionCreatedEvent {
    private final Long transactionId;
    private final String transactionUuid;
    private final String ipAddress;
    private final int failedLogins24h;

    public TransactionCreatedEvent(Long transactionId, String transactionUuid, String ipAddress, int failedLogins24h) {
        this.transactionId = transactionId;
        this.transactionUuid = transactionUuid;
        this.ipAddress = ipAddress;
        this.failedLogins24h = failedLogins24h;
    }
}
