import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Typography, Button, Box, Grid, Card, CardContent, Divider } from '@mui/material';
import {
  Security as SecurityIcon,
  FlashOn as PerformanceIcon,
  SwapHoriz as TransactionIcon,
  Timeline as AnalyticsIcon
} from '@mui/icons-material';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const handleStart = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const features = [
    {
      title: "Real-Time AI Inference",
      icon: <SecurityIcon color="primary" sx={{ fontSize: '2.5rem' }} />,
      desc: "Every transaction is evaluated in real-time by an XGBoost machine learning classifier hosted on a python FastAPI microservice."
    },
    {
      title: "Event-Driven Core",
      icon: <PerformanceIcon color="secondary" sx={{ fontSize: '2.5rem' }} />,
      desc: "Asynchronous Spring Boot domain events decouple banking transaction requests from ML score checking, resulting in sub-10ms UI responses."
    },
    {
      title: "Self-Healing Security",
      icon: <TransactionIcon color="error" sx={{ fontSize: '2.5rem' }} />,
      desc: "Automated account lockout policies block brute-force login attempts, while rotate-on-refresh JWT handlers prevent session hijacking."
    },
    {
      title: "Rich Decision Explanations",
      icon: <AnalyticsIcon color="success" sx={{ fontSize: '2.5rem' }} />,
      desc: "Go beyond binary classification: receive structured explanation summaries detailing contributing anomaly parameters for flagged transactions."
    }
  ];

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <ToolbarSpacer />

      {/* Hero Section */}
      <Container maxWidth="lg" sx={{ mt: 10, mb: 8, flexGrow: 1 }}>
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Typography
            variant="h1"
            sx={{
              fontWeight: 800,
              fontSize: { xs: '2.5rem', md: '4rem' },
              lineHeight: 1.1,
              mb: 3,
              fontFamily: "'Outfit', sans-serif",
              background: 'linear-gradient(to right, #a855f7, #14b8a6)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.03em'
            }}
          >
            AI-Powered Digital Banking Platform
          </Typography>
          <Typography
            variant="h5"
            color="text.secondary"
            sx={{ maxWidth: '750px', mx: 'auto', mb: 5, lineHeight: 1.6, fontSize: { xs: '1rem', md: '1.25rem' } }}
          >
            A high-fidelity full-stack demonstration combining Spring Boot, React, and Python FastAPI.
            Experience simulated banking transactions paired with a real-time machine learning fraud detection engine.
          </Typography>

          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
            <Button
              variant="contained"
              color="primary"
              size="large"
              onClick={handleStart}
              sx={{ px: 4, py: 1.5, fontSize: '1rem', boxShadow: '0 0 15px 0 rgba(147, 51, 234, 0.4)' }}
            >
              Get Started
            </Button>
            <Button
              variant="outlined"
              color="secondary"
              size="large"
              component="a"
              href="http://localhost:8081/actuator/health"
              target="_blank"
              sx={{ px: 4, py: 1.5, fontSize: '1rem' }}
            >
              System Health
            </Button>
          </Box>
        </Box>

        {/* Feature Grid */}
        <Grid container spacing={4} sx={{ mb: 10 }}>
          {features.map((feat, idx) => (
            <Grid size={{ xs: 12, md: 6 }} key={idx}>
              <Card className="glass-panel glass-panel-hover" sx={{ height: '100%' }}>
                <CardContent sx={{ p: 4 }}>
                  <Box sx={{ mb: 2 }}>{feat.icon}</Box>
                  <Typography variant="h5" sx={{ mb: 1.5, fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
                    {feat.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                    {feat.desc}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mb: 8 }} />

        {/* Architecture Section */}
        <Box className="glass-panel" sx={{ p: 4, mb: 4, backgroundColor: 'rgba(17,19,34,0.4)' }}>
          <Typography variant="h4" sx={{ mb: 4, textAlign: 'center', fontWeight: 800, fontFamily: "'Outfit', sans-serif" }}>
            Platform Architecture
          </Typography>
          <Grid container spacing={3} sx={{ textAlign: 'center' }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box className="glass-panel" sx={{ p: 3, backgroundColor: 'rgba(147, 51, 234, 0.05)' }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 700, mb: 1 }}>Frontend SPA</Typography>
                <Typography variant="body2" color="text.secondary">React 18 • TypeScript • Material UI • Recharts • Vite</Typography>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box className="glass-panel" sx={{ p: 3, backgroundColor: 'rgba(13, 148, 136, 0.05)' }}>
                <Typography variant="h6" color="secondary" sx={{ fontWeight: 700, mb: 1 }}>Backend API</Typography>
                <Typography variant="body2" color="text.secondary">Spring Boot 3.4 • Spring Security • JWT • Redis • PostgreSQL</Typography>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box className="glass-panel" sx={{ p: 3, backgroundColor: 'rgba(239, 68, 68, 0.05)' }}>
                <Typography variant="h6" color="error" sx={{ fontWeight: 700, mb: 1 }}>ML Microservice</Typography>
                <Typography variant="body2" color="text.secondary">FastAPI • Python 3.11 • XGBoost • Joblib Classifier</Typography>
              </Box>
            </Grid>
          </Grid>
        </Box>
      </Container>

      {/* Footer */}
      <Box sx={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', py: 3, textAlign: 'center', backgroundColor: 'rgba(7, 9, 19, 0.3)' }}>
        <Typography variant="body2" color="var(--text-muted)">
          AetherBank AI Secure Platform Demo &copy; {new Date().getFullYear()}. Built for interview portfolio.
        </Typography>
      </Box>
    </Box>
  );
};

// Spacer helper
const ToolbarSpacer: React.FC = () => <Box sx={{ minHeight: '64px' }} />;

export default LandingPage;
