export interface Customer {
  id: number;
  name: string;
  personType: 'FISICA' | 'JURIDICA';
  document: string | null;
  phone: string | null;
  email: string | null;
  zipCode: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  district: string | null;
  city: string | null;
  state: string | null;
  notes: string | null;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  _count?: { products: number };
}

export interface Supplier {
  id: number;
  name: string;
  document: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
}

export interface Product {
  id: number;
  name: string;
  sku: string | null;
  barcode: string | null;
  categoryId: number | null;
  category?: { name: string } | null;
  costPrice: number;
  salePrice: number;
  quantity: number;
  minStock: number;
  active: boolean;
}

export interface SaleItem {
  id: number;
  productId: number;
  product?: { name: string; sku?: string | null };
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Sale {
  id: number;
  customerId: number | null;
  customer?: { name: string } | Customer | null;
  status: 'CONCLUIDA' | 'CANCELADA';
  paymentMethod: 'DINHEIRO' | 'CARTAO_DEBITO' | 'CARTAO_CREDITO' | 'PIX';
  subtotal: number;
  discount: number;
  total: number;
  items?: SaleItem[];
  _count?: { items: number };
  createdAt: string;
}

export interface StockMovement {
  id: number;
  productId: number;
  product?: { name: string };
  type: 'ENTRADA' | 'SAIDA';
  quantity: number;
  unitCost: number | null;
  supplierId: number | null;
  supplier?: { name: string } | null;
  saleId: number | null;
  reason: string | null;
  createdAt: string;
}

export interface CashMovement {
  id: number;
  type: 'ABERTURA' | 'VENDA' | 'ESTORNO' | 'SANGRIA' | 'SUPRIMENTO' | 'FECHAMENTO';
  amount: number;
  description: string | null;
  saleId: number | null;
  createdAt: string;
}

export interface CashSession {
  id: number;
  status: 'ABERTO' | 'FECHADO';
  openingAmount: number;
  closingAmount: number | null;
  expectedAmount: number | null;
  difference: number | null;
  openedAt: string;
  closedAt: string | null;
  movements?: CashMovement[];
  sales?: Pick<Sale, 'id' | 'total' | 'paymentMethod' | 'status'>[];
  _count?: { sales: number };
}
