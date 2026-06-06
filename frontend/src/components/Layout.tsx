import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import InventoryIcon from '@mui/icons-material/Inventory';
import CategoryIcon from '@mui/icons-material/Category';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import StorefrontIcon from '@mui/icons-material/Storefront';
import { ChatWidget } from './ChatWidget';

const drawerWidth = 240;

const menu = [
  { label: 'Dashboard', path: '/', icon: <DashboardIcon /> },
  { label: 'PDV', path: '/caixa', icon: <PointOfSaleIcon /> },
  { label: 'Caixa', path: '/caixa/sessao', icon: <AccountBalanceWalletIcon /> },
  { label: 'Pedidos', path: '/pedidos', icon: <ReceiptLongIcon /> },
  { label: 'Clientes', path: '/clientes', icon: <PeopleIcon /> },
  { label: 'Produtos', path: '/produtos', icon: <InventoryIcon /> },
  { label: 'Categorias', path: '/categorias', icon: <CategoryIcon /> },
  { label: 'Estoque', path: '/estoque/movimentacoes', icon: <SwapVertIcon /> },
  { label: 'Fornecedores', path: '/fornecedores', icon: <LocalShippingIcon /> },
];

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  const isSelected = (path: string) => {
    if (path === '/') return location.pathname === '/';
    if (path === '/caixa') return location.pathname === '/caixa';
    return location.pathname.startsWith(path);
  };

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          <StorefrontIcon sx={{ mr: 1.5 }} />
          <Typography variant="h6" noWrap component="div">
            Gestão da Loja
          </Typography>
        </Toolbar>
      </AppBar>
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <List>
          {menu.map((item) => (
            <ListItemButton
              key={item.path}
              component={Link}
              to={item.path}
              selected={isSelected(item.path)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
      <Box component="main" sx={{ flexGrow: 1, p: 3, minHeight: '100vh' }}>
        <Toolbar />
        {children}
      </Box>
      <ChatWidget />
    </Box>
  );
}
