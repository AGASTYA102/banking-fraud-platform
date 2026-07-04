package com.bank.dto;

import lombok.*;
import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MlPredictResponse {
    private Integer prediction;
    private Double probability;
    private String risk_level;
    private String modelVersion;
    private ExplanationDto explanation;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExplanationDto {
        private String decision;
        private List<FactorDto> factors;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FactorDto {
        private String factor;
        private String impact;
        private String description;
    }
}
