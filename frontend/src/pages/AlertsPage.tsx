import React, { useState, useEffect } from 'react';
import { Container, Card, CardContent, Typography, Box, List, ListItem, ListItemIcon, ListItemText, Chip, Divider, Alert, Grid } from '@mui/material';
import { Warning as WarningIcon, Security as SecurityIcon } from '@mui/icons-material';
import Navbar from '../components/Navbar';
import Sidebar, { drawerWidth } from '../components/Sidebar';
import api from '../services/api';

interface FraudPrediction {
  id: number;
  probability: number;
  predictionLabel: number;
  riskLevel: string;
  modelVersion: string;
  factors: string;
  timestamp: string;
  transaction: {
    transactionId: string;
    amount: number;
    description: string;
    timestamp: string;
  };
}

const AlertsPage: React.FC = () => {
  const [predictions, setPredictions] = useState<FraudPrediction[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchUserPredictions = async () => {
    try {
      // Query predictions from admin list (filtered on user transactions in UI or endpoints)
      // For portfolio simplicity, we load predictions and display ones matching user transactions.
      const res = await api.get('/transactions/fraud/predictions?size=50');
      if (res.data && res.data.success) {
        setPredictions(res.data.data.content);
      }
    } catch (err) {
      console.error('Error fetching security alerts:', err);
      setErrorMsg('Failed to load detailed fraud prediction records. (Admins only see full lists)');
    }
  };

  useEffect(() => {
    fetchUserPredictions();
  }, []);

  const getRiskChip = (level: string) => {
    const isHigh = level.toUpperCase() === 'HIGH';
    return (
      <Chip 
        label={level} 
        color={isHigh ? "error" : "warning"} 
        icon={<WarningIcon />} 
        size="small" 
        sx={{ fontWeight: 700 }}
      />
    );
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Navbar />
      <Sidebar />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 4,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          mt: 8,
          backgroundColor: '#070913',
          minHeight: '100vh'
        }}
      >
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          <Typography variant="h4" sx={{ mb: 4, fontWeight: 800, fontFamily: "'Outfit', sans-serif", display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <SecurityIcon color="primary" sx={{ fontSize: '2.5rem' }} /> Security & Fraud Alerts
          </Typography>

          <Alert severity="info" sx={{ mb: 4, borderRadius: '8px' }}>
            AetherShield models analyze all outgoing transactions. If a transaction deviates significantly from your account profile, the transaction is rejected and your account is frozen immediately to prevent asset exfiltration.
          </Alert>

          {errorMsg && (
            <Alert severity="warning" sx={{ mb: 3, borderRadius: '8px' }}>
              {errorMsg}
            </Alert>
          )}

          <Typography variant="h5" sx={{ mb: 2, fontWeight: 700, fontFamily: "'Outfit', sans-serif" }}>
            Real-Time Inference Log
          </Typography>

          {predictions.length === 0 ? (
            <Card className="glass-panel">
              <CardContent sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="body2" color="var(--text-secondary)">No flagged events or transaction predictions found.</Typography>
              </CardContent>
            </Card>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {predictions.map((pred) => (
                <Card key={pred.id} className="glass-panel" sx={{ borderLeft: `4px solid ${pred.riskLevel === 'HIGH' ? 'var(--danger)' : 'var(--warning)'}` }}>
                  <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, flexDirection: { xs: 'column', sm: 'row' }, gap: 2, mb: 2 }}>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                          {pred.transaction.description || 'Secure Transfer'}
                        </Typography>
                        <Typography variant="caption" color="var(--text-muted)">
                          Txn ID: {pred.transaction.transactionId} | Time: {new Date(pred.timestamp).toLocaleString()}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        {getRiskChip(pred.riskLevel)}
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                          ${pred.transaction.amount.toLocaleString([], { minimumFractionDigits: 2 })}
                        </Typography>
                      </Box>
                    </Box>
                    
                    <Divider sx={{ borderColor: 'rgba(255,255,255,0.05)', my: 2 }} />
                    
                    <Grid container spacing={3}>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <Typography variant="caption" sx={{ display: 'block', color: 'var(--text-muted)' }}>INFERENCE PROBABILITY</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5, color: pred.riskLevel === 'HIGH' ? 'var(--danger)' : 'var(--warning)' }}>
                          {(pred.probability * 100).toFixed(2)}%
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <Typography variant="caption" sx={{ display: 'block', color: 'var(--text-muted)' }}>MODEL CLASSIFIER</Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600, mt: 0.5 }}>
                          XGBoost ({pred.modelVersion})
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <Typography variant="caption" sx={{ display: 'block', color: 'var(--text-muted)' }}>STATUS ACTION</Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600, mt: 0.5, color: pred.riskLevel === 'HIGH' ? 'var(--danger)' : 'var(--warning)' }}>
                          {pred.riskLevel === 'HIGH' ? 'Blocked & Account Frozen' : 'Flagged for Review'}
                        </Typography>
                      </Grid>
                    </Grid>
                    
                    {pred.factors && (
                      <Box sx={{ mt: 3, p: 2, borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.03)', border: '1px solid rgba(239,68,68,0.1)' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: 'var(--text-primary)' }}>Anomaly Parameters:</Typography>
                        <List dense disablePadding>
                          {pred.factors.split('; ').map((f, idx) => (
                            <ListItem key={idx} sx={{ px: 0, py: 0.5 }}>
                              <ListItemIcon sx={{ minWidth: '24px' }}>
                                <WarningIcon color="error" sx={{ fontSize: '0.9rem' }} />
                              </ListItemIcon>
                               <ListItemText 
                                primary={f}
                                slotProps={{
                                  primary: { sx: { fontSize: '0.8rem', color: 'var(--text-secondary)' } }
                                }}
                              />
                            </ListItem>
                          ))}
                        </List>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </Container>
      </Box>
    </Box>
  );
};

export default AlertsPage;
