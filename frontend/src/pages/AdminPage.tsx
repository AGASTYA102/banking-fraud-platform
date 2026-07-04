import React, { useState, useEffect } from 'react';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Divider,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Tabs,
  Tab,
  Alert,
  CircularProgress
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  People as PeopleIcon,
  Security as SecurityIcon,
  AttachMoney as VolumeIcon,
  Percent as RateIcon
} from '@mui/icons-material';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import Navbar from '../components/Navbar';
import Sidebar, { drawerWidth } from '../components/Sidebar';
import api from '../services/api';

interface User {
  id: number;
  username: string;
  email: string;
  enabled: boolean;
  accountNonLocked: boolean;
  failedLoginAttempts: number;
  createdAt: string;
}

interface Account {
  id: number;
  accountNumber: string;
  balance: number;
  type: string;
  state: string;
  user: User;
}

interface FraudPrediction {
  id: number;
  probability: number;
  riskLevel: string;
  modelVersion: string;
  factors: string;
  timestamp: string;
  transaction: {
    transactionId: string;
    amount: number;
    description: string;
    status: string;
  };
}

const AdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<number>(0);
  const [report, setReport] = useState<any>(null);
  
  // Tab Lists
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [predictions, setPredictions] = useState<FraudPrediction[]>([]);
  
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      setErrorMsg(null);
      
      // Fetch stats report
      const repRes = await api.get('/admin/reports');
      if (repRes.data && repRes.data.success) {
        setReport(repRes.data.data);
      }

      // Fetch accounts list
      const acctRes = await api.get('/admin/accounts');
      if (acctRes.data && acctRes.data.success) {
        setAccounts(acctRes.data.data);
      }

      // Fetch predictions list
      const predRes = await api.get('/admin/fraud/predictions?size=50');
      if (predRes.data && predRes.data.success) {
        setPredictions(predRes.data.data.content);
      }
    } catch (err: any) {
      console.error('Error loading admin console:', err);
      setErrorMsg(err.response?.data?.message || 'Unauthorized: Admin privileges required.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleFreeze = async (acctId: number, isFrozen: boolean) => {
    try {
      const endpoint = isFrozen ? `/accounts/${acctId}/unfreeze` : `/accounts/${acctId}/freeze`;
      const res = await api.put(endpoint);
      if (res.data && res.data.success) {
        fetchAdminData(); // Refresh lists
      }
    } catch (err: any) {
      console.error('Failed to change account state:', err);
      setErrorMsg(err.response?.data?.message || 'Action failed.');
    }
  };

  const getChartData = () => {
    if (!report || !report.fraudRiskDistribution) return [];
    return [
      { name: 'LOW RISK', count: report.fraudRiskDistribution.LOW || 0, fill: 'var(--success)' },
      { name: 'MEDIUM RISK', count: report.fraudRiskDistribution.MEDIUM || 0, fill: 'var(--warning)' },
      { name: 'HIGH RISK', count: report.fraudRiskDistribution.HIGH || 0, fill: 'var(--danger)' }
    ];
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
        <Container maxWidth="lg" sx={{ mt: 2, mb: 4 }}>
          <Typography variant="h4" sx={{ mb: 4, fontWeight: 800, fontFamily: "'Outfit', sans-serif", display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <SecurityIcon color="secondary" sx={{ fontSize: '2.5rem' }} /> Administrator Console
          </Typography>

          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg(null)} sx={{ mb: 3, borderRadius: '8px' }}>
              {errorMsg}
            </Alert>
          )}

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress size={50} color="secondary" />
            </Box>
          ) : (
            <>
              {/* Metric Cards Row */}
              {report && (
                <Grid container spacing={3} sx={{ mb: 4 }}>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card className="glass-panel">
                      <CardContent sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                          <Typography variant="caption" color="var(--text-secondary)">TOTAL CUSTOMERS</Typography>
                          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5 }}>{report.totalUsers}</Typography>
                        </Box>
                        <Box sx={{ p: 1.5, borderRadius: '8px', backgroundColor: 'rgba(147, 51, 234, 0.1)', color: 'var(--primary)' }}><PeopleIcon /></Box>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card className="glass-panel">
                      <CardContent sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                          <Typography variant="caption" color="var(--text-secondary)">TOTAL TRANSFERS</Typography>
                          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5 }}>{report.totalTransactionsCount}</Typography>
                        </Box>
                        <Box sx={{ p: 1.5, borderRadius: '8px', backgroundColor: 'rgba(20, 184, 166, 0.1)', color: 'var(--secondary)' }}><VolumeIcon /></Box>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card className="glass-panel">
                      <CardContent sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                          <Typography variant="caption" color="var(--text-secondary)">ASSETS UNDER HOLDING</Typography>
                          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5 }}>
                            ${report.totalAssetHoldings.toLocaleString([], { maximumFractionDigits: 0 })}
                          </Typography>
                        </Box>
                        <Box sx={{ p: 1.5, borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}><VolumeIcon /></Box>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card className="glass-panel" sx={{ borderLeft: '4px solid var(--danger)' }}>
                      <CardContent sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                          <Typography variant="caption" color="var(--text-secondary)">SYSTEM FRAUD RATE</Typography>
                          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5, color: 'var(--danger)' }}>
                            {(report.fraudRate * 100).toFixed(2)}%
                          </Typography>
                        </Box>
                        <Box sx={{ p: 1.5, borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)' }}><RateIcon /></Box>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
              )}

              {/* Chart & distribution */}
              <Grid container spacing={4} sx={{ mb: 4 }}>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Card className="glass-panel" sx={{ p: 3, height: '350px' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>Inference Fraud Risk Distribution</Typography>
                    <ResponsiveContainer width="100%" height="90%">
                      <BarChart data={getChartData()}>
                        <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                        <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#111322', border: '1px solid rgba(255,255,255,0.08)' }} />
                        <Bar dataKey="count" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </Grid>
                
                <Grid size={{ xs: 12, md: 5 }}>
                  <Card className="glass-panel" sx={{ p: 3, height: '350px', overflowY: 'auto' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>ML Model Metadata</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="var(--text-secondary)">Active Classifier</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>XGBoost Classifier</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="var(--text-secondary)">Model Registry Version</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>xgb_fraud_v1.0.0</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="var(--text-secondary)">Scoring Pipeline</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>StandardScaler + PCA Projection</Typography>
                      </Box>
                      <Divider sx={{ borderColor: 'rgba(255,255,255,0.05)' }} />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="var(--text-secondary)">Validation F1-Score</Typography>
                        <Typography variant="body2" color="var(--success)" sx={{ fontWeight: 600 }}>80.79%</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="var(--text-secondary)">Validation ROC-AUC</Typography>
                        <Typography variant="body2" color="var(--success)" sx={{ fontWeight: 600 }}>97.47%</Typography>
                      </Box>
                    </Box>
                  </Card>
                </Grid>
              </Grid>

              {/* Data Table Tabs */}
              <Card className="glass-panel" sx={{ p: 1 }}>
                <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} variant="fullWidth">
                  <Tab label="User Accounts Manager" sx={{ fontWeight: 600 }} />
                  <Tab label="All ML Predictions Logs" sx={{ fontWeight: 600 }} />
                </Tabs>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.05)', mb: 2 }} />

                {/* Tab 0: Account Manager */}
                {activeTab === 0 && (
                  <TableContainer component={Paper} sx={{ backgroundColor: 'transparent', boxShadow: 'none' }}>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Account Number</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Balance</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                          <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {accounts.map((acct) => {
                          const isFrozen = acct.state === 'FROZEN';
                          return (
                            <TableRow key={acct.id}>
                              <TableCell>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>{acct.user.username}</Typography>
                                <Typography variant="caption" color="var(--text-muted)">{acct.user.email}</Typography>
                              </TableCell>
                              <TableCell sx={{ fontFamily: 'monospace' }}>{acct.accountNumber}</TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>${acct.balance.toLocaleString()}</TableCell>
                              <TableCell><Chip label={acct.type} size="small" variant="outlined" /></TableCell>
                              <TableCell>
                                <Chip 
                                  label={acct.state} 
                                  size="small"
                                  color={isFrozen ? "error" : "success"}
                                  sx={{ fontWeight: 600, fontSize: '0.65rem' }}
                                />
                              </TableCell>
                              <TableCell sx={{ textAlign: 'center' }}>
                                <Button 
                                  variant="outlined" 
                                  size="small" 
                                  color={isFrozen ? "success" : "error"}
                                  onClick={() => handleToggleFreeze(acct.id, isFrozen)}
                                >
                                  {isFrozen ? 'Unfreeze' : 'Freeze'}
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}

                {/* Tab 1: ML Predictions Log */}
                {activeTab === 1 && (
                  <TableContainer component={Paper} sx={{ backgroundColor: 'transparent', boxShadow: 'none' }}>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Time</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Txn UUID</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Amount</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Probability</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Risk Level</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Anomalies</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {predictions.map((pred) => (
                          <TableRow key={pred.id}>
                            <TableCell sx={{ fontSize: '0.8rem' }}>{new Date(pred.timestamp).toLocaleString()}</TableCell>
                            <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{pred.transaction.transactionId.substring(0, 12)}...</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>${pred.transaction.amount.toLocaleString()}</TableCell>
                            <TableCell sx={{ fontWeight: 700, color: pred.riskLevel === 'HIGH' ? 'var(--danger)' : 'var(--success)' }}>
                              {(pred.probability * 100).toFixed(1)}%
                            </TableCell>
                            <TableCell>
                              <Chip 
                                label={pred.riskLevel} 
                                size="small" 
                                color={pred.riskLevel === 'HIGH' ? "error" : "success"} 
                                sx={{ fontWeight: 600, fontSize: '0.65rem' }} 
                              />
                            </TableCell>
                            <TableCell sx={{ fontSize: '0.75rem', color: 'var(--text-secondary)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {pred.factors || 'None'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Card>
            </>
          )}
        </Container>
      </Box>
    </Box>
  );
};

export default AdminPage;
