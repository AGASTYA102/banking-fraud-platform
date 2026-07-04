package com.bank.controller;

import com.bank.dto.ApiResponse;
import com.bank.entity.Notification;
import com.bank.repository.NotificationRepository;
import com.bank.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    @Autowired
    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Notification>>> getNotifications(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        List<Notification> notifications = notificationRepository.findByUserIdOrderByTimestampDesc(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success(notifications));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable Long id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        return notificationRepository.findById(id)
                .map(notification -> {
                    if (!notification.getUser().getId().equals(userDetails.getId())) {
                        return ResponseEntity.status(403)
                                .body(ApiResponse.<Void>error("Unauthorized action"));
                    }
                    notification.setRead(true);
                    notificationRepository.save(notification);
                    return ResponseEntity.ok(ApiResponse.<Void>success("Notification marked as read", null));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/unread/count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        long count = notificationRepository.countByUserIdAndReadFalse(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success(count));
    }
}
