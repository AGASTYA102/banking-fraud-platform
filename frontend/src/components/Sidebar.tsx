import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Box,
  Divider
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Send as TransferIcon,
  Security as AlertsIcon,
  AdminPanelSettings as AdminIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const drawerWidth = 240;

const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.roles.includes('ROLE_ADMIN');

  const menuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
    { text: 'Transfer Funds', icon: <TransferIcon />, path: '/transfers' },
    { text: 'Security Alerts', icon: <AlertsIcon />, path: '/alerts' },
  ];

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { 
          width: drawerWidth, 
          boxSizing: 'border-box',
          backgroundColor: 'rgba(7, 9, 19, 0.85)',
          backdropFilter: 'blur(16px)',
          borderRight: '1px solid rgba(255, 255, 255, 0.05)',
        },
      }}
    >
      <Toolbar /> {/* Spacer below Appbar */}
      <Box sx={{ overflow: 'auto', mt: 2 }}>
        <List>
          {menuItems.map((item) => (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={NavLink}
                to={item.path}
                sx={{
                  mx: 1.5,
                  borderRadius: '8px',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'transparent',
                  borderLeft: '3px solid transparent',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.03)'
                  },
                  '&.active': {
                    color: 'var(--text-primary)',
                    backgroundColor: 'rgba(147, 51, 234, 0.12)',
                    borderLeft: '3px solid var(--primary)'
                  }
                }}
              >
                <ListItemIcon sx={{ color: 'inherit', minWidth: '40px' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} slotProps={{ primary: { sx: { fontSize: '0.95rem', fontWeight: 500 } } }} />
              </ListItemButton>
            </ListItem>
          ))}
          
          {isAdmin && (
            <>
              <Box sx={{ px: 3, py: 1.5 }}>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />
              </Box>
              <ListItem disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  component={NavLink}
                  to="/admin"
                  sx={{
                    mx: 1.5,
                    borderRadius: '8px',
                    color: 'var(--text-secondary)',
                    backgroundColor: 'transparent',
                    borderLeft: '3px solid transparent',
                    '&:hover': {
                      backgroundColor: 'rgba(255, 255, 255, 0.03)'
                    },
                    '&.active': {
                      color: 'var(--text-primary)',
                      backgroundColor: 'rgba(13, 148, 136, 0.12)',
                      borderLeft: '3px solid var(--secondary)'
                    }
                  }}
                >
                  <ListItemIcon sx={{ color: 'inherit', minWidth: '40px' }}>
                    <AdminIcon />
                  </ListItemIcon>
                  <ListItemText primary="Admin Console" slotProps={{ primary: { sx: { fontSize: '0.95rem', fontWeight: 500 } } }} />
                </ListItemButton>
              </ListItem>
            </>
          )}
        </List>
      </Box>
    </Drawer>
  );
};

export default Sidebar;
export { drawerWidth };
