package com.bank.integration;

import com.bank.dto.MlPredictRequest;
import com.bank.dto.MlPredictResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Component
public class MlServiceIntegration {
    private static final Logger logger = LoggerFactory.getLogger(MlServiceIntegration.class);

    private final WebClient webClient;

    @Autowired
    public MlServiceIntegration(WebClient.Builder webClientBuilder, 
                                 @Value("${app.ml-service.base-url}") String baseUrl) {
        this.webClient = webClientBuilder
                .baseUrl(baseUrl)
                .build();
        logger.info("Initialized WebClient for ML Service at URL: {}", baseUrl);
    }

    public MlPredictResponse predictFraud(MlPredictRequest request) {
        try {
            logger.info("Invoking ML Service /predict for amount: {}", request.getAmount());
            
            return webClient.post()
                    .uri("/predict")
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(MlPredictResponse.class)
                    .onErrorResume(e -> {
                        logger.error("Failed to communicate with ML Service: {}. Falling back to default risk assessment.", e.getMessage());
                        // Fallback response: Low prediction (0), 5% probability, Low risk, fallback version.
                        return Mono.just(MlPredictResponse.builder()
                                .prediction(0)
                                .probability(0.05)
                                .risk_level("LOW")
                                .modelVersion("fallback-1.0.0")
                                .explanation(new MlPredictResponse.ExplanationDto("Approved (Fallback)", null))
                                .build());
                    })
                    .block(); // Synchronous block inside Async thread
        } catch (Exception e) {
            logger.error("Unexpected exception during ML inference invocation: {}", e.getMessage());
            return MlPredictResponse.builder()
                    .prediction(0)
                    .probability(0.05)
                    .risk_level("LOW")
                    .modelVersion("fallback-1.0.0")
                    .explanation(new MlPredictResponse.ExplanationDto("Approved (Fallback Exception)", null))
                    .build();
        }
    }
}
