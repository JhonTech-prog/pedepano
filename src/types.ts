
export interface Product {
  id: string;
  name: string;
  barcode: string;
  price: number;
  category?: string;
}

export interface SaleItem {
  id: string;
  product: Product;
  quantity: number;
  total: number;
}

export interface Sale {
  id: string;
  timestamp: Date;
  items: SaleItem[];
  total: number;
  paymentMethod: 'money' | 'card' | 'pix';
}
