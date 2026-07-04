import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Box,
  Button,
  Divider,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  AccountCircle,
  Logout as LogoutIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface NotificationItem {
  id: number;
  message: string;
  read: boolean;
  timestamp: string;
}

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  
  // Menu anchors
  const [anchorElUser, setAnchorElUser] = useState<null | HTMLElement>(null);
  const [anchorElNotif, setAnchorElNotif] = useState<null | HTMLElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data && res.data.success) {
        setNotifications(res.data.data);
      }
      
      const unreadRes = await api.get('/notifications/unread/count');
      if (unreadRes.data && unreadRes.data.success) {
        setUnreadCount(unreadRes.data.data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      // Poll notifications every 10 seconds for real-time alerts
      const interval = setInterval(fetchNotifications, 10000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElUser(event.currentTarget);
  };

  const handleOpenNotifMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElNotif(event.currentTarget);
    fetchNotifications(); // Refresh on open
  };

  const handleCloseUserMenu = () => {
    setAnchorElUser(null);
  };

  const handleCloseNotifMenu = () => {
    setAnchorElNotif(null);
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      await api.put(`/notifications/${id}/read`);
      fetchNotifications(); // Refresh list
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isNotificationCritical = (msg: string) => {
    return msg.includes('ALERT') || msg.includes('frozen') || msg.includes('high-risk');
  };

  return (
    <AppBar position="fixed" sx={{ 
      zIndex: (theme) => theme.zIndex.drawer + 1,
      background: 'rgba(7, 9, 19, 0.7)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
      boxShadow: 'none'
    }}>
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        {/* Title / Logo */}
        <Typography
          variant="h6"
          noWrap
          component={Link}
          to="/"
          sx={{
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 800,
            fontSize: '1.4rem',
            background: 'linear-gradient(to right, #a855f7, #14b8a6)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          AetherBank <Box component="span" sx={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.15)', px: 0.8, py: 0.2, borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Secure</Box>
        </Typography>

        {/* Notifications & Profile controls */}
        {user && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Notifications Menu */}
            <IconButton onClick={handleOpenNotifMenu} color="inherit">
              <Badge badgeContent={unreadCount} color="error">
                <NotificationsIcon />
              </Badge>
            </IconButton>
            
            <Menu
              anchorEl={anchorElNotif}
              open={Boolean(anchorElNotif)}
              onClose={handleCloseNotifMenu}
              slotProps={{
                paper: {
                  sx: {
                    width: '320px',
                    maxHeight: '400px',
                    backgroundColor: 'rgba(17, 19, 34, 0.95)',
                    backdropFilter: 'blur(16px)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '12px',
                    mt: '8px',
                    overflowY: 'auto'
                  }
                }
              }}
            >
              <Box sx={{ p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Notifications</Typography>
                {unreadCount > 0 && <Typography variant="caption" color="var(--text-muted)">{unreadCount} unread</Typography>}
              </Box>
              <Divider />
              
              {notifications.length === 0 ? (
                <MenuItem disabled sx={{ py: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', width: '100%' }}>No notifications yet</Typography>
                </MenuItem>
              ) : (
                notifications.map((notif) => (
                  <MenuItem 
                    key={notif.id} 
                    onClick={() => {
                      if (!notif.read) handleMarkAsRead(notif.id);
                      handleCloseNotifMenu();
                      if (isNotificationCritical(notif.message)) {
                        navigate('/alerts');
                      } else {
                        navigate('/dashboard');
                      }
                    }}
                    sx={{ 
                      py: 1.5, 
                      whiteSpace: 'normal', 
                      backgroundColor: notif.read ? 'transparent' : 'rgba(147, 51, 234, 0.05)',
                      borderBottom: '1px solid rgba(255,255,255,0.03)',
                      '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 0.02)'
                      }
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: '32px' }}>
                      {isNotificationCritical(notif.message) ? (
                        <WarningIcon color="error" fontSize="small" />
                      ) : notif.message.includes('successfully') ? (
                        <CheckCircleIcon color="success" fontSize="small" />
                      ) : (
                        <InfoIcon color="primary" fontSize="small" />
                      )}
                    </ListItemIcon>
                    <ListItemText 
                      primary={notif.message} 
                      slotProps={{
                        primary: {
                          variant: 'body2',
                          sx: {
                            fontWeight: notif.read ? 400 : 600,
                            color: notif.read ? 'text.secondary' : 'text.primary'
                          }
                        },
                        secondary: {
                          variant: 'caption',
                          sx: { color: 'var(--text-muted)' }
                        }
                      }}
                      secondary={new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                  </MenuItem>
                ))
              )}
            </Menu>

            {/* Profile Menu */}
            <Button
              onClick={handleOpenUserMenu}
              startIcon={<AccountCircle />}
              sx={{ color: 'var(--text-primary)', textTransform: 'none', px: 1 }}
            >
              {user.username}
            </Button>
            
            <Menu
              anchorEl={anchorElUser}
              open={Boolean(anchorElUser)}
              onClose={handleCloseUserMenu}
              slotProps={{
                paper: {
                  sx: {
                    backgroundColor: 'rgba(17, 19, 34, 0.95)',
                    backdropFilter: 'blur(16px)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '12px',
                    mt: '8px'
                  }
                }
              }}
            >
              {user.roles.includes('ROLE_ADMIN') && (
                <MenuItem onClick={() => { handleCloseUserMenu(); navigate('/admin'); }}>
                  <ListItemIcon><InfoIcon fontSize="small" /></ListItemIcon>
                  <ListItemText primary="Admin Panel" />
                </MenuItem>
              )}
              <MenuItem onClick={() => { handleCloseUserMenu(); navigate('/dashboard'); }}>
                <ListItemIcon><AccountCircle fontSize="small" /></ListItemIcon>
                <ListItemText primary="Customer Portal" />
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon><LogoutIcon fontSize="small" color="error" /></ListItemIcon>
                 <ListItemText primary="Log Out" slotProps={{ primary: { sx: { color: 'error.main' } } }} />
              </MenuItem>
            </Menu>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
