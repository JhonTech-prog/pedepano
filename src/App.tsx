/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, FormEvent } from 'react';
import { 
  ShoppingCart, 
  Package, 
  Settings, 
  Plus, 
  Trash2, 
  Barcode, 
  Printer, 
  CheckCircle2,
  X,
  Search,
  ChevronRight,
  Receipt as ReceiptIcon,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, SaleItem, Sale } from './types';

// Mock CNPJ for the market
const MARKET_INFO = {
  name: "MERCADINHO PÉ DE PANO",
  cnpj: "12.345.678/0001-90",
  address: "Rua do Comércio, 123 - Centro"
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'venda' | 'produtos' | 'config'>('venda');
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [printerSize, setPrinterSize] = useState<'80mm' | '58mm'>(() => {
    return (localStorage.getItem('pedepano_printer_size') as '80mm' | '58mm') || '80mm';
  });
  const [printerName, setPrinterName] = useState(() => {
    return localStorage.getItem('pedepano_printer_name') || 'Impressora Térmica Padrão';
  });
  
  // Ref for automated barcode focus
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Load initial data
  useEffect(() => {
    const savedProducts = localStorage.getItem('pedepano_products');
    if (savedProducts) {
      setProducts(JSON.parse(savedProducts));
    } else {
      // Sample product
      const initial = [
        { id: '1', name: 'Arroz 5kg', barcode: '7891234567890', price: 29.90 },
        { id: '2', name: 'Feijão 1kg', barcode: '7891234567891', price: 8.50 },
      ];
      setProducts(initial);
      localStorage.setItem('pedepano_products', JSON.stringify(initial));
    }
  }, []);

  // Persist products
  useEffect(() => {
    if (products.length > 0) {
      localStorage.setItem('pedepano_products', JSON.stringify(products));
    }
  }, [products]);

  useEffect(() => {
    localStorage.setItem('pedepano_printer_size', printerSize);
  }, [printerSize]);

  useEffect(() => {
    localStorage.setItem('pedepano_printer_name', printerName);
  }, [printerName]);

  const addToCart = (product: Product, quantity = 1) => {
    const itemIndex = cart.findIndex(item => item.product.id === product.id);
    if (itemIndex > -1) {
      const newCart = [...cart];
      newCart[itemIndex].quantity += quantity;
      newCart[itemIndex].total = newCart[itemIndex].quantity * newCart[itemIndex].product.price;
      setCart(newCart);
    } else {
      setCart([...cart, {
        id: Math.random().toString(36).substring(7),
        product,
        quantity,
        total: product.price * quantity
      }]);
    }
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  const handleBarcodeSubmit = (e: FormEvent) => {
    e.preventDefault();
    const barcode = searchTerm.trim();
    if (!barcode) return;

    const product = products.find(p => p.barcode === barcode);
    if (product) {
      addToCart(product);
      setSearchTerm('');
    } else {
      // If not found, maybe show a quick add or alert?
      // For now, let's keep the term to allow manual search or manual add
    }
    
    // Auto re-focus
    barcodeInputRef.current?.focus();
  };

  const handleManualAdd = (name: string, price: number) => {
    const manualProduct: Product = {
      id: 'manual-' + Date.now(),
      name: name || 'Produto Avulso',
      barcode: '',
      price: price || 0
    };
    addToCart(manualProduct);
  };

  const finalizeSale = (paymentMethod: Sale['paymentMethod']) => {
    if (cart.length === 0) return;

    const total = cart.reduce((acc, item) => acc + item.total, 0);
    const sale: Sale = {
      id: 'S-' + Date.now(),
      timestamp: new Date(),
      items: [...cart],
      total,
      paymentMethod
    };

    setLastSale(sale);
    setIsReceiptOpen(true);
    setCart([]);
    setSearchTerm('');
  };

  const handleTestPrint = () => {
    const testSale: Sale = {
      id: 'TESTE-' + Date.now(),
      timestamp: new Date(),
      items: [
        { id: 't1', product: { id: 'p1', name: 'RECIBO DE TESTE', barcode: '00000000', price: 1.00 }, quantity: 1, total: 1.00 },
        { id: 't2', product: { id: 'p2', name: 'VERIFICAÇÃO DE LARGURA', barcode: '11111111', price: 2.00 }, quantity: 2, total: 4.00 },
      ],
      total: 5.00,
      paymentMethod: 'money'
    };
    setLastSale(testSale);
    setIsReceiptOpen(true);
  };

  const handleDirectPrint = () => {
    const testSale: Sale = {
      id: 'IMPRESSÃO-DIRETA-' + Date.now(),
      timestamp: new Date(),
      items: [
        { id: 'd1', product: { id: 'p1', name: 'TESTE DE IMPRESSÃO DIRETA', barcode: '00000000', price: 0.00 }, quantity: 1, total: 0.00 },
        { id: 'd2', product: { id: 'p2', name: 'CONFIGURAÇÃO OK', barcode: '11111111', price: 0.00 }, quantity: 1, total: 0.00 },
      ],
      total: 0.00,
      paymentMethod: 'money'
    };
    setLastSale(testSale);
    // No setReceiptOpen needed, we trigger print after a small delay to ensure render
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const cartTotal = cart.reduce((acc, item) => acc + item.total, 0);

  return (
    <>
      {/* Receipts Printing Layer - Handled by @media print in index.css */}
      <div id="print-receipt" className={`receipt-${printerSize} text-xs shadow-none hidden print:block`}>
        {lastSale && (
          <div className="p-4 bg-white">
            <div className="text-center font-bold mb-2 border-b border-dashed border-zinc-300 pb-2">
              <div className="text-sm">{MARKET_INFO.name}</div>
              <div>CNPJ: {MARKET_INFO.cnpj}</div>
              <div className="font-normal text-[10px]">{MARKET_INFO.address}</div>
            </div>
            
            <div className="mb-2">
              <div className="flex justify-between border-b border-zinc-100 pb-1 mb-1 font-bold">
                <span>ITEM</span>
                <div className="flex gap-4">
                  <span>QTD</span>
                  <span>TOTAL</span>
                </div>
              </div>
              {lastSale.items.map((item, idx) => (
                <div key={idx} className="flex justify-between py-0.5">
                  <span className="truncate flex-1 pr-2">{item.product.name}</span>
                  <div className="flex gap-4">
                    <span>{item.quantity}</span>
                    <span>R$ {item.total.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-zinc-300 pt-2 font-bold mb-4">
              <div className="flex justify-between text-base">
                <span>VALOR TOTAL</span>
                <span>R$ {lastSale.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[10px] font-normal opacity-70">
                <span>Forma de Pagamento</span>
                <span className="capitalize">{lastSale.paymentMethod === 'money' ? 'Dinheiro' : lastSale.paymentMethod}</span>
              </div>
            </div>

            <div className="text-center text-[10px] opacity-70 border-t border-zinc-100 pt-2">
              <div>Data: {new Date(lastSale.timestamp).toLocaleString()}</div>
              <div className="mt-1">Obrigado pela preferência!</div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col h-screen overflow-hidden print:hidden">

      {/* Main UI */}
      <div className="flex h-full bg-bg-light">
        {/* Sidebar */}
        <aside className="w-20 bg-white border-r border-border-clean flex flex-col items-center py-8 gap-8 z-20">
          <div className="p-3 bg-bg-light rounded-2xl mb-4">
            <ShoppingCart className="w-8 h-8 text-accent-red" />
          </div>
          
          <div className="flex flex-col gap-6">
            <button 
              onClick={() => setActiveTab('venda')}
              className={`p-3 rounded-xl transition-all ${activeTab === 'venda' ? 'bg-accent-red text-white shadow-lg' : 'text-text-muted hover:text-text-main hover:bg-bg-light'}`}
            >
              <ShoppingCart className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setActiveTab('produtos')}
              className={`p-3 rounded-xl transition-all ${activeTab === 'produtos' ? 'bg-accent-red text-white shadow-lg' : 'text-text-muted hover:text-text-main hover:bg-bg-light'}`}
            >
              <Package className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setActiveTab('config')}
              className={`p-3 rounded-xl transition-all ${activeTab === 'config' ? 'bg-accent-red text-white shadow-lg' : 'text-text-muted hover:text-text-main hover:bg-bg-light'}`}
            >
              <Settings className="w-6 h-6" />
            </button>
          </div>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-auto relative px-8 py-6">
          {activeTab === 'venda' && (
            <div className="h-full flex flex-col max-w-7xl mx-auto gap-6 pb-32">
              <header className="flex justify-between items-center bg-white p-6 rounded-xl border border-border-clean">
                <div className="store-info">
                  <h1 className="text-xl font-bold text-accent-red uppercase tracking-tight">Mercadinho Pé de Pano</h1>
                  <p className="text-text-muted text-xs font-semibold">CNPJ: {MARKET_INFO.cnpj} • Rua das Flores, 123</p>
                </div>
                <div className="text-right flex items-center gap-6">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Total da Venda</span>
                    <div className="text-4xl font-bold text-accent-red leading-none">
                      R$ {cartTotal.toFixed(2)}
                    </div>
                  </div>
                </div>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
                {/* Cart & Controls */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  {/* Scanner Input */}
                  <form onSubmit={handleBarcodeSubmit} className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Barcode className="h-5 w-5 text-text-muted" />
                    </div>
                    <input
                      ref={barcodeInputRef}
                      type="text"
                      autoFocus
                      placeholder="Escaneie o código de barras ou digite o nome..."
                      className="w-full bg-white border border-border-clean rounded-lg py-4 pl-12 pr-4 text-base focus:ring-2 focus:ring-accent-red focus:border-transparent outline-none transition-all placeholder:text-text-muted/40"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <button 
                      type="submit"
                      className="absolute inset-y-2 right-2 px-6 bg-accent-yellow text-text-main rounded-md text-sm font-bold uppercase tracking-wider hover:opacity-90 transition-opacity"
                    >
                      Adicionar
                    </button>
                  </form>

                  {/* Cart Items */}
                  <div className="bg-white rounded-xl border border-border-clean flex-1 overflow-hidden flex flex-col shadow-sm">
                    <div className="overflow-auto flex-1">
                      <table className="w-full border-collapse">
                        <thead className="bg-[#f1f5f9] border-b border-border-clean sticky top-0">
                          <tr>
                            <th className="text-left py-3 px-6 text-[10px] font-bold uppercase text-text-muted tracking-wider">Cód/Ref</th>
                            <th className="text-left py-3 px-6 text-[10px] font-bold uppercase text-text-muted tracking-wider">Produto</th>
                            <th className="text-center py-3 px-6 text-[10px] font-bold uppercase text-text-muted tracking-wider">Qtd</th>
                            <th className="text-right py-3 px-6 text-[10px] font-bold uppercase text-text-muted tracking-wider">V. Unit</th>
                            <th className="text-right py-3 px-6 text-[10px] font-bold uppercase text-text-muted tracking-wider">V. Total</th>
                            <th className="w-12"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-clean">
                          <AnimatePresence initial={false}>
                            {cart.map((item) => (
                              <motion.tr 
                                key={item.id}
                                layout
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="group hover:bg-slate-50 transition-colors"
                              >
                                <td className="py-4 px-6 text-xs font-mono text-text-muted">
                                  {item.product.barcode || '-'}
                                </td>
                                <td className="py-4 px-6">
                                  <div className="font-semibold text-text-main text-sm">{item.product.name}</div>
                                </td>
                                <td className="py-4 px-6 text-center text-sm font-medium">
                                  {item.quantity}
                                </td>
                                <td className="py-4 px-6 text-right text-sm">
                                  R$ {item.product.price.toFixed(2)}
                                </td>
                                <td className="py-4 px-6 text-right text-sm font-bold text-text-main">
                                  R$ {item.total.toFixed(2)}
                                </td>
                                <td className="py-4 px-6 text-right">
                                  <button 
                                    onClick={() => removeFromCart(item.id)}
                                    className="p-1.5 text-slate-300 hover:text-accent-red opacity-0 group-hover:opacity-100 transition-all"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </motion.tr>
                            ))}
                          </AnimatePresence>
                        </tbody>
                      </table>
                    </div>
                    {cart.length === 0 && (
                      <div className="flex-1 flex flex-col items-center justify-center text-text-muted/30 p-12">
                        <ShoppingCart className="w-12 h-12 mb-2" />
                        <p className="text-sm font-medium">Nenhum item na venda</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Add & Checkout Sidebar */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  {/* Quick Add Manual Product */}
                  <div className="bg-white rounded-xl border border-border-clean p-6">
                    <h3 className="text-[10px] font-bold text-text-muted border-b border-border-clean pb-3 mb-4 uppercase tracking-widest">Atalhos e Venda Avulsa</h3>
                    <ManualAddForm onAdd={handleManualAdd} />
                  </div>

                  {/* Payment Methods Section */}
                  <div className="flex-1 flex flex-col gap-4">
                     <div className="bg-white p-6 rounded-xl border border-border-clean border-b-4 border-b-accent-red flex flex-col gap-4">
                        <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Finalizar com:</label>
                        <div className="grid grid-cols-1 gap-2">
                           <button 
                             disabled={cart.length === 0}
                             onClick={() => finalizeSale('money')}
                             className="w-full text-left p-4 rounded-lg bg-slate-50 border border-border-clean hover:border-accent-red transition-colors flex justify-between items-center group disabled:opacity-50"
                           >
                             <span className="font-bold text-sm">Dinheiro</span>
                             <ChevronRight className="w-4 h-4 text-accent-red opacity-0 group-hover:opacity-100 transition-all" />
                           </button>
                           <button 
                             disabled={cart.length === 0}
                             onClick={() => finalizeSale('card')}
                             className="w-full text-left p-4 rounded-lg bg-slate-50 border border-border-clean hover:border-accent-red transition-colors flex justify-between items-center group disabled:opacity-50"
                           >
                             <span className="font-bold text-sm">Cartão</span>
                             <ChevronRight className="w-4 h-4 text-accent-red opacity-0 group-hover:opacity-100 transition-all" />
                           </button>
                           <button 
                             disabled={cart.length === 0}
                             onClick={() => finalizeSale('pix')}
                             className="w-full text-left p-4 rounded-lg bg-slate-50 border border-border-clean hover:border-accent-red transition-colors flex justify-between items-center group disabled:opacity-50"
                           >
                             <span className="font-bold text-sm">PIX</span>
                             <ChevronRight className="w-4 h-4 text-accent-red opacity-0 group-hover:opacity-100 transition-all" />
                           </button>
                        </div>
                     </div>

                     <button 
                        disabled={cart.length === 0}
                        onClick={() => finalizeSale('pix')}
                        className="w-full bg-accent-red text-white py-6 rounded-xl text-lg font-black uppercase tracking-tighter hover:opacity-95 transition-opacity disabled:opacity-20 shadow-lg shadow-red-600/30"
                      >
                        Finalizar e Imprimir
                      </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'produtos' && (
            <div className="max-w-7xl mx-auto">
               <ProductManagement 
                products={products} 
                onAdd={(p) => setProducts([...products, p])}
                onDelete={(id) => setProducts(products.filter(p => p.id !== id))}
               />
            </div>
          )}

          {activeTab === 'config' && (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-xl p-8 border border-border-clean shadow-sm">
                <header className="mb-8">
                  <h1 className="text-2xl font-bold text-text-main">Configurações do Terminal</h1>
                  <p className="text-text-muted text-sm">Ajuste os dados da sua loja e periféricos</p>
                </header>
                <div className="space-y-6">
                  <div className="p-4 bg-slate-50 rounded-lg border border-border-clean">
                    <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Nome Fantasia</label>
                    <p className="font-semibold text-text-main">{MARKET_INFO.name}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-lg border border-border-clean">
                    <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest">CNPJ</label>
                    <p className="font-semibold text-text-main">{MARKET_INFO.cnpj}</p>
                  </div>

                    <div className="space-y-3">
                      <label className="text-[11px] font-bold text-text-muted uppercase tracking-widest block px-1">Seu Equipamento</label>
                      <div className="p-4 bg-slate-50 rounded-lg border border-border-clean space-y-4">
                        <div>
                          <label className="text-[9px] font-black text-text-muted uppercase tracking-wider block mb-2 text-red-600">Apelido da Impressora</label>
                          <div className="relative group">
                            <Printer className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted group-focus-within:text-red-500 transition-colors" />
                            <input 
                              type="text"
                              value={printerName}
                              onChange={(e) => setPrinterName(e.target.value)}
                              placeholder="Nome da sua impressora..."
                              className="w-full pl-10 pr-4 py-3 bg-white border border-border-clean rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-accent-red/20 focus:border-accent-red transition-all"
                            />
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between p-3 bg-red-50/50 rounded-lg border border-red-100/50">
                           <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                             <span className="text-[10px] font-bold text-slate-600">Pronta para detectar seleções</span>
                           </div>
                           <div className="text-[10px] text-text-muted font-medium italic">
                             *Selecione no Windows uma vez para salvar
                           </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-[11px] font-bold text-text-muted uppercase tracking-widest block px-1">Tamanho da Bobina (Papel)</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => setPrinterSize('80mm')}
                          className={`p-4 rounded-xl border flex flex-col gap-1 transition-all ${printerSize === '80mm' ? 'bg-red-50 border-accent-red ring-1 ring-accent-red' : 'bg-white border-border-clean hover:border-accent-red/30'}`}
                        >
                          <span className={`text-sm font-bold ${printerSize === '80mm' ? 'text-accent-red' : 'text-text-main'}`}>Bobina 80mm</span>
                          <span className="text-[10px] text-text-muted">Padrão Restaurantes/Lojas</span>
                        </button>
                        <button 
                          onClick={() => setPrinterSize('58mm')}
                          className={`p-4 rounded-xl border flex flex-col gap-1 transition-all ${printerSize === '58mm' ? 'bg-red-50 border-accent-red ring-1 ring-accent-red' : 'bg-white border-border-clean hover:border-accent-red/30'}`}
                        >
                          <span className={`text-sm font-bold ${printerSize === '58mm' ? 'text-accent-red' : 'text-text-main'}`}>Bobina 58mm</span>
                          <span className="text-[10px] text-text-muted">Padrão Portátil/Mini</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-5 bg-white rounded-xl border border-border-clean flex items-center justify-between shadow-sm">
                      <div>
                        <label className="text-[10px] font-black text-accent-red uppercase tracking-widest">Controle de Teste</label>
                        <p className="font-bold text-slate-800 text-xs mt-1">{printerName}</p>
                        <p className="text-[10px] text-text-muted">Configurado para perfil {printerSize}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col gap-2">
                          <button 
                            onClick={handleTestPrint}
                            className="px-4 py-2 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-lg hover:bg-slate-200 transition-all uppercase"
                          >
                            Visualizar
                          </button>
                          <button 
                            onClick={handleDirectPrint}
                            className="px-4 py-2 bg-accent-red text-white text-[10px] font-bold rounded-lg hover:opacity-90 transition-all uppercase flex items-center gap-2 shadow-sm"
                          >
                            <Printer className="w-3 h-3" /> Imprimir
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100">
                       <h3 className="text-xs font-bold text-text-main mb-3 uppercase tracking-tighter">🚀 Solução para Impressão</h3>
                       <button 
                         onClick={() => window.open(window.location.href, '_blank')}
                         className="w-full p-4 bg-zinc-800 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-zinc-700 transition-colors mb-4"
                       >
                         <ExternalLink className="w-4 h-4" /> Abrir em Nova Aba Permanente
                       </button>

                       <h3 className="text-xs font-bold text-text-main mb-3 uppercase tracking-tighter">⚠️ Modo Quiosque (Automático)</h3>
                       <div className="p-4 bg-slate-900 rounded-xl text-[11px] text-slate-300 font-mono leading-relaxed space-y-2">
                          <p>1. No Chrome, use Margens: <span className="text-accent-red font-bold">NENHUMA</span>.</p>
                          <p>2. Adicione <span className="text-accent-red font-bold">--kiosk-printing</span> no atalho do seu Chrome para imprimir direto.</p>
                       </div>
                    </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Receipt Dialog */}
      <AnimatePresence>
        {isReceiptOpen && lastSale && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-100 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 bg-white flex justify-between items-center border-b border-zinc-100">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <ReceiptIcon className="w-5 h-5" /> Cupom Fiscal
                </h2>
                <button onClick={() => setIsReceiptOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 p-8 overflow-auto flex justify-center">
                <div className={`receipt-${printerSize} shadow-none border border-zinc-200`}>
                  <div className="text-center font-bold mb-4 border-b border-dashed border-zinc-300 pb-2">
                    <div className="text-sm">{MARKET_INFO.name}</div>
                    <div>CNPJ: {MARKET_INFO.cnpj}</div>
                    <div className="font-normal text-[10px]">{MARKET_INFO.address}</div>
                  </div>
                  
                  <div className="mb-4">
                    <div className="flex justify-between border-b border-zinc-100 pb-1 mb-1 font-bold">
                      <span>ITEM</span>
                      <div className="flex gap-4">
                        <span>QTD</span>
                        <span>TOTAL</span>
                      </div>
                    </div>
                    {lastSale.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between py-1">
                        <span className="truncate flex-1 pr-2">{item.product.name}</span>
                        <div className="flex gap-4">
                          <span>{item.quantity}</span>
                          <span>R$ {item.total.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-dashed border-zinc-300 pt-3 font-bold mb-6">
                    <div className="flex justify-between text-base">
                      <span>VALOR TOTAL</span>
                      <span>R$ {lastSale.total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-normal opacity-70">
                      <span>Pagamento</span>
                      <span className="capitalize">{lastSale.paymentMethod}</span>
                    </div>
                  </div>

                  <div className="text-center text-[10px] opacity-70 border-t border-zinc-100 pt-3">
                    <div>Data: {new Date(lastSale.timestamp).toLocaleString()}</div>
                    <div className="mt-2 text-xs font-bold">WWW.PEDEPANO.COM.BR</div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-white border-t border-border-clean flex gap-4">
                <button 
                  onClick={() => window.print()}
                  className="flex-1 bg-accent-red text-white p-4 rounded-xl font-bold flex justify-center items-center gap-2 hover:opacity-95 transition-opacity shadow-lg shadow-red-600/30"
                >
                  <Printer className="w-5 h-5" /> Imprimir Bobina
                </button>
                <button 
                  onClick={() => setIsReceiptOpen(false)}
                  className="flex-1 bg-slate-100 text-text-main p-4 rounded-xl font-bold hover:bg-slate-200 transition-colors"
                >
                  Concluir
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </>
  );
}

function ManualAddForm({ onAdd }: { onAdd: (name: string, price: number) => void }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onAdd(name, parseFloat(price));
    setName('');
    setPrice('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-[10px] font-bold text-text-muted uppercase block mb-1 tracking-widest">Produto (opcional)</label>
        <input 
          placeholder="Ex: Pão Unitário"
          className="w-full bg-slate-50 border border-border-clean p-3 rounded-lg text-sm outline-none focus:ring-1 focus:ring-accent-red transition-all"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </div>
      <div>
        <label className="text-[10px] font-bold text-text-muted uppercase block mb-1 tracking-widest">Valor (R$)</label>
        <input 
          type="number"
          step="0.01"
          required
          placeholder="0,00"
          className="w-full bg-slate-50 border border-border-clean p-3 rounded-lg text-sm font-mono outline-none focus:ring-1 focus:ring-accent-red transition-all"
          value={price}
          onChange={e => setPrice(e.target.value)}
        />
      </div>
      <button 
        type="submit"
        className="w-full bg-accent-yellow text-text-main py-3 rounded-lg text-xs font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 uppercase tracking-widest shadow-md shadow-amber-600/20"
      >
        <Plus className="w-4 h-4" /> Adicionar Item
      </button>
    </form>
  );
}

function ProductManagement({ 
  products, 
  onAdd, 
  onDelete 
}: { 
  products: Product[], 
  onAdd: (p: Product) => void, 
  onDelete: (id: string) => void 
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.barcode.includes(searchTerm)
  );

  return (
    <div className="flex flex-col gap-8">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-text-main">Gestão de Estoque</h1>
          <p className="text-text-muted mt-2">Cadastre novos produtos e gerencie seus preços</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-accent-red text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-xl shadow-red-600/30"
        >
          <Plus className="w-5 h-5" /> Cadastrar Produto
        </button>
      </header>

      <div className="bg-white rounded-xl border border-border-clean shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border-clean bg-slate-50/50">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted/40" />
            <input 
              placeholder="Buscar por nome ou código de barras..."
              className="w-full pl-12 pr-4 py-3 bg-white border border-border-clean rounded-xl outline-none focus:ring-1 focus:ring-accent-red transition-all"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-border-clean">
              <tr>
                <th className="text-left py-4 px-8 text-[10px] font-bold text-text-muted uppercase tracking-widest">Produto</th>
                <th className="text-left py-4 px-8 text-[10px] font-bold text-text-muted uppercase tracking-widest">Cód. Barras</th>
                <th className="text-right py-4 px-8 text-[10px] font-bold text-text-muted uppercase tracking-widest">Preço de Venda</th>
                <th className="w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-clean">
              {filtered.map(product => (
                <tr key={product.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="py-4 px-8 font-bold text-text-main">{product.name}</td>
                  <td className="py-4 px-8 font-mono text-sm text-text-muted">{product.barcode || '-'}</td>
                  <td className="py-4 px-8 text-right font-mono font-bold text-accent-red">R$ {product.price.toFixed(2)}</td>
                  <td className="py-4 px-8 text-right">
                    <button 
                      onClick={() => onDelete(product.id)}
                      className="p-2 text-slate-200 hover:text-accent-red opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-text-muted/40 italic">
                    Nenhum produto encontrado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
               initial={{ y: 20, opacity: 0 }}
               animate={{ y: 0, opacity: 1 }}
               exit={{ y: 20, opacity: 0 }}
               className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl border border-border-clean"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-text-main">Novo Produto</h2>
                <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-text-muted">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <AddProductForm 
                onAdd={(p) => { onAdd(p); setIsAdding(false); }} 
                onCancel={() => setIsAdding(false)} 
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AddProductForm({ onAdd, onCancel }: { onAdd: (p: Product) => void, onCancel: () => void }) {
  const [form, setForm] = useState({ name: '', barcode: '', price: '' });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onAdd({
      id: Date.now().toString(),
      name: form.name,
      barcode: form.barcode,
      price: parseFloat(form.price)
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Nome do Produto</label>
        <input 
          required 
          className="w-full bg-slate-50 border border-border-clean p-4 rounded-xl outline-none focus:ring-2 focus:ring-accent-red transition-all"
          value={form.name}
          onChange={e => setForm({...form, name: e.target.value})}
        />
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Código de Barras</label>
        <div className="relative">
          <Barcode className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted/40" />
          <input 
            className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-border-clean rounded-xl outline-none focus:ring-2 focus:ring-accent-red transition-all"
            value={form.barcode}
            onChange={e => setForm({...form, barcode: e.target.value})}
          />
        </div>
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Preço de Venda (R$)</label>
        <input 
          type="number"
          step="0.01"
          required
          className="w-full bg-slate-50 border border-border-clean p-4 rounded-xl outline-none focus:ring-2 focus:ring-accent-red transition-all font-mono"
          value={form.price}
          onChange={e => setForm({...form, price: e.target.value})}
        />
      </div>
      <div className="flex gap-4 pt-4 border-t border-border-clean">
        <button 
          type="button"
          onClick={onCancel}
          className="flex-1 px-6 py-4 bg-slate-100 font-bold rounded-xl hover:bg-slate-200 transition-colors text-text-main"
        >
          Cancelar
        </button>
        <button 
          type="submit"
          className="flex-1 px-6 py-4 bg-accent-red text-white font-bold rounded-xl hover:opacity-90 transition-opacity"
        >
          Salvar
        </button>
      </div>
    </form>
  )
}
