package com.bank.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MlPredictRequest {
    private Double amount;
    private Double time;
    private Integer is_international;
    private Integer failed_logins_24h;
    private Integer velocity_1h;
}
