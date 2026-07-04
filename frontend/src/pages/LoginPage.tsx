import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Container,
  Typography,
  TextField,
  Button,
  Box,
  Tabs,
  Tab,
  Alert,
  Snackbar,
  CircularProgress
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ pt: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, signup, isAuthenticated, errorMsg, clearError, isLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<number>(0);
  
  // Login Form States
  const [loginUser, setLoginUser] = useState<string>('');
  const [loginPass, setLoginPass] = useState<string>('');
  
  // Register Form States
  const [regUser, setRegUser] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPass, setRegPass] = useState<string>('');

  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [feedbackType, setFeedbackType] = useState<'success' | 'info'>('success');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
    
    // Show session expired notification if redirected
    if (searchParams.get('expired') === 'true') {
      setFeedbackMsg('Your session has expired. Please log in again.');
      setFeedbackType('info');
    }
  }, [isAuthenticated, navigate, searchParams]);

  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
    clearError();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUser || !loginPass) return;
    
    try {
      await login(loginUser, loginPass);
      navigate('/dashboard');
    } catch (err) {
      // Error handled by AuthContext and shown in Alert
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUser || !regEmail || !regPass) return;
    
    try {
      await signup(regUser, regEmail, regPass);
      setFeedbackMsg('Registration successful! Please log in.');
      setFeedbackType('success');
      setActiveTab(0); // Switch to login tab
      setLoginUser(regUser);
      setLoginPass('');
      // Clear reg fields
      setRegUser('');
      setRegEmail('');
      setRegPass('');
    } catch (err) {
      // Error handled by AuthContext
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <Box sx={{ minHeight: '64px' }} /> {/* Navbar spacer */}
      
      <Container maxWidth="sm" sx={{ mt: 10, mb: 6, flexGrow: 1, display: 'flex', alignItems: 'center' }}>
        <Box className="glass-panel" sx={{ p: 4, width: '100%', backgroundColor: 'rgba(17,19,34,0.75)' }}>
          
          <Typography variant="h4" sx={{ textAlign: 'center', mb: 3, fontWeight: 800, fontFamily: "'Outfit', sans-serif" }}>
            Secure Portal
          </Typography>

          {errorMsg && (
            <Alert severity="error" onClose={clearError} sx={{ mb: 2, borderRadius: '8px' }}>
              {errorMsg}
            </Alert>
          )}

          <Box sx={{ borderBottom: 1, borderColor: 'rgba(255,255,255,0.08)' }}>
            <Tabs value={activeTab} onChange={handleTabChange} aria-label="auth tabs" variant="fullWidth">
              <Tab label="Log In" sx={{ fontWeight: 600 }} />
              <Tab label="Register" sx={{ fontWeight: 600 }} />
            </Tabs>
          </Box>

          {/* Login Panel */}
          <CustomTabPanel value={activeTab} index={0}>
            <form onSubmit={handleLoginSubmit}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <TextField
                  label="Username"
                  variant="outlined"
                  fullWidth
                  required
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  disabled={isLoading}
                />
                <TextField
                  label="Password"
                  type="password"
                  variant="outlined"
                  fullWidth
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  disabled={isLoading}
                />
                
                {/* Demo Helper Alert */}
                <Alert severity="info" icon={false} sx={{ fontSize: '0.8rem', py: 0.5, borderRadius: '8px', backgroundColor: 'rgba(13, 148, 136, 0.05)', color: 'var(--text-secondary)', border: '1px solid rgba(13, 148, 136, 0.15)' }}>
                  Tip: Register an account starting with "admin" (e.g. <strong>admin1</strong>) to automatically receive administrator roles. Accounts are auto-locked for 15 minutes after 5 failed login attempts.
                </Alert>

                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  size="large"
                  disabled={isLoading}
                  sx={{ mt: 1, py: 1.2 }}
                >
                  {isLoading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
                </Button>
              </Box>
            </form>
          </CustomTabPanel>

          {/* Register Panel */}
          <CustomTabPanel value={activeTab} index={1}>
            <form onSubmit={handleRegisterSubmit}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <TextField
                  label="Username"
                  variant="outlined"
                  fullWidth
                  required
                  value={regUser}
                  onChange={(e) => setRegUser(e.target.value)}
                  disabled={isLoading}
                />
                <TextField
                  label="Email Address"
                  type="email"
                  variant="outlined"
                  fullWidth
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  disabled={isLoading}
                />
                <TextField
                  label="Password"
                  type="password"
                  variant="outlined"
                  fullWidth
                  required
                  value={regPass}
                  onChange={(e) => setRegPass(e.target.value)}
                  disabled={isLoading}
                  helperText="Password must be at least 8 characters and contain uppercase, lowercase, and numbers."
                />
                <Button
                  type="submit"
                  variant="contained"
                  color="secondary"
                  size="large"
                  disabled={isLoading}
                  sx={{ mt: 1, py: 1.2 }}
                >
                  {isLoading ? <CircularProgress size={24} color="inherit" /> : 'Register'}
                </Button>
              </Box>
            </form>
          </CustomTabPanel>
        </Box>
      </Container>

      {/* Snackbar feedback */}
      <Snackbar
        open={Boolean(feedbackMsg)}
        autoHideDuration={6000}
        onClose={() => setFeedbackMsg(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setFeedbackMsg(null)} severity={feedbackType} sx={{ width: '100%', borderRadius: '8px' }}>
          {feedbackMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default LoginPage;
