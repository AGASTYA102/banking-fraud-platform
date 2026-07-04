# --- Build Stage ---
FROM maven:3.9-eclipse-temurin-17 AS builder
WORKDIR /build

# Cache dependencies
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source and package jar
COPY src ./src
RUN mvn clean package -DskipTests -B

# --- Run Stage ---
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# Add a non-root security group/user
RUN groupadd -g 1001 spring && useradd -u 1001 -g spring spring
USER 1001:1001

# Copy built artifact from builder
COPY --from=builder --chown=spring:spring /build/target/*.jar app.jar

# Set active profile (default to prod, can be overridden by docker-compose)
ENV SPRING_PROFILES_ACTIVE=prod
ENV PORT=8080

EXPOSE 8080

ENTRYPOINT ["java", "-XX:+UseG1GC", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
